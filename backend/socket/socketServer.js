const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const User = require('../models/User')
const Conversation = require('../models/Conversation')
const chatService = require('../utils/chatService')
const { SESSION_COOKIE_NAME, parseCookies } = require('../utils/cookies')

const extractHandshakeToken = (socket) => {
  const authToken = socket.handshake?.auth?.token
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.startsWith('Bearer ') ? authToken.slice(7).trim() : authToken.trim()
  }
  const authHeader = socket.handshake?.headers?.authorization
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  const cookies = parseCookies(socket.handshake?.headers?.cookie || '')
  if (typeof cookies[SESSION_COOKIE_NAME] === 'string' && cookies[SESSION_COOKIE_NAME].trim()) {
    return cookies[SESSION_COOKIE_NAME].trim()
  }
  return ''
}

const authenticateSocketConnection = async (socket, next) => {
  try {
    const token = extractHandshakeToken(socket)
    if (!token) {
      return next(new Error('Unauthorized: Authentication token is required.'))
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret || jwtSecret.trim() === '') {
      return next(new Error('ConfigurationError: Authentication is unavailable.'))
    }

    let decoded
    try {
      decoded = jwt.verify(token, jwtSecret)
    } catch (err) {
      return next(
        new Error(
          err?.name === 'TokenExpiredError'
            ? 'TokenExpired: Session expired. Please sign in again.'
            : 'Unauthorized: Invalid authentication token.'
        )
      )
    }

    if (!decoded?.userId || !mongoose.isValidObjectId(decoded.userId)) {
      return next(new Error('Unauthorized: Invalid authentication token payload.'))
    }

    if (mongoose.connection.readyState !== 1) {
      return next(new Error('DatabaseUnavailable: Database connection is not active.'))
    }

    const user = await User.findById(decoded.userId).select('name tag avatar tokenVersion').lean()
    if (!user) {
      return next(new Error('Unauthorized: User account no longer exists.'))
    }

    const tokenVersion = decoded.tokenVersion ?? 0
    const currentVersion = user.tokenVersion ?? 0
    if (tokenVersion !== currentVersion) {
      return next(new Error('TokenRevoked: Session revoked. Please sign in again.'))
    }

    socket.user = {
      _id: user._id,
      id: String(user._id),
      name: user.name,
      tag: user.tag,
      avatar: user.avatar || '/avatar.svg',
    }
    socket.userId = String(user._id)
    return next()
  } catch {
    return next(new Error('Unauthorized: Failed to authenticate socket connection.'))
  }
}

const safeAck = (ack, payload) => {
  if (typeof ack === 'function') {
    ack(payload)
  }
}

// Per-socket sliding-window rate limiter to protect WebSocket messaging from floods
const SOCKET_WINDOW_MS = 10 * 1000
const SOCKET_MAX_MESSAGES_PER_WINDOW = 20

const isSocketRateLimited = (socket) => {
  const now = Date.now()
  if (!Array.isArray(socket._msgTimestamps)) {
    socket._msgTimestamps = []
  }
  socket._msgTimestamps = socket._msgTimestamps.filter((ts) => now - ts < SOCKET_WINDOW_MS)
  if (socket._msgTimestamps.length >= SOCKET_MAX_MESSAGES_PER_WINDOW) {
    return true
  }
  socket._msgTimestamps.push(now)
  return false
}

const revokeUserGroupRoomAccess = async (io, { matchId, userId, reason = 'left' }) => {
  if (!io || !matchId || !userId) return
  const userRoom = `user:${String(userId)}`
  const groupRoom = `group:${String(matchId)}`
  try {
    const sockets = await io.in(userRoom).fetchSockets()
    for (const sock of sockets) {
      sock.leave(groupRoom)
    }
    io.to(userRoom).emit('group:membership:updated', {
      matchId: String(matchId),
      action: reason,
      isMember: false,
    })
  } catch {
    // Non-fatal socket cleanup error
  }
}

