const express = require('express')
const router = express.Router()
const {
  getAllMatches,
  getNearbyMatches,
  getRecommendedMatches,
  getMyMatches,
  getMatchById,
  createMatch,
  updateMatch,
  cancelMatch,
  joinMatch,
  leaveMatch,
} = require('../controllers/matchController')
const { protect, attachOptionalUser } = require('../middleware/authMiddleware')
const { matchWriteLimiter } = require('../middleware/rateLimiters')

// GET /api/matches - Advanced discovery with filters, search, sorting, optional nearby coords, and pagination
router.get('/', attachOptionalUser, getAllMatches)

// GET /api/matches/nearby - Nearby upcoming matches with geospatial radius + city fallback
router.get('/nearby', attachOptionalUser, getNearbyMatches)

// GET /api/matches/recommended - Smart match recommendations for authenticated player
router.get('/recommended', attachOptionalUser, getRecommendedMatches)

// GET /api/matches/my - Retrieve matches organized or joined by the authenticated user
router.get('/my', protect, getMyMatches)

// GET /api/matches/:id - Retrieve a single match by ID
router.get('/:id', getMatchById)

// POST /api/matches - Create a new match (authenticated users only)
router.post('/', protect, matchWriteLimiter, createMatch)

// PUT/PATCH /api/matches/:id - Update match details (organizer only)
router.put('/:id', protect, matchWriteLimiter, updateMatch)
router.patch('/:id', protect, matchWriteLimiter, updateMatch)

// POST /api/matches/:id/cancel - Cancel an upcoming match (organizer only)
router.post('/:id/cancel', protect, matchWriteLimiter, cancelMatch)

// POST /api/matches/:id/join - Join an upcoming match (authenticated users only)
router.post('/:id/join', protect, matchWriteLimiter, joinMatch)

// POST /api/matches/:id/leave - Leave an upcoming match (authenticated users only)
router.post('/:id/leave', protect, matchWriteLimiter, leaveMatch)

module.exports = router
