const express = require('express')
const router = express.Router()
const { getAllMatches, getMatchById, createMatch } = require('../controllers/matchController')
const { protect } = require('../middleware/authMiddleware')

// GET /api/matches - Retrieve all matches with optional filtering
router.get('/', getAllMatches)

// GET /api/matches/:id - Retrieve a single match by ID
router.get('/:id', getMatchById)

// POST /api/matches - Create a new match (authenticated users only)
router.post('/', protect, createMatch)

module.exports = router
