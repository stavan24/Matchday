const mongoose = require('mongoose')
const User = require('../models/User')
const Match = require('../models/Match')
const Notification = require('../models/Notification')
const { buildSafePreferences } = require('../utils/userPreferences')

const VALID_LOCATIONS = ['Thane', 'Mumbai', 'Navi Mumbai']
const VALID_FORMATS = ['5v5', '7v7', '11v11']
const VALID_SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const VALID_STATUSES = ['upcoming', 'ongoing', 'completed', 'cancelled', 'past']

// Explicit public projection whitelist so private fields (passwordHash, email, phone) are never exposed
const PUBLIC_USER_FIELDS = 'name tag avatar city preferredPosition skillLevel matchesPlayed matchesOrganized'

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const normalizeMatchResponse = (matchDoc, now = new Date()) => {
  if (!matchDoc) return matchDoc
  const obj = typeof matchDoc.toObject === 'function' ? matchDoc.toObject() : { ...matchDoc }
  if (obj.status === 'upcoming' && obj.kickoffAt && new Date(obj.kickoffAt) <= now) {
    obj.status = 'past'
  }
  return obj
}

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
    const andConditions = []
    const validationErrors = []
    const now = new Date()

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
      } else if (status === 'upcoming') {
        andConditions.push({ status: 'upcoming', kickoffAt: { $gt: now } })
      } else if (status === 'past') {
        andConditions.push({
          $or: [{ status: 'past' }, { status: 'upcoming', kickoffAt: { $lte: now } }],
        })
      } else {
        andConditions.push({ status })
      }
    }

    if (date && date !== 'All') {
      const range = buildKickoffRange(date)
      if (!range) {
        validationErrors.push(
          `Invalid date filter "${date}". Use Today, Tomorrow, This Weekend, All, or YYYY-MM-DD.`
        )
      } else {
        andConditions.push({ kickoffAt: range })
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
      andConditions.push({
        $or: [
          { title: pattern },
          { venue: pattern },
          { address: pattern },
          { location: pattern },
        ],
      })
    }

    if (andConditions.length > 0) {
      query.$and = andConditions
    }

    const matches = await Match.find(query)
      .populate('organizerId', PUBLIC_USER_FIELDS)
      .populate('players.userId', PUBLIC_USER_FIELDS)
      .sort({ kickoffAt: 1 })
      .lean()

    const normalizedMatches = matches.map((match) => normalizeMatchResponse(match, now))

    return res.status(200).json({
      success: true,
      count: normalizedMatches.length,
      data: normalizedMatches,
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
      data: normalizeMatchResponse(match),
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

const POSITION_MAP = {
  forward: 'Forward',
  fwd: 'Forward',
  striker: 'Forward',
  st: 'Forward',
  winger: 'Forward',
  midfielder: 'Midfielder',
  mid: 'Midfielder',
  cm: 'Midfielder',
  cam: 'Midfielder',
  cdm: 'Midfielder',
  defender: 'Defender',
  def: 'Defender',
  cb: 'Defender',
  lb: 'Defender',
  rb: 'Defender',
  goalkeeper: 'Goalkeeper',
  gk: 'Goalkeeper',
  keeper: 'Goalkeeper',
  player: 'Player',
}

const resolvePlayerPosition = (preferredPosition) => {
  if (!preferredPosition || typeof preferredPosition !== 'string') return 'Player'
  return POSITION_MAP[preferredPosition.trim().toLowerCase()] || 'Player'
}

const POSITION_PREFERRED_NUMBERS = {
  Goalkeeper: [1, 13, 23, 30, 99],
  Defender: [4, 5, 2, 3, 6, 12, 15, 22, 24],
  Midfielder: [8, 10, 6, 14, 16, 18, 20, 21],
  Forward: [9, 11, 7, 17, 19, 27, 29],
  Player: [10, 7, 8, 9, 11, 4, 5, 1, 2, 3],
}

const pickAvailableJerseyNumber = (players = [], resolvedPosition = 'Player') => {
  const used = new Set(
    (Array.isArray(players) ? players : [])
      .map((player) => Number(player?.number))
      .filter((num) => Number.isInteger(num) && num >= 1 && num <= 99)
  )

  const preferred =
    POSITION_PREFERRED_NUMBERS[resolvedPosition] || POSITION_PREFERRED_NUMBERS.Player
  for (const candidate of preferred) {
    if (!used.has(candidate)) return candidate
  }

  for (let num = 1; num <= 99; num += 1) {
    if (!used.has(num)) return num
  }

  return 10
}

const loadPopulatedMatch = async (id, now = new Date()) => {
  const match = await Match.findById(id)
    .populate('organizerId', PUBLIC_USER_FIELDS)
    .populate('players.userId', PUBLIC_USER_FIELDS)
    .lean()
  return normalizeMatchResponse(match, now)
}

const sendParticipationFailure = (res, result) => {
  return res.status(result.status).json({
    success: false,
    error: result.error,
    message: result.message,
  })
}

const NOTIFICATION_TYPE_TO_PREF_KEY = {
  MATCH_JOINED: 'matchJoined',
  MATCH_LEFT: 'matchLeft',
  MATCH_UPDATED: 'matchUpdated',
  MATCH_CANCELLED: 'matchCancelled',
  JOIN_SUCCESS: 'joinSuccess',
}

const isNotificationAllowedForUser = (userDoc, type) => {
  const prefs = buildSafePreferences(userDoc).notifications
  if (!prefs.enabled) return false
  const prefKey = NOTIFICATION_TYPE_TO_PREF_KEY[type]
  if (prefKey && prefs[prefKey] === false) return false
  return true
}

const upsertNotificationsInTransaction = async (entries, session) => {
  if (!Array.isArray(entries) || entries.length === 0) return

  const recipientIds = [
    ...new Set(entries.map((entry) => entry?.recipient && String(entry.recipient)).filter(Boolean)),
  ]
  if (recipientIds.length === 0) return

  const recipientUsers = await User.find({ _id: { $in: recipientIds } })
    .select('notifications preferences.notifications')
    .session(session)
    .lean()

  const userMap = new Map(recipientUsers.map((u) => [String(u._id), u]))

  for (const entry of entries) {
    if (!entry?.recipient || !entry?.eventKey) continue
    const recipientUser = userMap.get(String(entry.recipient))
    if (!recipientUser || !isNotificationAllowedForUser(recipientUser, entry.type)) {
      continue
    }

    const safeTitle = String(entry.title || 'Match Notification').slice(0, 120)
    const safeMessage = String(entry.message || '').slice(0, 400)

    await Notification.updateOne(
      {
        recipient: entry.recipient,
        eventKey: entry.eventKey,
      },
      {
        $setOnInsert: {
          recipient: entry.recipient,
          actor: entry.actor || null,
          type: entry.type,
          title: safeTitle,
          message: safeMessage,
          match: entry.match || null,
          isRead: false,
          eventKey: entry.eventKey,
        },
      },
      { upsert: true, session }
    )
  }
}

const ensureMatchAccessRequest = (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      error: 'DatabaseUnavailable',
      message: 'Database connection is not active.',
    })
    return false
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: 'Invalid match ID format.',
    })
    return false
  }

  return true
}

