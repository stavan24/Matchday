const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const User = require('../models/User')

/**
 * Protect middleware: verifies Bearer JWT from Authorization header
 * and attaches the authenticated User document (without passwordHash) to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication token is missing.',
      })
    }

    const token = authHeader.slice(7).trim()
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication token is missing.',
      })
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret || jwtSecret.trim() === '') {
      return res.status(500).json({
        success: false,
        error: 'ConfigurationError',
        message: 'Authentication service is not properly configured.',
      })
    }

    let decoded
    try {
      decoded = jwt.verify(token, jwtSecret)
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'TokenExpired',
          message: 'Authentication token has expired. Please sign in again.',
        })
      }
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid authentication token.',
      })
    }

    if (!decoded || !decoded.userId || !mongoose.isValidObjectId(decoded.userId)) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid authentication token.',
      })
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'DatabaseUnavailable',
        message: 'Database connection is not active.',
      })
    }

    const user = await User.findById(decoded.userId)
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authenticated user account no longer exists.',
      })
    }

    req.user = user
    return next()
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  protect,
}
