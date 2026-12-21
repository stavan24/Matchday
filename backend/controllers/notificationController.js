const mongoose = require('mongoose')
const Notification = require('../models/Notification')

const SAFE_ACTOR_FIELDS = 'name tag avatar preferredPosition skillLevel'
const SAFE_MATCH_FIELDS = 'title venue location kickoffAt format status'

const formatNotification = (doc) => {
  if (!doc) return null

  const actor =
    doc.actor && typeof doc.actor === 'object'
      ? {
          id: String(doc.actor._id || doc.actor.id),
          name: doc.actor.name,
          tag: doc.actor.tag,
          avatar: doc.actor.avatar || '/avatar.svg',
          preferredPosition: doc.actor.preferredPosition,
          skillLevel: doc.actor.skillLevel,
        }
      : null

  const match =
    doc.match && typeof doc.match === 'object'
      ? {
          id: String(doc.match._id || doc.match.id),
          title: doc.match.title,
          venue: doc.match.venue,
          location: doc.match.location,
          kickoffAt: doc.match.kickoffAt,
          format: doc.match.format,
          status: doc.match.status,
        }
      : null

  return {
    id: String(doc._id || doc.id),
    recipient: String(doc.recipient),
    actor,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    match,
    conversationId: doc.conversationId ? String(doc.conversationId) : null,
    conversationType: doc.conversationType || null,
    isRead: Boolean(doc.isRead),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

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
 * GET /api/notifications
 * Retrieve paginated notifications belonging exclusively to the authenticated user.
 */
const getNotifications = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const parsedPage = Number.parseInt(req.query.page, 10)
    const parsedLimit = Number.parseInt(req.query.limit, 10)

    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 15
    const skip = (page - 1) * limit

    const filter = { recipient: req.user._id }

    const [docs, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate('actor', SAFE_ACTOR_FIELDS)
        .populate('match', SAFE_MATCH_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit))

    return res.status(200).json({
      success: true,
      data: docs.map(formatNotification),
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: skip + docs.length < total,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/notifications/unread-count
 * Retrieve unread notification count for the authenticated user.
 */
const getUnreadCount = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    })

    return res.status(200).json({
      success: true,
      unreadCount,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * PATCH /api/notifications/:id/read
 * Mark a single notification belonging to the authenticated user as read.
 */
const markNotificationRead = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Invalid notification ID format.',
      })
    }

    const updated = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    )
      .populate('actor', SAFE_ACTOR_FIELDS)
      .populate('match', SAFE_MATCH_FIELDS)
      .lean()

    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Notification not found.',
      })
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    })

    return res.status(200).json({
      success: true,
      data: formatNotification(updated),
      unreadCount,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications belonging to the authenticated user as read.
 */
const markAllNotificationsRead = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    )

    return res.status(200).json({
      success: true,
      modifiedCount: result.modifiedCount ?? 0,
      unreadCount: 0,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * DELETE /api/notifications/:id
 * Delete one notification belonging exclusively to the authenticated user.
 */
const deleteNotification = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Invalid notification ID format.',
      })
    }

    const deleted = await Notification.findOneAndDelete({
      _id: id,
      recipient: req.user._id,
    }).lean()

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Notification not found.',
      })
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    })

    return res.status(200).json({
      success: true,
      message: 'Notification deleted.',
      unreadCount,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * DELETE /api/notifications
 * Clear all notifications belonging exclusively to the authenticated user.
 */
const clearAllNotifications = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return

    const result = await Notification.deleteMany({ recipient: req.user._id })

    return res.status(200).json({
      success: true,
      deletedCount: result.deletedCount ?? 0,
      unreadCount: 0,
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
}