/**
 * GET /api/matches/my
 * Retrieve all matches organized or joined by the authenticated user.
 */
const getMyMatches = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const now = new Date()
    const matches = await Match.find({
      $or: [{ organizerId: req.user._id }, { 'players.userId': req.user._id }],
    })
      .populate('organizerId', PUBLIC_USER_FIELDS)
      .populate('players.userId', PUBLIC_USER_FIELDS)
      .sort({ kickoffAt: 1 })
      .lean()

    const normalizedMatches = matches.map((match) => normalizeMatchResponse(match, now))

    return res.status(200).json({
      success: true,
      count: normalizedMatches.length,
      data: normalizedMatches,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * POST /api/matches/:id/join
 * Atomically register the authenticated user into an upcoming match and update matchesPlayed inside a transaction.
 */
const joinMatch = async (req, res, next) => {
  let session = null
  try {
    if (!ensureMatchAccessRequest(req, res)) return

    const { id } = req.params
    const now = new Date()
    const operationId = new mongoose.Types.ObjectId().toString()
    let txResult = null

    session = await mongoose.startSession()
    await session.withTransaction(async () => {
      txResult = null

      const existing = await Match.findById(id)
        .select('title status kickoffAt organizerId players.userId players.number registeredPlayers totalCapacity availableSlots')
        .session(session)
        .lean()

      if (!existing) {
        txResult = { ok: false, status: 404, error: 'NotFound', message: 'Match not found.' }
        return
      }

      if (String(existing.organizerId) === String(req.user._id)) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Match organizers cannot join their own match as a participant.',
        }
        return
      }

      const alreadyJoined =
        Array.isArray(existing.players) &&
        existing.players.some((player) => String(player.userId) === String(req.user._id))
      if (alreadyJoined) {
        txResult = {
          ok: false,
          status: 409,
          error: 'Conflict',
          message: 'You have already joined this match.',
        }
        return
      }

      if (existing.status !== 'upcoming') {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Only upcoming matches can be joined.',
        }
        return
      }

      if (!existing.kickoffAt || new Date(existing.kickoffAt) <= now) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Cannot join a match that has already started or passed.',
        }
        return
      }

      if (existing.availableSlots <= 0 || existing.registeredPlayers >= existing.totalCapacity) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'This match is already full.',
        }
        return
      }

      const resolvedPosition = resolvePlayerPosition(req.user.preferredPosition)
      const jerseyNumber = pickAvailableJerseyNumber(existing.players, resolvedPosition)

      const updatedMatch = await Match.findOneAndUpdate(
        {
          _id: id,
          status: 'upcoming',
          kickoffAt: { $gt: now },
          organizerId: { $ne: req.user._id },
          'players.userId': { $ne: req.user._id },
          availableSlots: { $gt: 0 },
          $expr: { $lt: ['$registeredPlayers', '$totalCapacity'] },
        },
        {
          $push: {
            players: {
              userId: req.user._id,
              name: req.user.name,
              position: resolvedPosition,
              number: jerseyNumber,
              joinedAt: now,
            },
          },
          $inc: {
            registeredPlayers: 1,
            availableSlots: -1,
          },
        },
        { new: true, runValidators: true, session }
      )

      if (!updatedMatch) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Unable to join this match.',
        }
        return
      }

      const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $inc: { matchesPlayed: 1 } },
        { new: true, session }
      )

      if (!updatedUser) {
        const missingUserError = new Error('Authenticated user account no longer exists.')
        missingUserError.statusCode = 401
        throw missingUserError
      }

      await upsertNotificationsInTransaction(
        [
          {
            recipient: existing.organizerId,
            actor: req.user._id,
            type: 'MATCH_JOINED',
            title: 'New Player Joined Your Match',
            message: `${req.user.name} joined "${existing.title}".`,
            match: id,
            eventKey: `MATCH_JOINED:${id}:${existing.organizerId}:${operationId}`,
          },
          {
            recipient: req.user._id,
            actor: req.user._id,
            type: 'JOIN_SUCCESS',
            title: 'Match Slot Reserved',
            message: `You joined "${existing.title}". See you on the pitch!`,
            match: id,
            eventKey: `JOIN_SUCCESS:${id}:${req.user._id}:${operationId}`,
          },
        ],
        session
      )

      txResult = { ok: true }
    })

    if (!txResult || !txResult.ok) {
      return sendParticipationFailure(
        res,
        txResult || { status: 500, error: 'ServerError', message: 'Unable to join this match.' }
      )
    }

    const populatedMatch = await loadPopulatedMatch(id, now)
    return res.status(200).json({
      success: true,
      message: 'Successfully joined the match.',
      data: populatedMatch,
    })
  } catch (err) {
    return next(err)
  } finally {
    if (session) {
      await session.endSession()
    }
  }
}

