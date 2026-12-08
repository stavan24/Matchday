const express = require('express')
const router = express.Router()
const {
  getAllMatches,
  getMyMatches,
  getMatchById,
  createMatch,
  updateMatch,
  cancelMatch,
  joinMatch,
  leaveMatch,
} = require('../controllers/matchController')
const { protect } = require('../middleware/authMiddleware')

// GET /api/matches - Retrieve all matches with optional filtering
router.get('/', getAllMatches)

// GET /api/matches/my - Retrieve matches organized or joined by the authenticated user
router.get('/my', protect, getMyMatches)

// GET /api/matches/:id - Retrieve a single match by ID
router.get('/:id', getMatchById)

// POST /api/matches - Create a new match (authenticated users only)
router.post('/', protect, createMatch)

// PUT/PATCH /api/matches/:id - Update match details (organizer only)
router.put('/:id', protect, updateMatch)
router.patch('/:id', protect, updateMatch)

// POST /api/matches/:id/cancel - Cancel an upcoming match (organizer only)
router.post('/:id/cancel', protect, cancelMatch)

// POST /api/matches/:id/join - Join an upcoming match (authenticated users only)
router.post('/:id/join', protect, joinMatch)

// POST /api/matches/:id/leave - Leave an upcoming match (authenticated users only)
router.post('/:id/leave', protect, leaveMatch)

module.exports = router
