const mongoose = require('mongoose')
const User = require('../models/User')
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

/**
 * POST /api/matches
 * Create a new football match owned by the authenticated user (req.user).
 */
const createMatch = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication is required to create a match.',
      })
    }

    const {
      title,
      venue,
      address,
      location,
      kickoffAt,
      time,
      duration,
      format,
      skill,
      totalCapacity,
      fee,
      priceValue,
      description,
      rules,
      instructions,
      amenities,
    } = req.body || {}

    const errors = []

    if (!kickoffAt) {
      errors.push('Kickoff date and time (kickoffAt) is required.')
    }
    const parsedKickoff = kickoffAt ? new Date(kickoffAt) : null
    if (kickoffAt && (!parsedKickoff || Number.isNaN(parsedKickoff.getTime()))) {
      errors.push('Kickoff date and time must be a valid date.')
    } else if (parsedKickoff && parsedKickoff.getTime() < Date.now() - 60000) {
      errors.push('Kickoff date and time cannot be in the past.')
    }

    if (totalCapacity === undefined || totalCapacity === null || totalCapacity === '') {
      errors.push('Total player capacity is required.')
    }
    const parsedCapacity = Number(totalCapacity)
    if (
      totalCapacity !== undefined &&
      totalCapacity !== null &&
      totalCapacity !== '' &&
      (!Number.isInteger(parsedCapacity) || parsedCapacity < 4 || parsedCapacity > 50)
    ) {
      errors.push('Total capacity must be a whole number between 4 and 50.')
    }

    let normalizedDuration = '90 mins'
    if (duration !== undefined && duration !== null) {
      if (typeof duration !== 'string' || !duration.trim() || duration.trim().length > 40) {
        errors.push('Duration must be a valid non-empty string up to 40 characters.')
      } else {
        normalizedDuration = duration.trim()
      }
    }

    let normalizedAmenities = ['Bibs Provided', 'Match Ball', 'Drinking Water']
    if (amenities !== undefined) {
      if (!Array.isArray(amenities) || amenities.length > 20) {
        errors.push('Amenities must be an array with at most 20 items.')
      } else {
        normalizedAmenities = amenities
          .filter((item) => typeof item === 'string' && item.trim() !== '')
          .map((item) => item.trim())
      }
    }

    let resolvedPriceValue = 0
    let resolvedFee = 'Free'

    if (priceValue !== undefined && priceValue !== null && priceValue !== '') {
      const numPrice = Number(priceValue)
      if (!Number.isFinite(numPrice) || numPrice < 0) {
        errors.push('Match fee cannot be negative.')
      } else {
        resolvedPriceValue = numPrice
        resolvedFee = numPrice === 0 ? 'Free' : `₹${numPrice} / player`
      }
    } else if (fee !== undefined && fee !== null && String(fee).trim() !== '') {
      const rawFee = String(fee).trim()
      if (rawFee.toLowerCase().includes('free')) {
        resolvedPriceValue = 0
        resolvedFee = 'Free'
      } else {
        if (rawFee.startsWith('-')) {
          errors.push('Match fee cannot be negative.')
        } else {
          const digits = rawFee.replace(/[^0-9.]/g, '')
          const parsedFee = digits ? Number(digits) : NaN
          if (!Number.isFinite(parsedFee) || parsedFee < 0) {
            errors.push('Please provide a valid match fee amount or Free.')
          } else {
            resolvedPriceValue = parsedFee
            resolvedFee = parsedFee === 0 ? 'Free' : `₹${parsedFee} / player`
          }
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: errors.join(' '),
      })
    }

    const match = await Match.create({
      title,
      venue,
      address,
      location,
      kickoffAt: parsedKickoff,
      time: typeof time === 'string' ? time.trim() : '',
      duration: normalizedDuration,
      format,
      skill,
      description,
      instructions: typeof instructions === 'string' ? instructions.trim() : '',
      ...(typeof rules === 'string' && rules.trim() !== '' && { rules: rules.trim() }),
      amenities: normalizedAmenities,
      // Always derive organizer strictly from authenticated req.user
      organizerId: req.user._id,
      organizer: {
        name: req.user.name,
        avatar: req.user.avatar || '/avatar.svg',
        rating: 5.0,
        matchesHosted: (req.user.matchesOrganized || 0) + 1,
        role: 'Host & Organizer',
      },
      // New matches start with zero participants
      players: [],
      totalCapacity: parsedCapacity,
      registeredPlayers: 0,
      availableSlots: parsedCapacity,
      fee: resolvedFee,
      priceValue: resolvedPriceValue,
      status: 'upcoming',
    })

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { matchesOrganized: 1 },
    })

    await match.populate('organizerId', PUBLIC_USER_FIELDS)

    return res.status(201).json({
      success: true,
      message: 'Match created successfully.',
      data: match,
    })
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors || {}).map((e) => e.message)
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: messages.join(' ') || err.message,
      })
    }
    return next(err)
  }
}

module.exports = {
  getAllMatches,
  getMatchById,
  createMatch,
}