/**
 * POST /api/matches/:id/leave
 * Atomically unregister the authenticated user from an upcoming match and update matchesPlayed inside a transaction.
 */
const leaveMatch = async (req, res, next) => {
  let session = null
  try {
    if (!ensureMatchAccessRequest(req, res)) return

    const { id } = req.params
    const now = new Date()
    const operationId = new mongoose.Types.ObjectId().toString()
    let txResult = null

    session = await mongoose.startSession()
    await session.withTransaction(async () => {
      txResult = null

      const updatedMatch = await Match.findOneAndUpdate(
        {
          _id: id,
          status: 'upcoming',
          kickoffAt: { $gt: now },
          'players.userId': req.user._id,
          registeredPlayers: { $gt: 0 },
        },
        {
          $pull: {
            players: { userId: req.user._id },
          },
          $inc: {
            registeredPlayers: -1,
            availableSlots: 1,
          },
        },
        { new: true, session }
      )

      if (!updatedMatch) {
        const existing = await Match.findById(id)
          .select('status kickoffAt')
          .session(session)
          .lean()

        if (!existing) {
          txResult = { ok: false, status: 404, error: 'NotFound', message: 'Match not found.' }
          return
        }

        if (existing.status !== 'upcoming') {
          txResult = {
            ok: false,
            status: 400,
            error: 'ValidationError',
            message: 'Only upcoming matches can be left.',
          }
          return
        }

        if (!existing.kickoffAt || new Date(existing.kickoffAt) <= now) {
          txResult = {
            ok: false,
            status: 400,
            error: 'ValidationError',
            message: 'Cannot leave a match that has already started or passed.',
          }
          return
        }

        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'You are not registered for this match.',
        }
        return
      }

      await User.findOneAndUpdate(
        { _id: req.user._id, matchesPlayed: { $gt: 0 } },
        { $inc: { matchesPlayed: -1 } },
        { new: true, session }
      )

      if (String(updatedMatch.organizerId) !== String(req.user._id)) {
        await upsertNotificationsInTransaction(
          [
            {
              recipient: updatedMatch.organizerId,
              actor: req.user._id,
              type: 'MATCH_LEFT',
              title: 'Player Left Your Match',
              message: `${req.user.name} left "${updatedMatch.title}".`,
              match: id,
              eventKey: `MATCH_LEFT:${id}:${updatedMatch.organizerId}:${operationId}`,
            },
          ],
          session
        )
      }

      txResult = { ok: true }
    })

    if (!txResult || !txResult.ok) {
      return sendParticipationFailure(
        res,
        txResult || { status: 500, error: 'ServerError', message: 'Unable to leave this match.' }
      )
    }

    const populatedMatch = await loadPopulatedMatch(id, now)
    return res.status(200).json({
      success: true,
      message: 'Successfully left the match.',
      data: populatedMatch,
    })
  } catch (err) {
    return next(err)
  } finally {
    if (session) {
      await session.endSession()
    }
  }
}

