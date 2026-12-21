const mongoose = require('mongoose')
const chatService = require('../utils/chatService')

const ensureDbReady = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      error: 'DatabaseUnavailable',
      message: 'Database connection is not active.',
    })
    return false
  }
  return true
}

const getIo = (req) => req.app?.get('io') || null

/**
 * GET /api/messages/summary
 * Return unread counts for navigation badge (direct unread messages + pending incoming requests + match groups).
 */
const getUnreadSummary = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const [dmData, groupData] = await Promise.all([
      chatService.listDirectConversations(req.user._id),
      chatService.listUserMatchGroups(req.user._id),
    ])

    const unreadDmCount = dmData.unreadDmCount
    const incomingRequestCount = dmData.incomingRequestCount
    const unreadGroupCount = groupData.unreadGroupCount

    return res.status(200).json({
      success: true,
      data: {
        unreadDmCount,
        incomingRequestCount,
        unreadGroupCount,
        totalUnread: unreadDmCount + incomingRequestCount + unreadGroupCount,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/messages/direct
 * List all 1-to-1 conversations and message requests for the authenticated player.
 */
const listDirect = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const result = await chatService.listDirectConversations(req.user._id)
    return res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * POST /api/messages/direct
 * Initiate a DM request to a recipient player or send a message inside an existing direct conversation.
 */
const sendDirect = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { recipientId, conversationId, content } = req.body || {}

    const result = await chatService.startOrSendDirectMessage({
      senderId: req.user._id,
      recipientId,
      conversationId,
      content,
    })

    const io = getIo(req)
    if (io) {
      if (result.isNewRequest) {
        io.to(`user:${result.recipientId}`).emit('dm:request:new', {
          conversation: result.conversationForRecipient,
          message: result.message,
        })
      } else {
        io.to(`dm:${result.conversation.id}`).emit('dm:new', {
          conversationId: result.conversation.id,
          message: result.message,
        })
        io.to(`user:${result.recipientId}`).emit('dm:new', {
          conversationId: result.conversation.id,
          conversation: result.conversationForRecipient,
          message: result.message,
        })
      }
      io.to(`user:${result.recipientId}`).emit('chat:unread:refresh')
    }

    return res.status(result.isNewRequest ? 201 : 200).json({
      success: true,
      data: {
        isNewRequest: result.isNewRequest,
        conversation: result.conversation,
        message: result.message,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/messages/direct/:conversationId/messages
 * Retrieve paginated message history for a direct conversation.
 */
const getDirectHistory = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { conversationId } = req.params
    const { before, limit } = req.query

    const [conversation, history] = await Promise.all([
      chatService.getDirectConversationDetails({ userId: req.user._id, conversationId }),
      chatService.getDirectMessages({ userId: req.user._id, conversationId, before, limit }),
    ])

    return res.status(200).json({
      success: true,
      data: {
        conversation,
        ...history,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * PATCH /api/messages/direct/:conversationId/request
 * Accept or decline a pending DM request (recipient only).
 */
const respondToRequest = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { conversationId } = req.params
    const { action } = req.body || {}

    const result = await chatService.respondToMessageRequest({
      userId: req.user._id,
      conversationId,
      action,
    })

    const io = getIo(req)
    if (io) {
      io.to(`user:${result.requesterId}`).emit('dm:request:updated', {
        action: result.action,
        conversation: result.conversationForRequester,
      })
      io.to(`dm:${conversationId}`).emit('dm:request:updated', {
        action: result.action,
        conversationId,
      })
      io.to(`user:${req.user._id}`).emit('chat:unread:refresh')
    }

    return res.status(200).json({
      success: true,
      data: result.conversationForResponder,
      message:
        action === 'accept'
          ? 'Message request accepted. You can now chat freely.'
          : 'Message request declined.',
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * PATCH /api/messages/direct/:conversationId/read
 * Mark direct conversation messages as read for the authenticated participant.
 */
const markDirectRead = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { conversationId } = req.params

    const result = await chatService.markDirectConversationRead({
      userId: req.user._id,
      conversationId,
    })

    const io = getIo(req)
    if (io) {
      io.to(`dm:${conversationId}`).emit('chat:read', {
        conversationType: 'direct',
        conversationId,
        userId: result.userId,
        readAt: result.readAt,
      })
      io.to(`user:${req.user._id}`).emit('chat:unread:refresh')
    }

    return res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/messages/groups
 * List all Match Group Chats where the authenticated user is organizer or joined player.
 */
const listGroups = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const result = await chatService.listUserMatchGroups(req.user._id)
    return res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/messages/groups/match/:matchId/messages
 * Verify current match membership, initialize group if missing, and fetch paginated messages.
 */
const getGroupHistoryByMatch = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { matchId } = req.params
    const { before, limit } = req.query

    const result = await chatService.getGroupMessages({
      userId: req.user._id,
      matchId,
      before,
      limit,
    })

    return res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * POST /api/messages/groups/match/:matchId
 * Send a message to a Match Group Chat (verified member only, non-cancelled matches only).
 */
const sendGroup = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { matchId } = req.params
    const { content } = req.body || {}

    const result = await chatService.sendGroupMessage({
      userId: req.user._id,
      matchId,
      content,
    })

    const io = getIo(req)
    if (io) {
      io.to(`group:${matchId}`).emit('group:new', {
        matchId,
        groupId: result.group.id,
        message: result.message,
      })
      for (const participantId of result.participantIds) {
        if (participantId !== String(req.user._id)) {
          io.to(`user:${participantId}`).emit('group:new', {
            matchId,
            groupId: result.group.id,
            group: chatService.formatMatchGroupConversation(
              result.rawGroup,
              result.rawMatch,
              participantId
            ),
            message: result.message,
          })
          io.to(`user:${participantId}`).emit('chat:unread:refresh')
        }
      }
    }

    return res.status(201).json({
      success: true,
      data: {
        group: result.group,
        message: result.message,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * PATCH /api/messages/groups/match/:matchId/read
 * Mark match group messages as read for the authenticated participant.
 */
const markGroupRead = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { matchId } = req.params

    const result = await chatService.markGroupConversationRead({
      userId: req.user._id,
      matchId,
    })

    const io = getIo(req)
    if (io) {
      io.to(`group:${matchId}`).emit('chat:read', {
        conversationType: 'group',
        matchId,
        conversationId: result.groupId,
        userId: result.userId,
        readAt: result.readAt,
      })
      io.to(`user:${req.user._id}`).emit('chat:unread:refresh')
    }

    return res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  getUnreadSummary,
  listDirect,
  sendDirect,
  getDirectHistory,
  respondToRequest,
  markDirectRead,
  listGroups,
  getGroupHistoryByMatch,
  sendGroup,
  markGroupRead,
}