const initSocketServer = (httpServer, { allowedOrigins = [] } = {}) => {
  const io = new Server(httpServer, {
    pingTimeout: 25000,
    pingInterval: 20000,
    maxHttpBufferSize: 64 * 1024,
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true)
        if (allowedOrigins.includes(origin)) return callback(null, true)
        return callback(new Error(`Socket CORS Error: Origin ${origin} not permitted.`))
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    },
  })

  io.use(authenticateSocketConnection)

  io.on('connection', (socket) => {
    const userId = socket.userId
    socket.join(`user:${userId}`)

    socket.on('dm:join', async (payload = {}, ack) => {
      try {
        const { conversationId } = payload || {}
        if (!conversationId || !mongoose.isValidObjectId(conversationId)) {
          return safeAck(ack, { ok: false, error: 'Invalid conversation ID.' })
        }
        const exists = await Conversation.exists({ _id: conversationId, participants: socket.user._id })
        if (!exists) {
          return safeAck(ack, {
            ok: false,
            error: 'Forbidden: You are not a participant in this conversation.',
          })
        }
        socket.join(`dm:${conversationId}`)
        return safeAck(ack, { ok: true, conversationId: String(conversationId) })
      } catch (err) {
        return safeAck(ack, { ok: false, error: err?.message || 'Unable to join conversation.' })
      }
    })

    socket.on('dm:leave', (payload = {}) => {
      const { conversationId } = payload || {}
      if (conversationId) {
        socket.leave(`dm:${conversationId}`)
      }
    })

    socket.on('group:join', async (payload = {}, ack) => {
      try {
        const { matchId } = payload || {}
        const result = await chatService.getAuthorizedMatchGroup({
          userId: socket.user._id,
          matchId,
        })
        socket.join(`group:${matchId}`)
        return safeAck(ack, { ok: true, matchId: String(matchId), group: result.group })
      } catch (err) {
        return safeAck(ack, { ok: false, error: err?.message || 'Unable to join match group.' })
      }
    })

    socket.on('group:leave', (payload = {}) => {
      const { matchId } = payload || {}
      if (matchId) {
        socket.leave(`group:${matchId}`)
      }
    })

    socket.on('dm:send', async (payload = {}, ack) => {
      try {
        if (isSocketRateLimited(socket)) {
          return safeAck(ack, {
            ok: false,
            error: 'Rate limit exceeded. Please wait a few seconds before sending more messages.',
          })
        }
        const { conversationId, recipientId, content } = payload || {}
        const result = await chatService.startOrSendDirectMessage({
          senderId: socket.user._id,
          recipientId,
          conversationId,
          content,
        })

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

        return safeAck(ack, {
          ok: true,
          data: {
            isNewRequest: result.isNewRequest,
            conversation: result.conversation,
            message: result.message,
          },
        })
      } catch (err) {
        return safeAck(ack, { ok: false, error: err?.message || 'Failed to send direct message.' })
      }
    })

    socket.on('group:send', async (payload = {}, ack) => {
      try {
        if (isSocketRateLimited(socket)) {
          return safeAck(ack, {
            ok: false,
            error: 'Rate limit exceeded. Please wait a few seconds before sending more messages.',
          })
        }
        const { matchId, content } = payload || {}
        const result = await chatService.sendGroupMessage({
          userId: socket.user._id,
          matchId,
          content,
        })

        io.to(`group:${matchId}`).emit('group:new', {
          matchId: String(matchId),
          groupId: result.group.id,
          message: result.message,
        })

        for (const participantId of result.participantIds) {
          if (participantId !== userId) {
            io.to(`user:${participantId}`).emit('group:new', {
              matchId: String(matchId),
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

        return safeAck(ack, {
          ok: true,
          data: {
            group: result.group,
            message: result.message,
          },
        })
      } catch (err) {
        return safeAck(ack, { ok: false, error: err?.message || 'Failed to send group message.' })
      }
    })

    socket.on('chat:read', async (payload = {}, ack) => {
      try {
        const { conversationType, conversationId, matchId } = payload || {}
        if (conversationType === 'group') {
          const result = await chatService.markGroupConversationRead({
            userId: socket.user._id,
            matchId,
          })
          io.to(`group:${matchId}`).emit('chat:read', {
            conversationType: 'group',
            matchId: String(matchId),
            conversationId: result.groupId,
            userId: result.userId,
            readAt: result.readAt,
          })
          io.to(`user:${userId}`).emit('chat:unread:refresh')
          return safeAck(ack, { ok: true, data: result })
        }

        const result = await chatService.markDirectConversationRead({
          userId: socket.user._id,
          conversationId,
        })
        io.to(`dm:${conversationId}`).emit('chat:read', {
          conversationType: 'direct',
          conversationId: String(conversationId),
          userId: result.userId,
          readAt: result.readAt,
        })
        io.to(`user:${userId}`).emit('chat:unread:refresh')
        return safeAck(ack, { ok: true, data: result })
      } catch (err) {
        return safeAck(ack, { ok: false, error: err?.message || 'Failed to update read status.' })
      }
    })
  })

  return io
}

module.exports = {
  initSocketServer,
  revokeUserGroupRoomAccess,
  extractHandshakeToken,
  authenticateSocketConnection,
}
