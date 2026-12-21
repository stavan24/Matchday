const mongoose = require('mongoose')
const User = require('../models/User')
const UserBlock = require('../models/UserBlock')
const MessageReport = require('../models/MessageReport')
const Message = require('../models/Message')
const { formatChatParticipant } = require('../utils/chatService')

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

/**
 * GET /api/safety/blocks
 * Return players currently blocked by the authenticated user.
 */
const listBlockedUsers = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const docs = await UserBlock.find({ blocker: req.user._id })
      .populate('blocked', 'name tag avatar preferredPosition skillLevel')
      .sort({ createdAt: -1 })
      .lean()

    const blockedUsers = docs
      .filter((doc) => doc.blocked)
      .map((doc) => ({
        blockId: String(doc._id),
        blockedAt: doc.createdAt,
        user: formatChatParticipant(doc.blocked),
      }))

    return res.status(200).json({
      success: true,
      data: blockedUsers,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * POST /api/safety/blocks/:userId
 * Block a player from initiating or continuing DMs with the authenticated user.
 */
const blockUser = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const { userId } = req.params
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Invalid player ID format.',
      })
    }

    if (String(userId) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'You cannot block yourself.',
      })
    }

    const target = await User.findById(userId).select('_id name tag').lean()
    if (!target) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Player not found.',
      })
    }

    await UserBlock.findOneAndUpdate(
      { blocker: req.user._id, blocked: userId },
      { $setOnInsert: { blocker: req.user._id, blocked: userId } },
      { upsert: true, new: true }
    )

    return res.status(200).json({
      success: true,
      message: `${target.name} has been blocked.`,
      data: { blockedUserId: String(userId), blockedByMe: true },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * DELETE /api/safety/blocks/:userId
 * Remove a player block created by the authenticated user.
 */
const unblockUser = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const { userId } = req.params
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Invalid player ID format.',
      })
    }

    await UserBlock.deleteOne({ blocker: req.user._id, blocked: userId })

    return res.status(200).json({
      success: true,
      message: 'Player unblocked.',
      data: { blockedUserId: String(userId), blockedByMe: false },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * POST /api/safety/reports
 * Submit an abuse report referencing a player and optional message/conversation.
 * Reporter identity is strictly stored from req.user._id and never shared with the reported user.
 */
const reportUserOrMessage = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const { reportedUserId, conversationId = null, conversationType = 'direct', messageId = null, category, reason = '' } =
      req.body || {}

    if (!reportedUserId || !mongoose.isValidObjectId(reportedUserId)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'A valid reported player ID is required.',
      })
    }

    if (String(reportedUserId) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'You cannot report yourself.',
      })
    }

    if (!MessageReport.REPORT_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: `Category must be one of: ${MessageReport.REPORT_CATEGORIES.join(', ')}.`,
      })
    }

    const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 500) : ''

    const target = await User.findById(reportedUserId).select('_id').lean()
    if (!target) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Reported player not found.',
      })
    }

    if (conversationId && !mongoose.isValidObjectId(conversationId)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Invalid conversation ID format.',
      })
    }

    if (messageId) {
      if (!mongoose.isValidObjectId(messageId)) {
        return res.status(400).json({
          success: false,
          error: 'ValidationError',
          message: 'Invalid message ID format.',
        })
      }
      const msgExists = await Message.exists({ _id: messageId, senderId: reportedUserId })
      if (!msgExists) {
        return res.status(404).json({
          success: false,
          error: 'NotFound',
          message: 'Referenced message was not found.',
        })
      }
    }

    // Prevent spam: block duplicate report for same message or repeated user reports within 1 hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
    const duplicate = await MessageReport.findOne(
      messageId
        ? { reporter: req.user._id, reportedUser: reportedUserId, messageId }
        : {
            reporter: req.user._id,
            reportedUser: reportedUserId,
            createdAt: { $gte: oneHourAgo },
          }
    )
      .select('_id')
      .lean()

    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: 'DuplicateReport',
        message: 'You have already submitted a report for this player/message recently.',
      })
    }

    const report = await MessageReport.create({
      reporter: req.user._id,
      reportedUser: reportedUserId,
      conversationType: conversationType === 'group' ? 'group' : 'direct',
      conversationId: conversationId || null,
      messageId: messageId || null,
      category,
      reason: cleanReason,
    })

    return res.status(201).json({
      success: true,
      message: 'Report submitted confidentially for review. Thank you for keeping MatchDay safe.',
      data: {
        id: String(report._id),
        category: report.category,
        createdAt: report.createdAt,
      },
    })
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'DuplicateReport',
        message: 'You have already reported this message.',
      })
    }
    return next(err)
  }
}

module.exports = {
  listBlockedUsers,
  blockUser,
  unblockUser,
  reportUserOrMessage,
}
