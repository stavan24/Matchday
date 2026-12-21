const mongoose = require('mongoose')
const User = require('../models/User')
const Match = require('../models/Match')
const Follow = require('../models/Follow')
const { sanitizeUser } = require('./authController')
const { batchLoadFollowMetadata, getFollowCounts } = require('./followController')
const { PUBLIC_PROFILE_FIELDS, sanitizePublicUser } = require('../utils/publicUser')
const {
  VALID_CITIES,
  VALID_POSITIONS,
  VALID_SKILLS,
  VALID_FORMATS,
  VALID_THEMES,
  VALID_ACCENT_COLORS,
  VALID_VISIBILITIES,
  VALID_TIME_FORMATS,
  VALID_DATE_FORMATS,
  VALID_TIMEZONES,
  VALID_AVAILABILITY_STATUSES,
  VALID_WEEKDAYS,
  buildSafePreferences,
  buildSafeAvailability,
} = require('../utils/userPreferences')

const PLAYER_SORT_MAP = {
  matchesPlayed: { matchesPlayed: -1, createdAt: -1, _id: -1 },
  matchesOrganized: { matchesOrganized: -1, matchesPlayed: -1, _id: -1 },
  recent: { createdAt: -1, _id: -1 },
}

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const formatPublicActivityMatch = (m) => ({
  id: String(m._id || m.id),
  title: m.title,
  venue: m.venue,
  location: m.location,
  kickoffAt: m.kickoffAt,
  time: m.time || '',
  format: m.format,
  skill: m.skill,
  availableSlots: m.availableSlots ?? 0,
  totalCapacity: m.totalCapacity ?? 10,
  status:
    m.status === 'upcoming' && m.kickoffAt && new Date(m.kickoffAt) <= new Date()
      ? 'past'
      : m.status,
})

const hydratePublicPlayers = async (docs, viewerId) => {
  const playerIds = docs.map((u) => String(u._id))
  const { followersMap, followingMap, viewerFollowsSet } = await batchLoadFollowMetadata(
    playerIds,
    viewerId
  )
  return docs.map((u) => {
    const uid = String(u._id)
    return sanitizePublicUser(u, {
      isOwner: Boolean(viewerId && String(viewerId) === uid),
      followersCount: followersMap.get(uid) || 0,
      followingCount: followingMap.get(uid) || 0,
      isFollowing: Boolean(viewerId && String(viewerId) !== uid && viewerFollowsSet.has(uid)),
    })
  })
}

/**
 * GET /api/users
 * Discover eligible MatchDay players with validated filters, privacy protection, and pagination.
 */
