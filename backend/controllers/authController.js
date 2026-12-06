const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const User = require('../models/User')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TAG_REGEX = /^@?[a-z0-9._-]+$/
const VALID_CITIES = ['Thane', 'Mumbai', 'Navi Mumbai']
const VALID_POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const VALID_SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const BCRYPT_SALT_ROUNDS = 10

const sanitizeUser = (user) => ({
  id: String(user._id || user.id),
  name: user.name,
  tag: user.tag,
  email: user.email,
  avatar: user.avatar,
  city: user.city,
  preferredPosition: user.preferredPosition,
  skillLevel: user.skillLevel,
  phone: user.phone,
  bio: user.bio,
  matchesPlayed: user.matchesPlayed,
  matchesOrganized: user.matchesOrganized,
  notifications: user.notifications,
  weekendAlerts: user.weekendAlerts,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
})

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.trim() === '') {
    return null
  }
  return secret
}

const signAuthToken = (userId, jwtSecret) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d'
  return jwt.sign({ userId: String(userId) }, jwtSecret, { expiresIn })
}

/**
 * POST /api/auth/register
 * Registers a new user with bcrypt-hashed password and returns a JWT + safe user object.
 */
const register = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const jwtSecret = getJwtSecret()
    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        error: 'ConfigurationError',
        message: 'Authentication service is not properly configured.',
      })
    }

    const { name, email, password, tag, city, preferredPosition, skillLevel } = req.body || {}
    const errors = []

    const normalizedName = typeof name === 'string' ? name.trim() : ''
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    const normalizedTag = typeof tag === 'string' ? tag.trim().toLowerCase() : ''
    const rawPassword = typeof password === 'string' ? password : ''

    if (!normalizedName || normalizedName.length < 2 || normalizedName.length > 80) {
      errors.push('Name must be between 2 and 80 characters.')
    }
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      errors.push('Please provide a valid email address.')
    }
    if (
      !normalizedTag ||
      normalizedTag.length < 2 ||
      normalizedTag.length > 30 ||
      !TAG_REGEX.test(normalizedTag)
    ) {
      errors.push(
        'Tag must be 2–30 characters using letters, numbers, underscores, dots, hyphens, and optional @.'
      )
    }
    if (!rawPassword || rawPassword.length < 6 || rawPassword.length > 128) {
      errors.push('Password must be between 6 and 128 characters.')
    }
    if (city !== undefined && !VALID_CITIES.includes(city)) {
      errors.push(`City must be one of: ${VALID_CITIES.join(', ')}.`)
    }
    if (preferredPosition !== undefined && !VALID_POSITIONS.includes(preferredPosition)) {
      errors.push(`Preferred position must be one of: ${VALID_POSITIONS.join(', ')}.`)
    }
    if (skillLevel !== undefined && !VALID_SKILLS.includes(skillLevel)) {
      errors.push(`Skill level must be one of: ${VALID_SKILLS.join(', ')}.`)
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: errors.join(' '),
      })
    }

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { tag: normalizedTag }],
    })

    if (existing) {
      const conflictMessage =
        existing.email === normalizedEmail
          ? 'An account with this email already exists.'
          : 'This player tag is already taken.'
      return res.status(409).json({
        success: false,
        error: 'Conflict',
        message: conflictMessage,
      })
    }

    const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_SALT_ROUNDS)

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      tag: normalizedTag,
      passwordHash,
      ...(city !== undefined && { city }),
      ...(preferredPosition !== undefined && { preferredPosition }),
      ...(skillLevel !== undefined && { skillLevel }),
    })

    const token = signAuthToken(user._id, jwtSecret)

    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    })
  } catch (err) {
    if (err.code === 11000) {
      const duplicateField = Object.keys(err.keyPattern || {})[0] || 'account'
      const msg =
        duplicateField === 'email'
          ? 'An account with this email already exists.'
          : duplicateField === 'tag'
            ? 'This player tag is already taken.'
            : 'Duplicate account details.'
      return res.status(409).json({
        success: false,
        error: 'Conflict',
        message: msg,
      })
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: err.message,
      })
    }
    return next(err)
  }
}