/**
 * PUT/PATCH /api/matches/:id
 * Allow the match organizer to update match details and notify existing participants.
 */
const updateMatch = async (req, res, next) => {
  let session = null
  try {
    if (!ensureMatchAccessRequest(req, res)) return

    const { id } = req.params
    const now = new Date()
    const operationId = new mongoose.Types.ObjectId().toString()
    let txResult = null

    session = await mongoose.startSession()
    await session.withTransaction(async () => {
      txResult = null

      const existing = await Match.findById(id)
        .select(
          'title status kickoffAt organizerId players.userId registeredPlayers totalCapacity availableSlots'
        )
        .session(session)
        .lean()

      if (!existing) {
        txResult = { ok: false, status: 404, error: 'NotFound', message: 'Match not found.' }
        return
      }

      if (String(existing.organizerId) !== String(req.user._id)) {
        txResult = {
          ok: false,
          status: 403,
          error: 'Forbidden',
          message: 'Only the match organizer can update this match.',
        }
        return
      }

      if (existing.status !== 'upcoming' || !existing.kickoffAt || new Date(existing.kickoffAt) <= now) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Only upcoming matches can be updated.',
        }
        return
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

      const updates = {}
      const errors = []

      if (title !== undefined) {
        const t = typeof title === 'string' ? title.trim() : ''
        if (!t || t.length < 5 || t.length > 120) {
          errors.push('Title must be between 5 and 120 characters.')
        } else {
          updates.title = t
        }
      }

      if (venue !== undefined) {
        const v = typeof venue === 'string' ? venue.trim() : ''
        if (!v || v.length > 120) {
          errors.push('Venue must be between 1 and 120 characters.')
        } else {
          updates.venue = v
        }
      }

      if (address !== undefined) {
        const a = typeof address === 'string' ? address.trim() : ''
        if (!a || a.length > 250) {
          errors.push('Address must be between 1 and 250 characters.')
        } else {
          updates.address = a
        }
      }

      if (location !== undefined) {
        if (!VALID_LOCATIONS.includes(location)) {
          errors.push(`Location must be one of: ${VALID_LOCATIONS.join(', ')}.`)
        } else {
          updates.location = location
        }
      }

      if (kickoffAt !== undefined) {
        const parsedKickoff = new Date(kickoffAt)
        if (Number.isNaN(parsedKickoff.getTime()) || parsedKickoff.getTime() <= now.getTime()) {
          errors.push('Kickoff date and time must be a valid future date.')
        } else {
          updates.kickoffAt = parsedKickoff
        }
      }

      if (time !== undefined) {
        updates.time = typeof time === 'string' ? time.trim() : ''
      }

      if (duration !== undefined) {
        const d = typeof duration === 'string' ? duration.trim() : ''
        if (!d || d.length > 40) {
          errors.push('Duration must be a valid string up to 40 characters.')
        } else {
          updates.duration = d
        }
      }

      if (format !== undefined) {
        if (!VALID_FORMATS.includes(format)) {
          errors.push(`Format must be one of: ${VALID_FORMATS.join(', ')}.`)
        } else {
          updates.format = format
        }
      }

      if (skill !== undefined) {
        if (!VALID_SKILLS.includes(skill)) {
          errors.push(`Skill must be one of: ${VALID_SKILLS.join(', ')}.`)
        } else {
          updates.skill = skill
        }
      }

      if (totalCapacity !== undefined) {
        const cap = Number(totalCapacity)
        if (!Number.isInteger(cap) || cap < 4 || cap > 50) {
          errors.push('Total capacity must be a whole number between 4 and 50.')
        } else if (cap < existing.registeredPlayers) {
          errors.push(
            `Total capacity cannot be less than currently registered players (${existing.registeredPlayers}).`
          )
        } else {
          updates.totalCapacity = cap
          updates.availableSlots = cap - existing.registeredPlayers
        }
      }

      if (priceValue !== undefined && priceValue !== null && priceValue !== '') {
        const numPrice = Number(priceValue)
        if (!Number.isFinite(numPrice) || numPrice < 0) {
          errors.push('Match fee cannot be negative.')
        } else {
          updates.priceValue = numPrice
          updates.fee = numPrice === 0 ? 'Free' : `₹${numPrice} / player`
        }
      } else if (fee !== undefined) {
        const rawFee = String(fee).trim()
        if (rawFee.toLowerCase().includes('free')) {
          updates.priceValue = 0
          updates.fee = 'Free'
        } else {
          const digits = rawFee.replace(/[^0-9.]/g, '')
          const parsedFee = digits ? Number(digits) : NaN
          if (rawFee.startsWith('-') || !Number.isFinite(parsedFee) || parsedFee < 0) {
            errors.push('Please provide a valid non-negative match fee.')
          } else {
            updates.priceValue = parsedFee
            updates.fee = parsedFee === 0 ? 'Free' : `₹${parsedFee} / player`
          }
        }
      }

      if (description !== undefined) {
        const desc = typeof description === 'string' ? description.trim() : ''
        if (!desc || desc.length > 1000) {
          errors.push('Description must be between 1 and 1000 characters.')
        } else {
          updates.description = desc
        }
      }

      if (rules !== undefined) {
        updates.rules = typeof rules === 'string' ? rules.trim() : ''
      }

      if (instructions !== undefined) {
        updates.instructions = typeof instructions === 'string' ? instructions.trim() : ''
      }

      if (amenities !== undefined) {
        if (!Array.isArray(amenities) || amenities.length > 20) {
          errors.push('Amenities must be an array with at most 20 items.')
        } else {
          updates.amenities = amenities
            .filter((item) => typeof item === 'string' && item.trim() !== '')
            .map((item) => item.trim())
        }
      }

      if (errors.length > 0) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: errors.join(' '),
        }
        return
      }

      if (Object.keys(updates).length === 0) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Provide at least one valid match field to update.',
        }
        return
      }

      const updatedMatch = await Match.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true, session }
      )

      if (!updatedMatch) {
        txResult = { ok: false, status: 404, error: 'NotFound', message: 'Match not found.' }
        return
      }

      const participantIds = [
        ...new Set(
          (existing.players || [])
            .map((p) => String(p.userId))
            .filter((uid) => uid && uid !== String(req.user._id))
        ),
      ]

      const effectiveTitle = updates.title || existing.title
      await upsertNotificationsInTransaction(
        participantIds.map((recipientId) => ({
          recipient: recipientId,
          actor: req.user._id,
          type: 'MATCH_UPDATED',
          title: 'Match Details Updated',
          message: `"${effectiveTitle}" has been updated by ${req.user.name}.`,
          match: id,
          eventKey: `MATCH_UPDATED:${id}:${recipientId}:${operationId}`,
        })),
        session
      )

      txResult = { ok: true }
    })

    if (!txResult || !txResult.ok) {
      return sendParticipationFailure(
        res,
        txResult || { status: 500, error: 'ServerError', message: 'Unable to update this match.' }
      )
    }

    const populatedMatch = await loadPopulatedMatch(id, now)
    return res.status(200).json({
      success: true,
      message: 'Match updated successfully.',
      data: populatedMatch,
    })
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: err.message,
      })
    }
    return next(err)
  } finally {
    if (session) {
      await session.endSession()
    }
  }
}

