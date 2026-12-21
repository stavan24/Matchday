const express = require('express')
const router = express.Router()
const {
  discoverPlayers,
  getCommunityOverview,
  getMyPreferences,
  updateMyPreferences,
  updateMyAvailability,
  getPublicUserProfile,
  getPublicUserMatches,
} = require('../controllers/userController')
const {
  followPlayer,
  unfollowPlayer,
  getFollowStatus,
  getPlayerFollowers,
  getPlayerFollowing,
} = require('../controllers/followController')
const { protect, attachOptionalUser } = require('../middleware/authMiddleware')
const { followLimiter } = require('../middleware/rateLimiters')

// GET /api/users - Authenticated player discovery with filters, sorting, and pagination
router.get('/', protect, discoverPlayers)

// GET /api/users/community - Authenticated community hub sections derived from real MongoDB activity
router.get('/community', protect, getCommunityOverview)

// GET/PUT/PATCH /api/users/me/preferences - Manage authenticated user's settings/preferences
router.get('/me/preferences', protect, getMyPreferences)
router.put('/me/preferences', protect, updateMyPreferences)
router.patch('/me/preferences', protect, updateMyPreferences)

// PUT/PATCH /api/users/me/availability - Manage authenticated user's playing availability
router.put('/me/availability', protect, updateMyAvailability)
router.patch('/me/availability', protect, updateMyAvailability)

// Social Following endpoints
router.get('/:id/follow-status', protect, getFollowStatus)
router.post('/:id/follow', protect, followLimiter, followPlayer)
router.delete('/:id/follow', protect, followLimiter, unfollowPlayer)
router.get('/:id/followers', attachOptionalUser, getPlayerFollowers)
router.get('/:id/following', attachOptionalUser, getPlayerFollowing)

// GET /api/users/:id/matches - Retrieve player's public hosted & upcoming match activity
router.get('/:id/matches', attachOptionalUser, getPublicUserMatches)

// GET /api/users/:id - Retrieve a sanitized public player profile respecting privacy settings
router.get('/:id', attachOptionalUser, getPublicUserProfile)

module.exports = router
