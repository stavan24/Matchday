import { useState, useEffect, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'
import { ChatContext } from './chatContextInstance'
import { useAuth } from './useAuth'
import {
  API_BASE_URL,
  getMessageUnreadSummaryRequest,
  listDirectConversationsRequest,
  sendDirectMessageRequest,
  getDirectMessagesRequest,
  respondMessageRequestApi,
  markDirectConversationReadRequest,
  listMatchGroupsRequest,
  getMatchGroupMessagesRequest,
  sendGroupMessageRequest,
  markMatchGroupReadRequest,
  blockUserRequest,
  unblockUserRequest,
  submitSafetyReportRequest,
} from '../services/api'

const INITIAL_SUMMARY = {
  unreadDmCount: 0,
  incomingRequestCount: 0,
  unreadGroupCount: 0,
  totalUnread: 0,
}

const INITIAL_DIRECT = {
  conversations: [],
  active: [],
  incomingRequests: [],
  outgoingRequests: [],
  declined: [],
  unreadDmCount: 0,
  incomingRequestCount: 0,
}

const mergeUniqueMessages = (existingList = [], incomingList = [], prepend = false) => {
  const combined = prepend ? [...incomingList, ...existingList] : [...existingList, ...incomingList]
  const seen = new Set()
  const deduped = []
  for (const msg of combined) {
    if (!msg?.id || seen.has(msg.id)) continue
    seen.add(msg.id)
    deduped.push(msg)
  }
  return deduped
}

const regroupDirectConversations = (conversations = []) => {
  const sorted = [...conversations].sort(
    (a, b) => new Date(b.lastMessageAt || b.updatedAt || 0) - new Date(a.lastMessageAt || a.updatedAt || 0)
  )
  const visible = sorted.filter((c) => !(c.status === 'declined' && !c.isRequester))
  const active = visible.filter((c) => c.status === 'active')
  const incomingRequests = visible.filter((c) => c.status === 'pending' && c.canRespondToRequest)
  const outgoingRequests = visible.filter((c) => c.status === 'pending' && c.isRequester)
  const declined = visible.filter((c) => c.status === 'declined' && c.isRequester)

  return {
    conversations: visible,
    active,
    incomingRequests,
    outgoingRequests,
    declined,
    unreadDmCount: active.reduce((sum, item) => sum + (item.unreadCount || 0), 0),
    incomingRequestCount: incomingRequests.length,
  }
}

export const ChatProvider = ({ children }) => {
  const { user, token, isAuthenticated, expireSession } = useAuth()

  const [summary, setSummary] = useState(INITIAL_SUMMARY)
  const [directData, setDirectData] = useState(INITIAL_DIRECT)
  const [groups, setGroups] = useState([])
  const [threadsByKey, setThreadsByKey] = useState({})
  const [loadingInbox, setLoadingInbox] = useState(false)
  const [inboxError, setInboxError] = useState(null)
  const [connectionState, setConnectionState] = useState('idle')

  const socketRef = useRef(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const handleApiError = useCallback(
    (err) => {
      if (err?.status === 401) {
        expireSession(err.message || 'Your session expired. Please sign in again.')
      }
    },
    [expireSession]
  )

  const refreshSummary = useCallback(async () => {
    if (!isAuthenticated) return null
    try {
      const payload = await getMessageUnreadSummaryRequest()
      if (!isMountedRef.current) return null
      if (payload?.data) {
        setSummary(payload.data)
      }
      return payload?.data || null
    } catch (err) {
      handleApiError(err)
      return null
    }
  }, [isAuthenticated, handleApiError])

  const refreshInbox = useCallback(async () => {
    if (!isAuthenticated) return null
    setLoadingInbox(true)
    setInboxError(null)
    try {
      const [dmRes, groupRes] = await Promise.all([
        listDirectConversationsRequest(),
        listMatchGroupsRequest(),
      ])
      if (!isMountedRef.current) return null

      const nextDirect = dmRes?.data || INITIAL_DIRECT
      const nextGroups = groupRes?.data?.groups || []
      setDirectData(nextDirect)
      setGroups(nextGroups)

      const unreadDmCount = nextDirect.unreadDmCount || 0
      const incomingRequestCount = nextDirect.incomingRequestCount || 0
      const unreadGroupCount = groupRes?.data?.unreadGroupCount || 0
      setSummary({
        unreadDmCount,
        incomingRequestCount,
        unreadGroupCount,
        totalUnread: unreadDmCount + incomingRequestCount + unreadGroupCount,
      })
      return { direct: nextDirect, groups: nextGroups }
    } catch (err) {
      handleApiError(err)
      if (isMountedRef.current) {
        setInboxError(err?.message || 'Unable to load conversations.')
      }
      return null
    } finally {
      if (isMountedRef.current) {
        setLoadingInbox(false)
      }
    }
  }, [isAuthenticated, handleApiError])

  // Clear state and manage Socket.IO connection lifecycle strictly bound to auth
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      if (socketRef.current) {
        socketRef.current.removeAllListeners()
        socketRef.current.disconnect()
        socketRef.current = null
      }
      const resetTimer = setTimeout(() => {
        if (!isMountedRef.current) return
        setSummary(INITIAL_SUMMARY)
        setDirectData(INITIAL_DIRECT)
        setGroups([])
        setThreadsByKey({})
        setInboxError(null)
        setConnectionState('idle')
      }, 0)
      return () => clearTimeout(resetTimer)
    }

    const connectTimer = setTimeout(() => {
      if (isMountedRef.current) {
        setConnectionState('connecting')
        refreshSummary()
      }
    }, 0)

    const socket = io(API_BASE_URL, {
      withCredentials: true,
      ...(token ? { auth: { token: `Bearer ${token}` } } : {}),
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 6,
      reconnectionDelay: 1500,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      if (isMountedRef.current) {
        setConnectionState('connected')
      }
    })

    socket.on('disconnect', () => {
      if (isMountedRef.current) {
        setConnectionState('offline')
      }
    })

    socket.on('connect_error', (err) => {
      if (!isMountedRef.current) return
      setConnectionState('offline')
      if (err?.message?.includes('TokenExpired') || err?.message?.includes('TokenRevoked')) {
        expireSession('Your messaging session expired. Please sign in again.')
      }
    })

    socket.on('chat:unread:refresh', () => {
      refreshSummary()
    })

    socket.on('dm:request:new', ({ conversation, message } = {}) => {
      if (!conversation?.id) return
      setDirectData((prev) => {
        const filtered = prev.conversations.filter((c) => c.id !== conversation.id)
        return regroupDirectConversations([conversation, ...filtered])
      })
      if (message?.id) {
        const key = `dm:${conversation.id}`
        setThreadsByKey((prev) => {
          const cur = prev[key] || { messages: [], hasMore: false, nextCursor: null }
          return {
            ...prev,
            [key]: { ...cur, messages: mergeUniqueMessages(cur.messages, [message]) },
          }
        })
      }
      refreshSummary()
    })

    socket.on('dm:request:updated', ({ conversation, conversationId, action } = {}) => {
      const targetId = conversation?.id || conversationId
      if (!targetId) return
      setDirectData((prev) => {
        if (conversation) {
          const filtered = prev.conversations.filter((c) => c.id !== conversation.id)
          return regroupDirectConversations([conversation, ...filtered])
        }
        const updated = prev.conversations.map((c) =>
          c.id === targetId
            ? {
                ...c,
                status: action === 'accept' ? 'active' : 'declined',
                canRespondToRequest: false,
              }
            : c
        )
        return regroupDirectConversations(updated)
      })
      refreshSummary()
    })

    socket.on('dm:new', ({ conversationId, conversation, message } = {}) => {
      const convoId = conversationId || conversation?.id
      if (!convoId || !message?.id) return

      const key = `dm:${convoId}`
      setThreadsByKey((prev) => {
        const cur = prev[key] || { messages: [], hasMore: false, nextCursor: null }
        return {
          ...prev,
          [key]: { ...cur, messages: mergeUniqueMessages(cur.messages, [message]) },
        }
      })

      setDirectData((prev) => {
        const existing = prev.conversations.find((c) => c.id === convoId)
        if (conversation) {
          const filtered = prev.conversations.filter((c) => c.id !== convoId)
          return regroupDirectConversations([conversation, ...filtered])
        }
        if (!existing) return prev
        const updated = prev.conversations.map((c) =>
          c.id === convoId
            ? {
                ...c,
                lastMessage: {
                  text: message.content.slice(0, 140),
                  senderId: message.senderId,
                  sentAt: message.createdAt,
                },
                lastMessageAt: message.createdAt,
              }
            : c
        )
        return regroupDirectConversations(updated)
      })
      refreshSummary()
    })

    socket.on('group:new', ({ matchId, group, message } = {}) => {
      if (!matchId || !message?.id) return
      const key = `group:${matchId}`
      setThreadsByKey((prev) => {
        const cur = prev[key] || { messages: [], hasMore: false, nextCursor: null }
        return {
          ...prev,
          [key]: { ...cur, messages: mergeUniqueMessages(cur.messages, [message]) },
        }
      })

      setGroups((prev) => {
        if (group) {
          const filtered = prev.filter((g) => g.matchId !== matchId)
          return [group, ...filtered].sort(
            (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
          )
        }
        return prev
          .map((g) =>
            g.matchId === matchId
              ? {
                  ...g,
                  lastMessage: {
                    text: message.content.slice(0, 140),
                    senderId: message.senderId,
                    sentAt: message.createdAt,
                  },
                  lastMessageAt: message.createdAt,
                }
              : g
          )
          .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0))
      })
      refreshSummary()
    })

    socket.on('chat:read', ({ conversationType, conversationId, matchId, userId, readAt } = {}) => {
      const key = conversationType === 'group' ? `group:${matchId}` : `dm:${conversationId}`
      setThreadsByKey((prev) => {
        const cur = prev[key]
        if (!cur) return prev
        return {
          ...prev,
          [key]: {
            ...cur,
            messages: cur.messages.map((msg) => {
              if (msg.senderId === userId) return msg
              const alreadyRead = (msg.readBy || []).some((r) => r.userId === userId)
              if (alreadyRead) return msg
              return {
                ...msg,
                readBy: [...(msg.readBy || []), { userId, readAt: readAt || new Date().toISOString() }],
              }
            }),
          },
        }
      })
    })

    socket.on('group:membership:updated', ({ matchId, action } = {}) => {
      if (action === 'left' && matchId) {
        setGroups((prev) => prev.filter((g) => g.matchId !== matchId))
      } else {
        refreshInbox()
      }
      refreshSummary()
    })

    return () => {
      clearTimeout(connectTimer)
      socket.removeAllListeners()
      socket.disconnect()
      if (socketRef.current === socket) {
        socketRef.current = null
      }
    }
  }, [isAuthenticated, token, user?.id, refreshSummary, refreshInbox, expireSession])

  const loadDirectThread = useCallback(
    async (conversationId, { before = null, appendOlder = false } = {}) => {
      try {
        const res = await getDirectMessagesRequest(conversationId, before ? { before, limit: 30 } : { limit: 30 })
        const data = res?.data
        if (!data) return null
        const key = `dm:${conversationId}`
        setThreadsByKey((prev) => {
          const existing = prev[key] || { messages: [], hasMore: false, nextCursor: null }
          return {
            ...prev,
            [key]: {
              messages: appendOlder
                ? mergeUniqueMessages(existing.messages, data.messages || [], true)
                : mergeUniqueMessages([], data.messages || []),
              hasMore: Boolean(data.hasMore),
              nextCursor: data.nextCursor || null,
            },
          }
        })
        if (data.conversation) {
          setDirectData((prev) => {
            const filtered = prev.conversations.filter((c) => c.id !== data.conversation.id)
            return regroupDirectConversations([data.conversation, ...filtered])
          })
        }
        return data
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError]
  )

  const loadGroupThread = useCallback(
    async (matchId, { before = null, appendOlder = false } = {}) => {
      try {
        const res = await getMatchGroupMessagesRequest(matchId, before ? { before, limit: 30 } : { limit: 30 })
        const data = res?.data
        if (!data) return null
        const key = `group:${matchId}`
        setThreadsByKey((prev) => {
          const existing = prev[key] || { messages: [], hasMore: false, nextCursor: null }
          return {
            ...prev,
            [key]: {
              messages: appendOlder
                ? mergeUniqueMessages(existing.messages, data.messages || [], true)
                : mergeUniqueMessages([], data.messages || []),
              hasMore: Boolean(data.hasMore),
              nextCursor: data.nextCursor || null,
            },
          }
        })
        if (data.group) {
          setGroups((prev) => {
            const filtered = prev.filter((g) => g.matchId !== data.group.matchId)
            return [data.group, ...filtered].sort(
              (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
            )
          })
        }
        return data
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError]
  )

  const joinRoom = useCallback((type, id) => {
    const socket = socketRef.current
    if (!socket || !socket.connected || !id) return
    if (type === 'group') {
      socket.emit('group:join', { matchId: id })
    } else if (type === 'direct') {
      socket.emit('dm:join', { conversationId: id })
    }
  }, [])

  const leaveRoom = useCallback((type, id) => {
    const socket = socketRef.current
    if (!socket || !socket.connected || !id) return
    if (type === 'group') {
      socket.emit('group:leave', { matchId: id })
    } else if (type === 'direct') {
      socket.emit('dm:leave', { conversationId: id })
    }
  }, [])

  const sendDirectMessage = useCallback(
    async ({ recipientId = null, conversationId = null, content }) => {
      try {
        const res = await sendDirectMessageRequest({ recipientId, conversationId, content })
        const data = res?.data
        if (data?.conversation && data?.message) {
          const convo = data.conversation
          setDirectData((prev) => {
            const filtered = prev.conversations.filter((c) => c.id !== convo.id)
            return regroupDirectConversations([convo, ...filtered])
          })
          const key = `dm:${convo.id}`
          setThreadsByKey((prev) => {
            const cur = prev[key] || { messages: [], hasMore: false, nextCursor: null }
            return {
              ...prev,
              [key]: { ...cur, messages: mergeUniqueMessages(cur.messages, [data.message]) },
            }
          })
          refreshSummary()
        }
        return data
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError, refreshSummary]
  )

  const respondMessageRequest = useCallback(
    async (conversationId, action) => {
      try {
        const res = await respondMessageRequestApi(conversationId, action)
        const updatedConvo = res?.data
        if (updatedConvo) {
          setDirectData((prev) => {
            const filtered = prev.conversations.filter((c) => c.id !== updatedConvo.id)
            return regroupDirectConversations([updatedConvo, ...filtered])
          })
          refreshSummary()
        }
        return updatedConvo
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError, refreshSummary]
  )

  const markDirectRead = useCallback(
    async (conversationId) => {
      if (!conversationId) return
      try {
        await markDirectConversationReadRequest(conversationId)
        setDirectData((prev) => {
          const nextConvos = prev.conversations.map((c) =>
            c.id === conversationId ? { ...c, unreadCount: 0 } : c
          )
          return regroupDirectConversations(nextConvos)
        })
        refreshSummary()
      } catch (err) {
        handleApiError(err)
      }
    },
    [handleApiError, refreshSummary]
  )

  const sendGroupMessage = useCallback(
    async (matchId, content) => {
      try {
        const res = await sendGroupMessageRequest(matchId, content)
        const data = res?.data
        if (data?.group && data?.message) {
          setGroups((prev) => {
            const filtered = prev.filter((g) => g.matchId !== data.group.matchId)
            return [data.group, ...filtered].sort(
              (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
            )
          })
          const key = `group:${matchId}`
          setThreadsByKey((prev) => {
            const cur = prev[key] || { messages: [], hasMore: false, nextCursor: null }
            return {
              ...prev,
              [key]: { ...cur, messages: mergeUniqueMessages(cur.messages, [data.message]) },
            }
          })
          refreshSummary()
        }
        return data
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError, refreshSummary]
  )

  const markGroupRead = useCallback(
    async (matchId) => {
      if (!matchId) return
      try {
        await markMatchGroupReadRequest(matchId)
        setGroups((prev) =>
          prev.map((g) => (g.matchId === matchId ? { ...g, unreadCount: 0 } : g))
        )
        refreshSummary()
      } catch (err) {
        handleApiError(err)
      }
    },
    [handleApiError, refreshSummary]
  )

  const blockPlayer = useCallback(
    async (targetUserId) => {
      try {
        const res = await blockUserRequest(targetUserId)
        setDirectData((prev) =>
          regroupDirectConversations(
            prev.conversations.map((c) =>
              c.otherUser?.id === targetUserId
                ? {
                    ...c,
                    blockStatus: {
                      isBlocked: true,
                      blockedByMe: true,
                      blockedByOther: c.blockStatus?.blockedByOther || false,
                    },
                  }
                : c
            )
          )
        )
        return res
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError]
  )

  const unblockPlayer = useCallback(
    async (targetUserId) => {
      try {
        const res = await unblockUserRequest(targetUserId)
        setDirectData((prev) =>
          regroupDirectConversations(
            prev.conversations.map((c) => {
              if (c.otherUser?.id !== targetUserId) return c
              const blockedByOther = c.blockStatus?.blockedByOther || false
              return {
                ...c,
                blockStatus: {
                  isBlocked: blockedByOther,
                  blockedByMe: false,
                  blockedByOther,
                },
              }
            })
          )
        )
        return res
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError]
  )

  const reportPlayerOrMessage = useCallback(
    async (payload) => {
      try {
        return await submitSafetyReportRequest(payload)
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [handleApiError]
  )

  return (
    <ChatContext.Provider
      value={{
        summary,
        directData,
        groups,
        threadsByKey,
        loadingInbox,
        inboxError,
        connectionState,
        refreshSummary,
        refreshInbox,
        loadDirectThread,
        loadGroupThread,
        joinRoom,
        leaveRoom,
        sendDirectMessage,
        respondMessageRequest,
        markDirectRead,
        sendGroupMessage,
        markGroupRead,
        blockPlayer,
        unblockPlayer,
        reportPlayerOrMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}
