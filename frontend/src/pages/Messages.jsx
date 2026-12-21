import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilChatBubble,
  cilPaperPlane,
  cilBan,
  cilFlagAlt,
  cilCheck,
  cilArrowLeft,
  cilWarning,
  cilReload,
  cilPeople,
  cilCalendar,
  cilSearch,
  cilLockLocked,
} from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { useChat } from '../context/useChat'
import { useMatches } from '../context/useMatches'
import { getPublicUserProfile } from '../services/api'
import '../components/matches/appViews.css'

const REPORT_CATEGORIES = [
  { value: 'harassment', label: 'Harassment or abusive language' },
  { value: 'spam', label: 'Spam or unwanted solicitation' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'impersonation', label: 'Impersonation or fake identity' },
  { value: 'other', label: 'Other safety concern' },
]

const formatMessageTime = (isoValue) => {
  if (!isoValue) return ''
  const date = new Date(isoValue)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const formatRelativeListTime = (isoValue) => {
  if (!isoValue) return ''
  const date = new Date(isoValue)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const sameDay = date.toDateString() === now.toDateString()
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

const Messages = () => {
  const { user } = useAuth()
  const { showToast } = useMatches()
  const {
    summary,
    directData,
    groups,
    threadsByKey,
    loadingInbox,
    inboxError,
    connectionState,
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
  } = useChat()

  const [searchParams, setSearchParams] = useSearchParams()
  const queryDm = searchParams.get('dm')
  const queryUser = searchParams.get('user')
  const queryGroup = searchParams.get('group')
  const queryTab = searchParams.get('tab')

  const [activeListTab, setActiveListTab] = useState(() => {
    if (queryTab === 'requests' || queryTab === 'groups' || queryTab === 'direct') return queryTab
    if (queryGroup) return 'groups'
    return 'direct'
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedThread, setSelectedThread] = useState(null)
  // { type: 'direct' | 'group' | 'draft', id: string }

  const [draftRecipient, setDraftRecipient] = useState(null)
  const [threadLoading, setThreadLoading] = useState(false)
  const [threadError, setThreadError] = useState(null)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [composerText, setComposerText] = useState('')
  const [sending, setSending] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const [showParticipantsModal, setShowParticipantsModal] = useState(false)
  const [reportTarget, setReportTarget] = useState(null)
  const [reportCategory, setReportCategory] = useState('harassment')
  const [reportReason, setReportReason] = useState('')
  const [submittingReport, setSubmittingReport] = useState(false)

  const messagesEndRef = useRef(null)
  const prevJoinedRoomRef = useRef(null)

  useEffect(() => {
    refreshInbox()
  }, [refreshInbox])

  // Sync deep links from query parameters (?dm=, ?group=, ?user=)
  useEffect(() => {
    let cancelled = false

    const resolveDeepLink = async () => {
      if (queryGroup) {
        setActiveListTab('groups')
        setSelectedThread({ type: 'group', id: queryGroup })
        setDraftRecipient(null)
        return
      }

      if (queryDm) {
        const matched = directData.conversations.find((c) => c.id === queryDm)
        if (matched?.status === 'pending' && matched.canRespondToRequest) {
          setActiveListTab('requests')
        } else {
          setActiveListTab('direct')
        }
        setSelectedThread({ type: 'direct', id: queryDm })
        setDraftRecipient(null)
        return
      }

      if (queryUser) {
        if (queryUser === user?.id) {
          setThreadError('You cannot message your own account.')
          return
        }
        const existing = directData.conversations.find((c) => c.otherUser?.id === queryUser)
        if (existing) {
          if (existing.status === 'pending' && existing.canRespondToRequest) {
            setActiveListTab('requests')
          } else {
            setActiveListTab('direct')
          }
          setSelectedThread({ type: 'direct', id: existing.id })
          setDraftRecipient(null)
          return
        }

        // Only look up user profile when no conversation exists yet
        setActiveListTab('direct')
        setThreadLoading(true)
        setThreadError(null)
        try {
          const res = await getPublicUserProfile(queryUser)
          if (cancelled) return
          if (res?.data) {
            setDraftRecipient(res.data)
            setSelectedThread({ type: 'draft', id: queryUser })
          }
        } catch (err) {
          if (!cancelled) {
            setThreadError(err?.message || 'Unable to load player profile for messaging.')
            setSelectedThread(null)
          }
        } finally {
          if (!cancelled) setThreadLoading(false)
        }
      }
    }

    resolveDeepLink()
    return () => {
      cancelled = true
    }
  }, [queryDm, queryGroup, queryUser, user?.id, directData.conversations])

  // Fetch thread history + join live socket room whenever selectedThread changes
  useEffect(() => {
    if (prevJoinedRoomRef.current) {
      leaveRoom(prevJoinedRoomRef.current.type, prevJoinedRoomRef.current.id)
      prevJoinedRoomRef.current = null
    }

    if (!selectedThread || selectedThread.type === 'draft') {
      return undefined
    }

    let cancelled = false

    const openThread = async () => {
      setThreadLoading(true)
      setThreadError(null)
      try {
        if (selectedThread.type === 'direct') {
          await loadDirectThread(selectedThread.id)
          if (cancelled) return
          joinRoom('direct', selectedThread.id)
          prevJoinedRoomRef.current = { type: 'direct', id: selectedThread.id }
          await markDirectRead(selectedThread.id)
        } else if (selectedThread.type === 'group') {
          await loadGroupThread(selectedThread.id)
          if (cancelled) return
          joinRoom('group', selectedThread.id)
          prevJoinedRoomRef.current = { type: 'group', id: selectedThread.id }
          await markGroupRead(selectedThread.id)
        }
      } catch (err) {
        if (!cancelled) {
          setThreadError(err?.message || 'Unable to load messages for this conversation.')
        }
      } finally {
        if (!cancelled) {
          setThreadLoading(false)
        }
      }
    }

    openThread()

    return () => {
      cancelled = true
      if (prevJoinedRoomRef.current) {
        leaveRoom(prevJoinedRoomRef.current.type, prevJoinedRoomRef.current.id)
        prevJoinedRoomRef.current = null
      }
    }
  }, [
    selectedThread,
    loadDirectThread,
    loadGroupThread,
    joinRoom,
    leaveRoom,
    markDirectRead,
    markGroupRead,
  ])

  const activeDirectConversation = useMemo(() => {
    if (selectedThread?.type !== 'direct') return null
    return directData.conversations.find((c) => c.id === selectedThread.id) || null
  }, [selectedThread, directData.conversations])

  const activeGroupConversation = useMemo(() => {
    if (selectedThread?.type !== 'group') return null
    return groups.find((g) => g.matchId === selectedThread.id) || null
  }, [selectedThread, groups])

  const activeThreadKey =
    selectedThread?.type === 'direct'
      ? `dm:${selectedThread.id}`
      : selectedThread?.type === 'group'
        ? `group:${selectedThread.id}`
        : null

  const activeThreadState = activeThreadKey
    ? threadsByKey[activeThreadKey] || { messages: [], hasMore: false, nextCursor: null }
    : { messages: [], hasMore: false, nextCursor: null }

  const activeMessages = activeThreadState.messages

  // Auto-scroll when newest message arrives in active thread
  useEffect(() => {
    if (!loadingOlder && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [activeMessages.length, selectedThread?.id, loadingOlder])

  // Filtered sidebar lists
  const directListItems = useMemo(() => {
    const base = [...(directData.active || []), ...(directData.outgoingRequests || []), ...(directData.declined || [])]
    base.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0))
    const term = searchTerm.trim().toLowerCase()
    if (!term) return base
    return base.filter(
      (item) =>
        item.otherUser?.name?.toLowerCase().includes(term) ||
        item.otherUser?.tag?.toLowerCase().includes(term)
    )
  }, [directData, searchTerm])

  const requestListItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    const base = directData.incomingRequests || []
    if (!term) return base
    return base.filter(
      (item) =>
        item.otherUser?.name?.toLowerCase().includes(term) ||
        item.otherUser?.tag?.toLowerCase().includes(term)
    )
  }, [directData.incomingRequests, searchTerm])

  const groupListItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return groups
    return groups.filter(
      (item) =>
        item.title?.toLowerCase().includes(term) ||
        item.match?.venue?.toLowerCase().includes(term) ||
        item.match?.location?.toLowerCase().includes(term)
    )
  }, [groups, searchTerm])

  const selectDirectItem = useCallback(
    (conversationId) => {
      setShowParticipantsModal(false)
      setDraftRecipient(null)
      setThreadError(null)
      setSelectedThread({ type: 'direct', id: conversationId })
      setSearchParams({ dm: conversationId }, { replace: true })
    },
    [setSearchParams]
  )

  const selectGroupItem = useCallback(
    (matchId) => {
      setShowParticipantsModal(false)
      setDraftRecipient(null)
      setThreadError(null)
      setSelectedThread({ type: 'group', id: matchId })
      setSearchParams({ group: matchId }, { replace: true })
    },
    [setSearchParams]
  )

  const clearMobileSelection = () => {
    setSelectedThread(null)
    setDraftRecipient(null)
    setThreadError(null)
    setSearchParams({ tab: activeListTab }, { replace: true })
  }

  const handleLoadOlder = async () => {
    if (!activeThreadState.hasMore || !activeThreadState.nextCursor || loadingOlder) return
    setLoadingOlder(true)
    try {
      if (selectedThread.type === 'direct') {
        await loadDirectThread(selectedThread.id, {
          before: activeThreadState.nextCursor,
          appendOlder: true,
        })
      } else if (selectedThread.type === 'group') {
        await loadGroupThread(selectedThread.id, {
          before: activeThreadState.nextCursor,
          appendOlder: true,
        })
      }
    } catch (err) {
      showToast(err?.message || 'Unable to load older messages.', 'error')
    } finally {
      setLoadingOlder(false)
    }
  }

  const handleSendMessage = async (e) => {
    e?.preventDefault()
    const content = composerText.trim()
    if (!content || sending || !selectedThread) return

    setSending(true)
    setThreadError(null)
    try {
      if (selectedThread.type === 'draft' && draftRecipient?.id) {
        const result = await sendDirectMessage({ recipientId: draftRecipient.id, content })
        setComposerText('')
        if (result?.conversation?.id) {
          setDraftRecipient(null)
          setSelectedThread({ type: 'direct', id: result.conversation.id })
          setSearchParams({ dm: result.conversation.id }, { replace: true })
          showToast('Message request sent.', 'success')
        }
      } else if (selectedThread.type === 'direct') {
        await sendDirectMessage({ conversationId: selectedThread.id, content })
        setComposerText('')
      } else if (selectedThread.type === 'group') {
        await sendGroupMessage(selectedThread.id, content)
        setComposerText('')
      }
    } catch (err) {
      const msg = err?.message || 'Failed to send message.'
      setThreadError(msg)
      showToast(msg, 'error')
    } finally {
      setSending(false)
    }
  }

  const handleRespondRequest = async (action) => {
    if (!activeDirectConversation || actionBusy) return
    setActionBusy(true)
    try {
      await respondMessageRequest(activeDirectConversation.id, action)
      if (action === 'accept') {
        setActiveListTab('direct')
        showToast('Message request accepted.', 'success')
      } else {
        setSelectedThread(null)
        setSearchParams({ tab: 'requests' }, { replace: true })
        showToast('Message request declined.', 'success')
      }
    } catch (err) {
      showToast(err?.message || `Unable to ${action} request.`, 'error')
    } finally {
      setActionBusy(false)
    }
  }

  const handleToggleBlock = async (targetUser) => {
    if (!targetUser?.id || actionBusy) return
    const isBlockedByMe = Boolean(activeDirectConversation?.blockStatus?.blockedByMe)
    setActionBusy(true)
    try {
      if (isBlockedByMe) {
        await unblockPlayer(targetUser.id)
        showToast(`${targetUser.name} unblocked.`, 'success')
      } else {
        await blockPlayer(targetUser.id)
        showToast(`${targetUser.name} blocked. They can no longer DM you.`, 'success')
      }
    } catch (err) {
      showToast(err?.message || 'Failed to update block status.', 'error')
    } finally {
      setActionBusy(false)
    }
  }

  const handleSubmitReport = async (e) => {
    e.preventDefault()
    if (!reportTarget?.reportedUserId || submittingReport) return
    setSubmittingReport(true)
    try {
      await reportPlayerOrMessage({
        reportedUserId: reportTarget.reportedUserId,
        conversationType: reportTarget.conversationType || 'direct',
        conversationId: reportTarget.conversationId || null,
        messageId: reportTarget.messageId || null,
        category: reportCategory,
        reason: reportReason,
      })
      showToast('Report submitted confidentially.', 'success')
      setReportTarget(null)
      setReportReason('')
    } catch (err) {
      showToast(err?.message || 'Unable to submit report.', 'error')
    } finally {
      setSubmittingReport(false)
    }
  }

  const canComposeInCurrentThread = (() => {
    if (!selectedThread) return { allowed: false, reason: '' }
    if (selectedThread.type === 'draft') {
      return { allowed: true, reason: '' }
    }
    if (selectedThread.type === 'direct') {
      if (!activeDirectConversation) return { allowed: false, reason: 'Loading conversation...' }
      if (activeDirectConversation.blockStatus?.blockedByMe) {
        return { allowed: false, reason: 'You blocked this player. Unblock them to send messages.' }
      }
      if (activeDirectConversation.blockStatus?.blockedByOther) {
        return { allowed: false, reason: 'You cannot send messages in this conversation.' }
      }
      if (activeDirectConversation.status === 'declined') {
        return { allowed: false, reason: 'This message request was declined.' }
      }
      if (activeDirectConversation.status === 'pending') {
        return {
          allowed: false,
          reason: activeDirectConversation.canRespondToRequest
            ? 'Accept the message request above to start replying.'
            : 'Waiting for acceptance before sending additional messages.',
        }
      }
      return { allowed: true, reason: '' }
    }
    if (selectedThread.type === 'group') {
      if (threadError && !activeGroupConversation) {
        return { allowed: false, reason: threadError }
      }
      if (activeGroupConversation?.isReadOnly) {
        return {
          allowed: false,
          reason: 'This match was cancelled. The group chat is archived and read-only.',
        }
      }
      return { allowed: true, reason: '' }
    }
    return { allowed: false, reason: '' }
  })()

  const latestOwnMessageId = useMemo(() => {
    for (let i = activeMessages.length - 1; i >= 0; i -= 1) {
      if (activeMessages[i].senderId === user?.id) {
        return activeMessages[i].id
      }
    }
    return null
  }, [activeMessages, user?.id])

  const dmOtherUser =
    selectedThread?.type === 'draft'
      ? draftRecipient
      : activeDirectConversation?.otherUser || null

  return (
    <div className="messages-page-wrapper">
      <div className={`messages-shell ${selectedThread ? 'has-active-thread' : ''}`}>
        {/* LEFT SIDEBAR: CONVERSATIONS, REQUESTS, MATCH GROUPS */}
        <aside className="messages-sidebar" aria-label="Conversations">
          <div className="messages-sidebar-header">
            <div className="messages-sidebar-title-row">
              <h2>Messages</h2>
              <span
                className={`chat-conn-pill conn-${connectionState}`}
                title={`Real-time status: ${connectionState}`}
              >
                {connectionState === 'connected'
                  ? 'Live'
                  : connectionState === 'connecting'
                    ? 'Connecting'
                    : 'Offline'}
              </span>
            </div>

            <div className="messages-search-box">
              <CIcon icon={cilSearch} className="messages-search-icon" />
              <input
                type="search"
                placeholder="Search players or match chats..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search conversations"
              />
            </div>

            <div className="messages-tab-strip" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeListTab === 'direct'}
                className={`messages-tab-btn ${activeListTab === 'direct' ? 'active' : ''}`}
                onClick={() => setActiveListTab('direct')}
              >
                Direct
                {summary.unreadDmCount > 0 && (
                  <span className="messages-tab-badge">{summary.unreadDmCount}</span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeListTab === 'requests'}
                className={`messages-tab-btn ${activeListTab === 'requests' ? 'active' : ''}`}
                onClick={() => setActiveListTab('requests')}
              >
                Requests
                {summary.incomingRequestCount > 0 && (
                  <span className="messages-tab-badge alert">{summary.incomingRequestCount}</span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeListTab === 'groups'}
                className={`messages-tab-btn ${activeListTab === 'groups' ? 'active' : ''}`}
                onClick={() => setActiveListTab('groups')}
              >
                Match Chats
                {summary.unreadGroupCount > 0 && (
                  <span className="messages-tab-badge">{summary.unreadGroupCount}</span>
                )}
              </button>
            </div>
          </div>

          <div className="messages-list-scroll">
            {loadingInbox && directListItems.length === 0 && groupListItems.length === 0 ? (
              <div className="messages-list-placeholder">Loading conversations...</div>
            ) : inboxError ? (
              <div className="messages-list-error">
                <p>{inboxError}</p>
                <button type="button" className="btn-inline-action" onClick={refreshInbox}>
                  <CIcon icon={cilReload} /> Retry
                </button>
              </div>
            ) : activeListTab === 'direct' ? (
              directListItems.length === 0 ? (
                <div className="messages-list-empty">
                  <CIcon icon={cilChatBubble} className="messages-empty-icon" />
                  <p>No direct conversations yet.</p>
                  <Link to="/discover-players" className="btn-inline-action">
                    Find Players
                  </Link>
                </div>
              ) : (
                directListItems.map((item) => {
                  const isSelected = selectedThread?.type === 'direct' && selectedThread.id === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`conversation-list-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => selectDirectItem(item.id)}
                    >
                      <img
                        src={item.otherUser?.avatar || '/avatar.svg'}
                        alt={item.otherUser?.name || 'Player'}
                        className="convo-item-avatar"
                      />
                      <div className="convo-item-body">
                        <div className="convo-item-top">
                          <span className="convo-item-name">
                            {item.otherUser?.name || 'MatchDay Player'}
                          </span>
                          <span className="convo-item-time">
                            {formatRelativeListTime(item.lastMessageAt)}
                          </span>
                        </div>
                        <div className="convo-item-bottom">
                          <span className="convo-item-preview">
                            {item.status === 'pending' && 'Pending request · '}
                            {item.status === 'declined' && 'Declined · '}
                            {item.lastMessage?.text || item.otherUser?.tag}
                          </span>
                          {item.unreadCount > 0 && (
                            <span className="convo-unread-pill">{item.unreadCount}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })
              )
            ) : activeListTab === 'requests' ? (
              requestListItems.length === 0 ? (
                <div className="messages-list-empty">
                  <p>No pending message requests.</p>
                  <span className="messages-empty-sub">
                    First-time messages from other players arrive here for your approval.
                  </span>
                </div>
              ) : (
                requestListItems.map((item) => {
                  const isSelected = selectedThread?.type === 'direct' && selectedThread.id === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`conversation-list-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => selectDirectItem(item.id)}
                    >
                      <img
                        src={item.otherUser?.avatar || '/avatar.svg'}
                        alt={item.otherUser?.name || 'Player'}
                        className="convo-item-avatar"
                      />
                      <div className="convo-item-body">
                        <div className="convo-item-top">
                          <span className="convo-item-name">
                            {item.otherUser?.name || 'MatchDay Player'}
                          </span>
                          <span className="convo-request-pill">Request</span>
                        </div>
                        <div className="convo-item-bottom">
                          <span className="convo-item-preview">
                            {item.lastMessage?.text || 'Sent you a message request'}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })
              )
            ) : groupListItems.length === 0 ? (
              <div className="messages-list-empty">
                <CIcon icon={cilPeople} className="messages-empty-icon" />
                <p>No match group chats yet.</p>
                <span className="messages-empty-sub">
                  Join or organize a match to unlock its dedicated squad chat.
                </span>
                <Link to="/find-matches" className="btn-inline-action">
                  Browse Matches
                </Link>
              </div>
            ) : (
              groupListItems.map((group) => {
                const isSelected =
                  selectedThread?.type === 'group' && selectedThread.id === group.matchId
                return (
                  <button
                    key={group.id}
                    type="button"
                    className={`conversation-list-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => selectGroupItem(group.matchId)}
                  >
                    <div className="convo-group-badge">
                      {group.match?.format || '5v5'}
                    </div>
                    <div className="convo-item-body">
                      <div className="convo-item-top">
                        <span className="convo-item-name">
                          {group.match?.title || group.title}
                        </span>
                        <span className="convo-item-time">
                          {formatRelativeListTime(group.lastMessageAt)}
                        </span>
                      </div>
                      <div className="convo-item-bottom">
                        <span className="convo-item-preview">
                          {group.isReadOnly && 'Read-only · '}
                          {group.lastMessage?.text ||
                            `${group.participantCount} squad members · ${group.match?.venue || ''}`}
                        </span>
                        {group.unreadCount > 0 && (
                          <span className="convo-unread-pill">{group.unreadCount}</span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: ACTIVE CONVERSATION STREAM */}
        <section className="messages-thread-panel" aria-label="Active Conversation">
          {!selectedThread ? (
            <div className="messages-empty-canvas">
              <div className="messages-empty-canvas-card">
                <CIcon icon={cilChatBubble} className="messages-canvas-icon" />
                <h3>Your MatchDay Locker Room</h3>
                <p>
                  Coordinate match tactics with joined squads or message other players directly.
                  Select a conversation on the left to start chatting.
                </p>
                <div className="messages-empty-cta-row">
                  <Link to="/discover-players" className="btn-primary-action">
                    Message a Player
                  </Link>
                  <Link to="/my-matches" className="btn-secondary-action">
                    My Matches
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* THREAD HEADER */}
              <header className="messages-thread-header">
                <div className="thread-header-left">
                  <button
                    type="button"
                    className="btn-thread-back"
                    onClick={clearMobileSelection}
                    aria-label="Back to conversations"
                  >
                    <CIcon icon={cilArrowLeft} />
                  </button>

                  {selectedThread.type === 'group' ? (
                    <>
                      <div className="thread-group-avatar">
                        {activeGroupConversation?.match?.format || '5v5'}
                      </div>
                      <div className="thread-header-meta">
                        <h3>
                          {activeGroupConversation?.title || 'Match Group Chat'}
                        </h3>
                        <p>
                          {activeGroupConversation?.match
                            ? `${activeGroupConversation.match.venue} · ${activeGroupConversation.participantCount} players`
                            : 'Match squad conversation'}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <img
                        src={dmOtherUser?.avatar || '/avatar.svg'}
                        alt={dmOtherUser?.name || 'Player'}
                        className="thread-user-avatar"
                      />
                      <div className="thread-header-meta">
                        <h3>
                          {dmOtherUser?.id ? (
                            <Link to={`/players/${dmOtherUser.id}`}>
                              {dmOtherUser.name}
                            </Link>
                          ) : (
                            'MatchDay Player'
                          )}
                        </h3>
                        <p>
                          {dmOtherUser?.tag || ''}{' '}
                          {dmOtherUser?.preferredPosition ? `· ${dmOtherUser.preferredPosition}` : ''}
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <div className="thread-header-actions">
                  {selectedThread.type === 'group' && activeGroupConversation && (
                    <>
                      <button
                        type="button"
                        className="btn-thread-action"
                        onClick={() => setShowParticipantsModal(true)}
                      >
                        <CIcon icon={cilPeople} />
                        <span>Roster ({activeGroupConversation.participantCount})</span>
                      </button>
                      <Link
                        to={`/find-matches?match=${activeGroupConversation.matchId}`}
                        className="btn-thread-action"
                      >
                        <CIcon icon={cilCalendar} />
                        <span>Match</span>
                      </Link>
                    </>
                  )}

                  {selectedThread.type === 'direct' && dmOtherUser?.id && (
                    <>
                      <button
                        type="button"
                        className={`btn-thread-action ${activeDirectConversation?.blockStatus?.blockedByMe ? 'danger' : ''}`}
                        onClick={() => handleToggleBlock(dmOtherUser)}
                        disabled={actionBusy}
                      >
                        <CIcon icon={cilBan} />
                        <span>
                          {activeDirectConversation?.blockStatus?.blockedByMe ? 'Unblock' : 'Block'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="btn-thread-action"
                        onClick={() =>
                          setReportTarget({
                            reportedUserId: dmOtherUser.id,
                            reportedName: dmOtherUser.name,
                            conversationType: 'direct',
                            conversationId: activeDirectConversation?.id || null,
                            messageId: null,
                          })
                        }
                      >
                        <CIcon icon={cilFlagAlt} />
                        <span>Report</span>
                      </button>
                    </>
                  )}
                </div>
              </header>

              {/* REQUEST OR READ-ONLY BANNERS */}
              {selectedThread.type === 'direct' && activeDirectConversation?.canRespondToRequest && (
                <div className="thread-status-banner request-banner">
                  <div>
                    <strong>{dmOtherUser?.name}</strong> sent you a message request. Accept to chat
                    normally, or decline to stop further requests from this player.
                  </div>
                  <div className="thread-banner-actions">
                    <button
                      type="button"
                      className="btn-accept-req"
                      onClick={() => handleRespondRequest('accept')}
                      disabled={actionBusy}
                    >
                      <CIcon icon={cilCheck} /> Accept
                    </button>
                    <button
                      type="button"
                      className="btn-decline-req"
                      onClick={() => handleRespondRequest('decline')}
                      disabled={actionBusy}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {selectedThread.type === 'group' && activeGroupConversation?.isReadOnly && (
                <div className="thread-status-banner archived-banner">
                  <CIcon icon={cilLockLocked} />
                  <span>
                    This match has been cancelled. Chat history is preserved in read-only mode.
                  </span>
                </div>
              )}

              {selectedThread.type === 'draft' && draftRecipient && (
                <div className="thread-status-banner draft-banner">
                  <span>
                    Sending your first message to <strong>{draftRecipient.name}</strong> will create a
                    message request they can accept or decline.
                  </span>
                </div>
              )}

              {/* MESSAGE LIST */}
              <div className="messages-stream-scroll">
                {activeThreadState.hasMore && (
                  <div className="messages-load-older-wrap">
                    <button
                      type="button"
                      className="btn-load-older"
                      onClick={handleLoadOlder}
                      disabled={loadingOlder}
                    >
                      {loadingOlder ? 'Loading earlier messages...' : 'Load older messages'}
                    </button>
                  </div>
                )}

                {threadLoading && activeMessages.length === 0 ? (
                  <div className="messages-thread-loading">Loading messages...</div>
                ) : threadError && activeMessages.length === 0 ? (
                  <div className="messages-thread-error">
                    <CIcon icon={cilWarning} />
                    <p>{threadError}</p>
                  </div>
                ) : selectedThread.type !== 'draft' && activeMessages.length === 0 ? (
                  <div className="messages-thread-empty">
                    <p>No messages yet. Say hello to get the conversation started!</p>
                  </div>
                ) : (
                  activeMessages.map((msg) => {
                    const isMine = msg.senderId === user?.id
                    const readByOthers = (msg.readBy || []).filter((r) => r.userId !== user?.id)
                    return (
                      <div
                        key={msg.id}
                        className={`message-row ${isMine ? 'mine' : 'theirs'}`}
                      >
                        {!isMine && (
                          <Link
                            to={`/players/${msg.senderId}`}
                            className="message-avatar-link"
                            title={msg.sender?.name}
                          >
                            <img
                              src={msg.sender?.avatar || '/avatar.svg'}
                              alt={msg.sender?.name || 'Player'}
                              className="message-bubble-avatar"
                            />
                          </Link>
                        )}
                        <div className="message-bubble-col">
                          {selectedThread.type === 'group' && !isMine && (
                            <Link to={`/players/${msg.senderId}`} className="message-sender-label">
                              {msg.sender?.name || 'Player'}
                            </Link>
                          )}
                          <div className={`message-bubble ${isMine ? 'mine' : 'theirs'}`}>
                            <p className="message-text">{msg.content}</p>
                            <div className="message-meta-row">
                              <span className="message-time">
                                {formatMessageTime(msg.createdAt)}
                              </span>
                              {isMine &&
                                msg.id === latestOwnMessageId &&
                                readByOthers.length > 0 && (
                                  <span className="message-seen-label">Seen</span>
                                )}
                              {!isMine && (
                                <button
                                  type="button"
                                  className="message-inline-report"
                                  title="Report message"
                                  onClick={() =>
                                    setReportTarget({
                                      reportedUserId: msg.senderId,
                                      reportedName: msg.sender?.name || 'Player',
                                      conversationType:
                                        selectedThread.type === 'group' ? 'group' : 'direct',
                                      conversationId: msg.conversationId,
                                      messageId: msg.id,
                                    })
                                  }
                                >
                                  Report
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* COMPOSER */}
              <form className="messages-composer-bar" onSubmit={handleSendMessage}>
                {canComposeInCurrentThread.allowed ? (
                  <>
                    <textarea
                      rows={1}
                      maxLength={2000}
                      placeholder={
                        selectedThread.type === 'draft'
                          ? `Write your message request to ${draftRecipient?.name || 'player'}...`
                          : 'Write a message...'
                      }
                      value={composerText}
                      onChange={(e) => setComposerText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          handleSendMessage(e)
                        }
                      }}
                      disabled={sending}
                      aria-label="Message input"
                    />
                    <button
                      type="submit"
                      className="btn-send-message"
                      disabled={sending || !composerText.trim()}
                    >
                      <CIcon icon={cilPaperPlane} />
                      <span>{sending ? 'Sending...' : 'Send'}</span>
                    </button>
                  </>
                ) : (
                  <div className="composer-locked-notice">
                    {canComposeInCurrentThread.reason}
                  </div>
                )}
              </form>
            </>
          )}
        </section>
      </div>

      {/* MATCH GROUP PARTICIPANTS MODAL */}
      {showParticipantsModal && activeGroupConversation && (
        <div
          className="safety-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Match chat squad roster"
        >
          <div className="safety-modal-card">
            <div className="safety-modal-header">
              <h3>Squad Members ({activeGroupConversation.participantCount})</h3>
              <button
                type="button"
                className="btn-modal-close-text"
                onClick={() => setShowParticipantsModal(false)}
              >
                Close
              </button>
            </div>
            <div className="squad-roster-list">
              {(activeGroupConversation.participants || []).map((member) => {
                const isHost =
                  activeGroupConversation.match?.organizerId === member.id
                return (
                  <div key={member.id} className="squad-roster-row">
                    <Link
                      to={`/players/${member.id}`}
                      className="squad-roster-person"
                      onClick={() => setShowParticipantsModal(false)}
                    >
                      <img
                        src={member.avatar || '/avatar.svg'}
                        alt={member.name}
                        className="convo-item-avatar"
                      />
                      <div>
                        <div className="squad-roster-name">
                          {member.name}
                          {isHost && <span className="squad-host-chip">Host</span>}
                        </div>
                        <div className="squad-roster-sub">
                          {member.tag} · {member.preferredPosition}
                        </div>
                      </div>
                    </Link>
                    {member.id !== user?.id && (
                      <Link
                        to={`/messages?user=${member.id}`}
                        className="btn-inline-action"
                        onClick={() => setShowParticipantsModal(false)}
                      >
                        DM
                      </Link>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* REPORT PLAYER / MESSAGE MODAL */}
      {reportTarget && (
        <div
          className="safety-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Report player or message"
        >
          <form className="safety-modal-card" onSubmit={handleSubmitReport}>
            <div className="safety-modal-header">
              <h3>Report {reportTarget.reportedName || 'Player'}</h3>
              <button
                type="button"
                className="btn-modal-close-text"
                onClick={() => setReportTarget(null)}
              >
                Cancel
              </button>
            </div>
            <p className="safety-modal-hint">
              Reports are confidential. The reported player will not see your identity.
            </p>
            <label className="safety-field-label" htmlFor="report-category">
              Reason Category
            </label>
            <select
              id="report-category"
              className="safety-field-input"
              value={reportCategory}
              onChange={(e) => setReportCategory(e.target.value)}
            >
              {REPORT_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>

            <label className="safety-field-label" htmlFor="report-reason">
              Additional Details (optional)
            </label>
            <textarea
              id="report-reason"
              className="safety-field-input"
              rows={3}
              maxLength={500}
              placeholder="Share brief context for moderators..."
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            />

            <div className="safety-modal-footer">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => setReportTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary-action" disabled={submittingReport}>
                {submittingReport ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default Messages
