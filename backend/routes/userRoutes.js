const express = require('express')
const router = express.Router()
const {
  getMyPreferences,
  updateMyPreferences,
  getPublicUserProfile,
} = require('../controllers/userController')
const { protect, attachOptionalUser } = require('../middleware/authMiddleware')

// GET/PUT/PATCH /api/users/me/preferences - Manage authenticated user's settings/preferences
router.get('/me/preferences', protect, getMyPreferences)
router.put('/me/preferences', protect, updateMyPreferences)
router.patch('/me/preferences', protect, updateMyPreferences)

// GET /api/users/:id - Retrieve a sanitized public player profile respecting privacy settings
router.get('/:id', attachOptionalUser, getPublicUserProfile)

module.exports = router
