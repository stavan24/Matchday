const express = require('express')
const router = express.Router()
const { getAllMatches, getMatchById } = require('../controllers/matchController')

// GET /api/matches - Retrieve all matches with optional filtering
router.get('/', getAllMatches)

// GET /api/matches/:id - Retrieve a single match by ID
router.get('/:id', getMatchById)

module.exports = router
