const express = require('express')
const router = express.Router()
const {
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
} = require('../controllers/chatController')
const { protect } = require('../middleware/authMiddleware')
const { messageSendLimiter } = require('../middleware/rateLimiters')

// All messaging APIs strictly require JWT authentication
router.use(protect)

// Unread summary badge
router.get('/summary', getUnreadSummary)

// Direct 1-to-1 Messaging & Requests
router.get('/direct', listDirect)
router.post('/direct', messageSendLimiter, sendDirect)
router.get('/direct/:conversationId/messages', getDirectHistory)
router.patch('/direct/:conversationId/request', respondToRequest)
router.patch('/direct/:conversationId/read', markDirectRead)

// Match Group Chats
router.get('/groups', listGroups)
router.get('/groups/match/:matchId/messages', getGroupHistoryByMatch)
router.post('/groups/match/:matchId', messageSendLimiter, sendGroup)
router.patch('/groups/match/:matchId/read', markGroupRead)

module.exports = router