/**
 * POST /api/auth/login
 * Authenticates an existing user with email + password and returns a JWT + safe user object.
 */
const login = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const jwtSecret = getJwtSecret()
    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        error: 'ConfigurationError',
        message: 'Authentication service is not properly configured.',
      })
    }

    const { email, password } = req.body || {}
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    const rawPassword = typeof password === 'string' ? password : ''

    if (!normalizedEmail || !rawPassword) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Email and password are required.',
      })
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash')

    // Reject users missing passwordHash (including seeded users without passwords)
    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid email or password.',
      })
    }

    const isPasswordValid = await bcrypt.compare(rawPassword, user.passwordHash)
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid email or password.',
      })
    }

    const token = signAuthToken(user._id, jwtSecret)

    return res.status(200).json({
      success: true,
      token,
      user: sanitizeUser(user),
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's safe public profile.
 */
const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  })
}

/**
 * PUT/PATCH /api/auth/me
 * Updates the currently authenticated user's allowed profile fields in MongoDB.
 */
const updateMe = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const {
      name,
      tag,
      city,
      preferredPosition,
      skillLevel,
      phone,
      bio,
      notifications,
      weekendAlerts,
    } = req.body || {}

    const updates = {}
    const errors = []

    if (name !== undefined) {
      const normalizedName = typeof name === 'string' ? name.trim() : ''
      if (!normalizedName || normalizedName.length < 2 || normalizedName.length > 80) {
        errors.push('Name must be between 2 and 80 characters.')
      } else {
        updates.name = normalizedName
      }
    }

    if (tag !== undefined) {
      const normalizedTag = typeof tag === 'string' ? tag.trim().toLowerCase() : ''
      if (
        !normalizedTag ||
        normalizedTag.length < 2 ||
        normalizedTag.length > 30 ||
        !TAG_REGEX.test(normalizedTag)
      ) {
        errors.push(
          'Tag must be 2–30 characters using letters, numbers, underscores, dots, hyphens, and optional @.'
        )
      } else {
        updates.tag = normalizedTag
      }
    }

    if (city !== undefined) {
      if (!VALID_CITIES.includes(city)) {
        errors.push(`City must be one of: ${VALID_CITIES.join(', ')}.`)
      } else {
        updates.city = city
      }
    }

    if (preferredPosition !== undefined) {
      if (!VALID_POSITIONS.includes(preferredPosition)) {
        errors.push(`Preferred position must be one of: ${VALID_POSITIONS.join(', ')}.`)
      } else {
        updates.preferredPosition = preferredPosition
      }
    }

    if (skillLevel !== undefined) {
      if (!VALID_SKILLS.includes(skillLevel)) {
        errors.push(`Skill level must be one of: ${VALID_SKILLS.join(', ')}.`)
      } else {
        updates.skillLevel = skillLevel
      }
    }

    if (phone !== undefined) {
      const normalizedPhone = typeof phone === 'string' ? phone.trim() : ''
      if (normalizedPhone.length > 20) {
        errors.push('Phone number cannot exceed 20 characters.')
      } else {
        updates.phone = normalizedPhone
      }
    }

    if (bio !== undefined) {
      const normalizedBio = typeof bio === 'string' ? bio.trim() : ''
      if (normalizedBio.length > 500) {
        errors.push('Bio cannot exceed 500 characters.')
      } else {
        updates.bio = normalizedBio
      }
    }

    if (notifications !== undefined) {
      updates.notifications = Boolean(notifications)
    }

    if (weekendAlerts !== undefined) {
      updates.weekendAlerts = Boolean(weekendAlerts)
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: errors.join(' '),
      })
    }

    if (updates.tag && updates.tag !== req.user.tag) {
      const tagOwner = await User.findOne({
        tag: updates.tag,
        _id: { $ne: req.user._id },
      })
      if (tagOwner) {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: 'This player tag is already taken.',
        })
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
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
      user: sanitizeUser(updatedUser),
    })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'Conflict',
        message: 'This player tag is already taken.',
      })
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: err.message,
      })
    }
    return next(err)
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  sanitizeUser,
}
