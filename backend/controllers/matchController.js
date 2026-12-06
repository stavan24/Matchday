const mongoose = require('mongoose')
require('../models/User')
const Match = require('../models/Match')

const VALID_LOCATIONS = ['Thane', 'Mumbai', 'Navi Mumbai']
const VALID_FORMATS = ['5v5', '7v7', '11v11']
const VALID_SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const VALID_STATUSES = ['upcoming', 'ongoing', 'completed', 'cancelled', 'past']

// Explicit public projection whitelist so private fields (passwordHash, email, phone) are never exposed
const PUBLIC_USER_FIELDS = 'name tag avatar city preferredPosition skillLevel matchesPlayed matchesOrganized'

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const buildKickoffRange = (dateFilter) => {
  const normalized = String(dateFilter).trim()
  const now = new Date()

  const startOfDay = (baseDate, offsetDays = 0) => {
    const d = new Date(baseDate)
    d.setDate(d.getDate() + offsetDays)
    d.setHours(0, 0, 0, 0)
    return d
  }

  const endOfDay = (baseDate, offsetDays = 0) => {
    const d = new Date(baseDate)
    d.setDate(d.getDate() + offsetDays)
    d.setHours(23, 59, 59, 999)
    return d
  }

  if (normalized === 'Today') {
    return { $gte: startOfDay(now, 0), $lte: endOfDay(now, 0) }
  }

  if (normalized === 'Tomorrow') {
    return { $gte: startOfDay(now, 1), $lte: endOfDay(now, 1) }
  }

  if (normalized === 'This Weekend') {
    const day = now.getDay()
    if (day === 0) {
      return { $gte: startOfDay(now, 0), $lte: endOfDay(now, 0) }
    }
    if (day === 6) {
      return { $gte: startOfDay(now, 0), $lte: endOfDay(now, 1) }
    }
    const daysUntilSaturday = 6 - day
    return {
      $gte: startOfDay(now, daysUntilSaturday),
      $lte: endOfDay(now, daysUntilSaturday + 1),
    }
  }

  // Support explicit YYYY-MM-DD calendar date filter
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    const [year, month, day] = normalized.split('-').map(Number)
    const parsed = new Date(year, month - 1, day)
    if (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    ) {
      return { $gte: startOfDay(parsed, 0), $lte: endOfDay(parsed, 0) }
    }
  }

  return null
}

/**
 * GET /api/matches
 * Retrieve matches from MongoDB with optional location, date, format, skill, status, and search filters.
 */
const getAllMatches = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const { location, date, format, skill, status, q, search } = req.query
    const query = {}
    const validationErrors = []

    if (location && location !== 'All') {
      if (!VALID_LOCATIONS.includes(location)) {
        validationErrors.push(`Invalid location "${location}". Allowed: ${VALID_LOCATIONS.join(', ')}`)
      } else {
        query.location = location
      }
    }

    if (format && format !== 'All') {
      if (!VALID_FORMATS.includes(format)) {
        validationErrors.push(`Invalid format "${format}". Allowed: ${VALID_FORMATS.join(', ')}`)
      } else {
        query.format = format
      }
    }

    if (skill && skill !== 'All') {
      if (!VALID_SKILLS.includes(skill)) {
        validationErrors.push(`Invalid skill "${skill}". Allowed: ${VALID_SKILLS.join(', ')}`)
      } else {
        query.skill = skill
      }
    }

    if (status && status !== 'All') {
      if (!VALID_STATUSES.includes(status)) {
        validationErrors.push(`Invalid status "${status}". Allowed: ${VALID_STATUSES.join(', ')}`)
      } else {
        query.status = status
      }
    }

    if (date && date !== 'All') {
      const range = buildKickoffRange(date)
      if (!range) {
        validationErrors.push(
          `Invalid date filter "${date}". Use Today, Tomorrow, This Weekend, All, or YYYY-MM-DD.`
        )
      } else {
        query.kickoffAt = range
      }
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: validationErrors.join('; '),
      })
    }

    const searchText = (q || search || '').trim()
    if (searchText) {
      const pattern = new RegExp(escapeRegex(searchText), 'i')
      query.$or = [
        { title: pattern },
        { venue: pattern },
        { address: pattern },
        { location: pattern },
      ]
    }

    const matches = await Match.find(query)
      .populate('organizerId', PUBLIC_USER_FIELDS)
      .populate('players.userId', PUBLIC_USER_FIELDS)
      .sort({ kickoffAt: 1 })

    return res.status(200).json({
      success: true,
      count: matches.length,
      data: matches,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/matches/:id
 * Retrieve a single match document by MongoDB ObjectId.
 */
const getMatchById = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Invalid match ID format.',
      })
    }

    const match = await Match.findById(id)
      .populate('organizerId', PUBLIC_USER_FIELDS)
      .populate('players.userId', PUBLIC_USER_FIELDS)

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Match not found.',
      })
    }

    return res.status(200).json({
      success: true,
      data: match,
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  getAllMatches,
  getMatchById,
}
