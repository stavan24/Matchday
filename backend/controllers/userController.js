const mongoose = require('mongoose')
const User = require('../models/User')
const { sanitizeUser } = require('./authController')
const {
  VALID_CITIES,
  VALID_POSITIONS,
  VALID_SKILLS,
  VALID_FORMATS,
  VALID_THEMES,
  VALID_VISIBILITIES,
  VALID_TIME_FORMATS,
  buildSafePreferences,
} = require('../utils/userPreferences')

// Explicit public projection whitelist so private fields (email, phone, passwordHash, notifications, weekendAlerts, tokenVersion) are never exposed
const PUBLIC_PROFILE_FIELDS =
  'name tag avatar city preferredPosition skillLevel bio matchesPlayed matchesOrganized createdAt preferences.privacy.profileVisibility'

const sanitizePublicUser = (user) => ({
  id: String(user._id || user.id),
  name: user.name,
  tag: user.tag,
  avatar: user.avatar || '/avatar.svg',
  city: user.city,
  preferredPosition: user.preferredPosition,
  skillLevel: user.skillLevel,
  bio: user.bio || '',
  matchesPlayed: user.matchesPlayed ?? 0,
  matchesOrganized: user.matchesOrganized ?? 0,
  createdAt: user.createdAt || null,
})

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
      } else if (body.appearance.theme !== undefined) {
        if (!VALID_THEMES.includes(body.appearance.theme)) {
          errors.push(`appearance.theme must be one of: ${VALID_THEMES.join(', ')}.`)
        } else {
          nextPrefs.appearance.theme = body.appearance.theme
        }
      }
    }

    if (body.privacy !== undefined) {
      if (!body.privacy || typeof body.privacy !== 'object') {
        errors.push('privacy preferences must be an object.')
      } else if (body.privacy.profileVisibility !== undefined) {
        if (!VALID_VISIBILITIES.includes(body.privacy.profileVisibility)) {
          errors.push(
            `privacy.profileVisibility must be one of: ${VALID_VISIBILITIES.join(', ')}.`
          )
        } else {
          nextPrefs.privacy.profileVisibility = body.privacy.profileVisibility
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
      }
    }

    if (body.general !== undefined) {
      if (!body.general || typeof body.general !== 'object') {
        errors.push('general preferences must be an object.')
      } else {
        if (body.general.language !== undefined && body.general.language !== 'en') {
          errors.push('Only English ("en") is currently supported.')
        }
        if (body.general.timeFormat !== undefined) {
          if (!VALID_TIME_FORMATS.includes(body.general.timeFormat)) {
            errors.push(`general.timeFormat must be one of: ${VALID_TIME_FORMATS.join(', ')}.`)
          } else {
            nextPrefs.general.timeFormat = body.general.timeFormat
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
 * Retrieve a sanitized public player profile by MongoDB ObjectId respecting privacy settings.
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

    return res.status(200).json({
      success: true,
      data: sanitizePublicUser(user),
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  getMyPreferences,
  updateMyPreferences,
  getPublicUserProfile,
  sanitizePublicUser,
  PUBLIC_PROFILE_FIELDS,
}
