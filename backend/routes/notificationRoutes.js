const express = require('express')
const router = express.Router()
const {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
} = require('../controllers/notificationController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

// GET /api/notifications - List paginated notifications for current user
router.get('/', getNotifications)

// GET /api/notifications/unread-count - Get unread count for current user
router.get('/unread-count', getUnreadCount)

// PATCH /api/notifications/read-all - Mark all current user notifications read
router.patch('/read-all', markAllNotificationsRead)

// PATCH /api/notifications/:id/read - Mark single notification read
router.patch('/:id/read', markNotificationRead)

// DELETE /api/notifications - Clear all current user notifications
router.delete('/', clearAllNotifications)

// DELETE /api/notifications/:id - Delete single notification
router.delete('/:id', deleteNotification)

module.exports = router