const discoverPlayers = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const {
      q,
      city,
      position,
      preferredPosition,
      skill,
      skillLevel,
      format,
      preferredFormat,
      availability,
      sort = 'matchesPlayed',
      page,
      limit,
    } = req.query
    const errors = []

    const resolvedPosition = preferredPosition || position
    const resolvedSkill = skillLevel || skill
    const resolvedFormat = preferredFormat || format

    // Never show current user or users marked private in player discovery
    const andConditions = [
      { _id: { $ne: req.user._id } },
      { 'preferences.privacy.profileVisibility': { $ne: 'private' } },
    ]

    if (city && city !== 'All') {
      if (typeof city !== 'string' || !VALID_CITIES.includes(city)) {
        errors.push(`Invalid city "${String(city)}". Allowed: ${VALID_CITIES.join(', ')}.`)
      } else {
        andConditions.push({
          city,
          'preferences.privacy.showLocationAndBio': { $ne: false },
        })
      }
    }

    if (resolvedPosition && resolvedPosition !== 'All') {
      if (typeof resolvedPosition !== 'string' || !VALID_POSITIONS.includes(resolvedPosition)) {
        errors.push(
          `Invalid position "${String(resolvedPosition)}". Allowed: ${VALID_POSITIONS.join(', ')}.`
        )
      } else {
        andConditions.push({ preferredPosition: resolvedPosition })
      }
    }

    if (resolvedSkill && resolvedSkill !== 'All') {
      if (typeof resolvedSkill !== 'string' || !VALID_SKILLS.includes(resolvedSkill)) {
        errors.push(
          `Invalid skill level "${String(resolvedSkill)}". Allowed: ${VALID_SKILLS.join(', ')}.`
        )
      } else {
        andConditions.push({ skillLevel: resolvedSkill })
      }
    }

    if (resolvedFormat && resolvedFormat !== 'All') {
      if (typeof resolvedFormat !== 'string' || !VALID_FORMATS.includes(resolvedFormat)) {
        errors.push(
          `Invalid format "${String(resolvedFormat)}". Allowed: ${VALID_FORMATS.join(', ')}.`
        )
      } else if (resolvedFormat === '5v5') {
        andConditions.push({
          $or: [
            { 'preferences.matchPreferences.preferredFormat': '5v5' },
            { 'preferences.matchPreferences.preferredFormat': { $exists: false } },
          ],
        })
      } else {
        andConditions.push({ 'preferences.matchPreferences.preferredFormat': resolvedFormat })
      }
    }

    if (availability && availability !== 'All') {
      if (
        typeof availability !== 'string' ||
        !VALID_AVAILABILITY_STATUSES.includes(availability)
      ) {
        errors.push(
          `Invalid availability "${String(availability)}". Allowed: ${VALID_AVAILABILITY_STATUSES.join(', ')}.`
        )
      } else if (availability === 'available') {
        andConditions.push({
          $or: [
            { 'availability.status': 'available' },
            { 'availability.status': { $exists: false } },
          ],
        })
      } else {
        andConditions.push({ 'availability.status': 'unavailable' })
      }
    }

    const resolvedSort = typeof sort === 'string' && sort.trim() ? sort.trim() : 'matchesPlayed'
    if (!Object.prototype.hasOwnProperty.call(PLAYER_SORT_MAP, resolvedSort)) {
      errors.push(
        `Invalid sort option "${String(sort)}". Allowed: ${Object.keys(PLAYER_SORT_MAP).join(', ')}.`
      )
    }

    if (q !== undefined && q !== '') {
      if (typeof q !== 'string' || q.trim().length > 60) {
        errors.push('Search query must be a string up to 60 characters.')
      } else {
        const searchTerm = q.trim()
        if (searchTerm) {
          const pattern = new RegExp(escapeRegex(searchTerm), 'i')
          andConditions.push({
            $or: [{ name: pattern }, { tag: pattern }],
          })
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

    const parsedPage = Number.parseInt(page, 10)
    const parsedLimit = Number.parseInt(limit, 10)
    const safePage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
    const safeLimit =
      Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 30) : 12
    const skip = (safePage - 1) * safeLimit

    const query = { $and: andConditions }

    const [docs, total] = await Promise.all([
      User.find(query)
        .select(PUBLIC_PROFILE_FIELDS)
        .sort(PLAYER_SORT_MAP[resolvedSort])
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      User.countDocuments(query),
    ])

    const players = await hydratePublicPlayers(docs, req.user._id)

    const totalPages = Math.max(1, Math.ceil(total / safeLimit))

    return res.status(200).json({
      success: true,
      sort: resolvedSort,
      data: players,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages,
        hasMore: skip + docs.length < total,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users/me/preferences
 * Retrieve structured preferences for the authenticated user.
 */
const getMyPreferences = (req, res) => {
  return res.status(200).json({
    success: true,
    preferences: buildSafePreferences(req.user),
  })
}

/**
 * PUT/PATCH /api/users/me/preferences
 * Validate and update preferences belonging strictly to the authenticated user.
 */
const updateMyPreferences = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const body = req.body || {}
    const currentPrefs = buildSafePreferences(req.user)
    const nextPrefs = {
      notifications: { ...currentPrefs.notifications },
      appearance: { ...currentPrefs.appearance },
      privacy: { ...currentPrefs.privacy },
      matchPreferences: { ...currentPrefs.matchPreferences },
      general: { ...currentPrefs.general },
      accessibility: { ...currentPrefs.accessibility },
    }
    const topLevelSync = {}
    const errors = []

    if (body.notifications !== undefined) {
      if (!body.notifications || typeof body.notifications !== 'object') {
        errors.push('notifications preferences must be an object.')
      } else {
        const boolKeys = [
          'enabled',
          'matchJoined',
          'matchLeft',
          'matchUpdated',
          'matchCancelled',
          'joinSuccess',
          'newFollower',
          'messageRequests',
          'messageAccepted',
          'newMessages',
          'badge',
          'sound',
        ]
        for (const key of boolKeys) {
          if (body.notifications[key] !== undefined) {
            if (typeof body.notifications[key] !== 'boolean') {
              errors.push(`notifications.${key} must be a boolean.`)
            } else {
              nextPrefs.notifications[key] = body.notifications[key]
            }
          }
        }
        topLevelSync.notifications = nextPrefs.notifications.enabled
      }
    }

    if (body.appearance !== undefined) {
      if (!body.appearance || typeof body.appearance !== 'object') {
        errors.push('appearance preferences must be an object.')
      } else {
        if (body.appearance.theme !== undefined) {
          if (!VALID_THEMES.includes(body.appearance.theme)) {
            errors.push(`appearance.theme must be one of: ${VALID_THEMES.join(', ')}.`)
          } else {
            nextPrefs.appearance.theme = body.appearance.theme
          }
        }
        if (body.appearance.accentColor !== undefined) {
          if (!VALID_ACCENT_COLORS.includes(body.appearance.accentColor)) {
            errors.push(
              `appearance.accentColor must be one of: ${VALID_ACCENT_COLORS.join(', ')}.`
            )
          } else {
            nextPrefs.appearance.accentColor = body.appearance.accentColor
          }
        }
        if (body.appearance.reducedMotion !== undefined) {
          if (typeof body.appearance.reducedMotion !== 'boolean') {
            errors.push('appearance.reducedMotion must be a boolean.')
          } else {
            nextPrefs.appearance.reducedMotion = body.appearance.reducedMotion
            nextPrefs.accessibility.reducedMotion = body.appearance.reducedMotion
          }
        }
      }
    }

    if (body.accessibility !== undefined) {
      if (!body.accessibility || typeof body.accessibility !== 'object') {
        errors.push('accessibility preferences must be an object.')
      } else {
        if (body.accessibility.reducedMotion !== undefined) {
          if (typeof body.accessibility.reducedMotion !== 'boolean') {
            errors.push('accessibility.reducedMotion must be a boolean.')
          } else {
            nextPrefs.accessibility.reducedMotion = body.accessibility.reducedMotion
            nextPrefs.appearance.reducedMotion = body.accessibility.reducedMotion
          }
        }
        if (body.accessibility.strongFocusRings !== undefined) {
          if (typeof body.accessibility.strongFocusRings !== 'boolean') {
            errors.push('accessibility.strongFocusRings must be a boolean.')
          } else {
            nextPrefs.accessibility.strongFocusRings = body.accessibility.strongFocusRings
          }
        }
      }
    }

    if (body.privacy !== undefined) {
      if (!body.privacy || typeof body.privacy !== 'object') {
        errors.push('privacy preferences must be an object.')
      } else {
        if (body.privacy.profileVisibility !== undefined) {
          if (!VALID_VISIBILITIES.includes(body.privacy.profileVisibility)) {
            errors.push(
              `privacy.profileVisibility must be one of: ${VALID_VISIBILITIES.join(', ')}.`
            )
          } else {
            nextPrefs.privacy.profileVisibility = body.privacy.profileVisibility
          }
        }
        if (body.privacy.showLocationAndBio !== undefined) {
          if (typeof body.privacy.showLocationAndBio !== 'boolean') {
            errors.push('privacy.showLocationAndBio must be a boolean.')
          } else {
            nextPrefs.privacy.showLocationAndBio = body.privacy.showLocationAndBio
          }
        }
        if (body.privacy.showMatchStats !== undefined) {
          if (typeof body.privacy.showMatchStats !== 'boolean') {
            errors.push('privacy.showMatchStats must be a boolean.')
          } else {
            nextPrefs.privacy.showMatchStats = body.privacy.showMatchStats
          }
        }
      }
    }

    if (body.matchPreferences !== undefined) {
      if (!body.matchPreferences || typeof body.matchPreferences !== 'object') {
        errors.push('matchPreferences must be an object.')
      } else {
        const mp = body.matchPreferences
        if (mp.preferredPosition !== undefined) {
          if (!VALID_POSITIONS.includes(mp.preferredPosition)) {
            errors.push(
              `matchPreferences.preferredPosition must be one of: ${VALID_POSITIONS.join(', ')}.`
            )
          } else {
            nextPrefs.matchPreferences.preferredPosition = mp.preferredPosition
            topLevelSync.preferredPosition = mp.preferredPosition
          }
        }
        if (mp.skillLevel !== undefined) {
          if (!VALID_SKILLS.includes(mp.skillLevel)) {
            errors.push(`matchPreferences.skillLevel must be one of: ${VALID_SKILLS.join(', ')}.`)
          } else {
            nextPrefs.matchPreferences.skillLevel = mp.skillLevel
            topLevelSync.skillLevel = mp.skillLevel
          }
        }
        if (mp.preferredFormat !== undefined) {
          if (!VALID_FORMATS.includes(mp.preferredFormat)) {
            errors.push(
              `matchPreferences.preferredFormat must be one of: ${VALID_FORMATS.join(', ')}.`
            )
          } else {
            nextPrefs.matchPreferences.preferredFormat = mp.preferredFormat
          }
        }
        if (mp.city !== undefined) {
          if (!VALID_CITIES.includes(mp.city)) {
            errors.push(`matchPreferences.city must be one of: ${VALID_CITIES.join(', ')}.`)
          } else {
            nextPrefs.matchPreferences.city = mp.city
            topLevelSync.city = mp.city
          }
        }
        if (mp.applyDefaultFilters !== undefined) {
          if (typeof mp.applyDefaultFilters !== 'boolean') {
            errors.push('matchPreferences.applyDefaultFilters must be a boolean.')
          } else {
            nextPrefs.matchPreferences.applyDefaultFilters = mp.applyDefaultFilters
          }
        }
      }
    }

    if (body.general !== undefined) {
      if (!body.general || typeof body.general !== 'object') {
        errors.push('general preferences must be an object.')
      } else {
        if (body.general.language !== undefined && body.general.language !== 'en') {
          errors.push('Only English ("en") is currently supported.')
        }
        if (body.general.timezone !== undefined) {
          if (!VALID_TIMEZONES.includes(body.general.timezone)) {
            errors.push(`general.timezone must be one of: ${VALID_TIMEZONES.join(', ')}.`)
          } else {
            nextPrefs.general.timezone = body.general.timezone
          }
        }
        if (body.general.timeFormat !== undefined) {
          if (!VALID_TIME_FORMATS.includes(body.general.timeFormat)) {
            errors.push(`general.timeFormat must be one of: ${VALID_TIME_FORMATS.join(', ')}.`)
          } else {
            nextPrefs.general.timeFormat = body.general.timeFormat
          }
        }
        if (body.general.dateFormat !== undefined) {
          if (!VALID_DATE_FORMATS.includes(body.general.dateFormat)) {
            errors.push(`general.dateFormat must be one of: ${VALID_DATE_FORMATS.join(', ')}.`)
          } else {
            nextPrefs.general.dateFormat = body.general.dateFormat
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

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          preferences: nextPrefs,
          ...topLevelSync,
        },
      },
      { new: true, runValidators: true }
    )

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'User account not found.',
      })
    }

    return res.status(200).json({
      success: true,
      preferences: buildSafePreferences(updatedUser),
      user: sanitizeUser(updatedUser),
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users/:id
 * Retrieve a sanitized public player profile + follow counts respecting privacy settings.
 */
const getPublicUserProfile = async (req, res, next) => {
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
        message: 'Invalid player ID format.',
      })
    }

    const user = await User.findById(id).select(PUBLIC_PROFILE_FIELDS).lean()

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Player profile not found.',
      })
    }

    const visibility = user?.preferences?.privacy?.profileVisibility || 'public'
    const viewerId = req.user?._id ? String(req.user._id) : null
    const isOwner = Boolean(viewerId && viewerId === String(user._id))

    if (visibility === 'private' && !isOwner) {
      return res.status(403).json({
        success: false,
        error: 'ProfilePrivate',
        message: 'This player has set their profile to private.',
      })
    }

    if (visibility === 'players' && !viewerId) {
      return res.status(403).json({
        success: false,
        error: 'ProfileRestricted',
        message: 'Sign in to view this MatchDay player profile.',
      })
    }

    const [counts, viewerFollows] = await Promise.all([
      getFollowCounts(id),
      viewerId && !isOwner
        ? Follow.exists({ follower: viewerId, following: id })
        : Promise.resolve(null),
    ])

    return res.status(200).json({
      success: true,
      data: sanitizePublicUser(user, {
        isOwner,
        followersCount: counts.followersCount,
        followingCount: counts.followingCount,
        isFollowing: viewerId && !isOwner ? Boolean(viewerFollows) : false,
      }),
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users/community
 * Return factual community sections derived directly from MongoDB records:
 * featured players (by activity), looking for matches, recently joined, and followed players.
 */
const getCommunityOverview = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const basePublicFilter = {
      _id: { $ne: req.user._id },
      'preferences.privacy.profileVisibility': { $ne: 'private' },
    }
    const availableFilter = {
      ...basePublicFilter,
      $or: [
        { 'availability.status': 'available' },
        { 'availability.status': { $exists: false } },
      ],
    }

    const [
      featuredDocs,
      availableDocs,
      recentDocs,
      followingDocs,
      totalDiscoverablePlayers,
      lookingForMatchesCount,
      followingCount,
    ] = await Promise.all([
      User.find(basePublicFilter)
        .select(PUBLIC_PROFILE_FIELDS)
        .sort({ matchesPlayed: -1, matchesOrganized: -1, createdAt: -1 })
        .limit(6)
        .lean(),
      User.find(availableFilter)
        .select(PUBLIC_PROFILE_FIELDS)
        .sort({ 'availability.updatedAt': -1, matchesPlayed: -1, _id: -1 })
        .limit(6)
        .lean(),
      User.find(basePublicFilter)
        .select(PUBLIC_PROFILE_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .limit(6)
        .lean(),
      Follow.find({ follower: req.user._id })
        .populate({
          path: 'following',
          select: PUBLIC_PROFILE_FIELDS,
        })
        .sort({ createdAt: -1, _id: -1 })
        .limit(12)
        .lean(),
      User.countDocuments(basePublicFilter),
      User.countDocuments(availableFilter),
      Follow.countDocuments({ follower: req.user._id }),
    ])

    const validFollowedUsers = followingDocs
      .map((f) => f.following)
      .filter(
        (u) =>
          u &&
          u._id &&
          u?.preferences?.privacy?.profileVisibility !== 'private'
      )

    // Batch-load follow metadata once across unique user IDs
    const allDocsMap = new Map()
    for (const u of [...featuredDocs, ...availableDocs, ...recentDocs, ...validFollowedUsers]) {
      allDocsMap.set(String(u._id), u)
    }
    const uniqueDocs = Array.from(allDocsMap.values())
    const hydratedAll = await hydratePublicPlayers(uniqueDocs, req.user._id)
    const hydratedById = new Map(hydratedAll.map((u) => [u.id, u]))

    const mapGroup = (list) => list.map((u) => hydratedById.get(String(u._id))).filter(Boolean)

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalDiscoverablePlayers,
          lookingForMatchesCount,
          followingCount,
        },
        featuredPlayers: mapGroup(featuredDocs),
        availablePlayers: mapGroup(availableDocs),
        recentPlayers: mapGroup(recentDocs),
        followingPlayers: mapGroup(validFollowedUsers),
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * PUT/PATCH /api/users/me/availability
 * Update only the authenticated user's own match availability status and scheduling preferences.
 */
const updateMyAvailability = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const body = req.body || {}
    const currentAvailability = buildSafeAvailability(req.user)
    const errors = []
    const nextAvailability = {
      ...currentAvailability,
      updatedAt: new Date(),
    }
    const syncFields = {}

    if (body.status !== undefined) {
      if (!VALID_AVAILABILITY_STATUSES.includes(body.status)) {
        errors.push(
          `status must be one of: ${VALID_AVAILABILITY_STATUSES.join(', ')}.`
        )
      } else {
        nextAvailability.status = body.status
      }
    }

    if (body.preferredDays !== undefined) {
      if (!Array.isArray(body.preferredDays)) {
        errors.push('preferredDays must be an array of weekday abbreviations.')
      } else {
        const cleanedDays = [...new Set(body.preferredDays.map((d) => String(d).trim()))]
        const invalidDays = cleanedDays.filter((d) => !VALID_WEEKDAYS.includes(d))
        if (invalidDays.length > 0) {
          errors.push(
            `Invalid day(s): ${invalidDays.join(', ')}. Allowed: ${VALID_WEEKDAYS.join(', ')}.`
          )
        } else {
          nextAvailability.preferredDays = cleanedDays
        }
      }
    }

    if (body.preferredPosition !== undefined) {
      if (!VALID_POSITIONS.includes(body.preferredPosition)) {
        errors.push(
          `preferredPosition must be one of: ${VALID_POSITIONS.join(', ')}.`
        )
      } else {
        nextAvailability.preferredPosition = body.preferredPosition
        syncFields.preferredPosition = body.preferredPosition
        syncFields['preferences.matchPreferences.preferredPosition'] = body.preferredPosition
      }
    }

    if (body.preferredCity !== undefined) {
      if (!VALID_CITIES.includes(body.preferredCity)) {
        errors.push(
          `preferredCity must be one of: ${VALID_CITIES.join(', ')}.`
        )
      } else {
        nextAvailability.preferredCity = body.preferredCity
        syncFields.city = body.preferredCity
        syncFields['preferences.matchPreferences.city'] = body.preferredCity
      }
    }

    if (body.preferredFormat !== undefined) {
      if (!VALID_FORMATS.includes(body.preferredFormat)) {
        errors.push(
          `preferredFormat must be one of: ${VALID_FORMATS.join(', ')}.`
        )
      } else {
        nextAvailability.preferredFormat = body.preferredFormat
        syncFields['preferences.matchPreferences.preferredFormat'] = body.preferredFormat
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: errors.join(' '),
      })
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          availability: nextAvailability,
          ...syncFields,
        },
      },
      { new: true, runValidators: true }
    )

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'User account not found.',
      })
    }

    return res.status(200).json({
      success: true,
      availability: buildSafeAvailability(updatedUser),
      user: sanitizeUser(updatedUser),
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users/:id/matches
 * Retrieve a player's hosted and upcoming joined matches while respecting profile and stats privacy.
 */
const getPublicUserMatches = async (req, res, next) => {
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
        message: 'Invalid player ID format.',
      })
    }

    const user = await User.findById(id).select(PUBLIC_PROFILE_FIELDS).lean()
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Player profile not found.',
      })
    }

    const privacy = buildSafePreferences(user).privacy
    const viewerId = req.user?._id ? String(req.user._id) : null
    const isOwner = Boolean(viewerId && viewerId === String(user._id))

    if (privacy.profileVisibility === 'private' && !isOwner) {
      return res.status(403).json({
        success: false,
        error: 'ProfilePrivate',
        message: 'This player has set their profile to private.',
      })
    }

    if (privacy.profileVisibility === 'players' && !viewerId) {
      return res.status(403).json({
        success: false,
        error: 'ProfileRestricted',
        message: 'Sign in to view this MatchDay player profile.',
      })
    }

    if (!isOwner && !privacy.showMatchStats) {
      return res.status(200).json({
        success: true,
        statsHidden: true,
        data: {
          hostedMatches: [],
          upcomingMatches: [],
        },
      })
    }

    const now = new Date()
    const fields = 'title venue location kickoffAt time format skill availableSlots totalCapacity status'

    const [hostedDocs, upcomingDocs] = await Promise.all([
      Match.find({ organizerId: id, status: { $ne: 'cancelled' } })
        .select(fields)
        .sort({ kickoffAt: -1 })
        .limit(8)
        .lean(),
      Match.find({
        'players.userId': id,
        status: 'upcoming',
        kickoffAt: { $gt: now },
      })
        .select(fields)
        .sort({ kickoffAt: 1 })
        .limit(8)
        .lean(),
    ])

    return res.status(200).json({
      success: true,
      statsHidden: false,
      data: {
        hostedMatches: hostedDocs.map(formatPublicActivityMatch),
        upcomingMatches: upcomingDocs.map(formatPublicActivityMatch),
      },
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  discoverPlayers,
  getCommunityOverview,
  getMyPreferences,
  updateMyPreferences,
  updateMyAvailability,
  getPublicUserProfile,
  getPublicUserMatches,
  sanitizePublicUser,
  PUBLIC_PROFILE_FIELDS,
}