/**
 * POST /api/matches/:id/cancel
 * Allow the match organizer to cancel a match and notify all existing participants.
 */
const cancelMatch = async (req, res, next) => {
  let session = null
  try {
    if (!ensureMatchAccessRequest(req, res)) return

    const { id } = req.params
    const now = new Date()
    const operationId = new mongoose.Types.ObjectId().toString()
    let txResult = null

    session = await mongoose.startSession()
    await session.withTransaction(async () => {
      txResult = null

      const existing = await Match.findById(id)
        .select('title status kickoffAt organizerId players.userId')
        .session(session)
        .lean()

      if (!existing) {
        txResult = { ok: false, status: 404, error: 'NotFound', message: 'Match not found.' }
        return
      }

      if (String(existing.organizerId) !== String(req.user._id)) {
        txResult = {
          ok: false,
          status: 403,
          error: 'Forbidden',
          message: 'Only the match organizer can cancel this match.',
        }
        return
      }

      if (existing.status === 'cancelled') {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'This match is already cancelled.',
        }
        return
      }

      if (existing.status !== 'upcoming' || !existing.kickoffAt || new Date(existing.kickoffAt) <= now) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Only upcoming matches can be cancelled.',
        }
        return
      }

      const updatedMatch = await Match.findOneAndUpdate(
        {
          _id: id,
          organizerId: req.user._id,
          status: 'upcoming',
        },
        {
          $set: { status: 'cancelled' },
        },
        { new: true, session }
      )

      if (!updatedMatch) {
        txResult = {
          ok: false,
          status: 400,
          error: 'ValidationError',
          message: 'Unable to cancel this match.',
        }
        return
      }

      const participantIds = [
        ...new Set(
          (existing.players || [])
            .map((p) => String(p.userId))
            .filter((uid) => uid && uid !== String(req.user._id))
        ),
      ]

      await upsertNotificationsInTransaction(
        participantIds.map((recipientId) => ({
          recipient: recipientId,
          actor: req.user._id,
          type: 'MATCH_CANCELLED',
          title: 'Match Cancelled',
          message: `"${existing.title}" has been cancelled by ${req.user.name}.`,
          match: id,
          eventKey: `MATCH_CANCELLED:${id}:${recipientId}:${operationId}`,
        })),
        session
      )

      txResult = { ok: true }
    })

    if (!txResult || !txResult.ok) {
      return sendParticipationFailure(
        res,
        txResult || { status: 500, error: 'ServerError', message: 'Unable to cancel this match.' }
      )
    }

    const populatedMatch = await loadPopulatedMatch(id, now)
    return res.status(200).json({
      success: true,
      message: 'Match cancelled successfully.',
      data: populatedMatch,
    })
  } catch (err) {
    return next(err)
  } finally {
    if (session) {
      await session.endSession()
    }
  }
}

module.exports = {
  getAllMatches,
  getMyMatches,
  getMatchById,
  createMatch,
  updateMatch,
  cancelMatch,
  joinMatch,
  leaveMatch,
}
