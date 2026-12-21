const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const User = require('../models/User')
const {
  SESSION_COOKIE_NAME,
  parseCookies,
  parseAllowedOrigins,
} = require('../utils/cookies')

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

const extractRequestToken = (req) => {
  const authHeader = req.headers.authorization || ''
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim()
    if (bearer) {
      return { token: bearer, source: 'bearer' }
    }
  }

  const cookies = parseCookies(req.headers.cookie || '')
  const cookieToken = typeof cookies[SESSION_COOKIE_NAME] === 'string'
    ? cookies[SESSION_COOKIE_NAME].trim()
    : ''
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' }
  }

  return { token: '', source: null }
}

const isCookieCsrfValid = (req) => {
  if (SAFE_HTTP_METHODS.has(req.method)) return true

  const csrfHeader = req.headers['x-requested-with'] || req.headers['x-matchday-csrf']
  if (!csrfHeader || String(csrfHeader).trim() === '') {
    return false
  }

  const originHeader = req.headers.origin || req.headers.referer
  if (originHeader) {
    try {
      const parsedOrigin = new URL(originHeader).origin.replace(/\/+$/, '')
      const allowedOrigins = parseAllowedOrigins()
      if (!allowedOrigins.includes(parsedOrigin)) {
        return false
      }
    } catch {
      return false
    }
  }

  return true
}

/**
 * Protect middleware: verifies Bearer JWT or HttpOnly session cookie
 * (enforcing CSRF protections for cookie-authenticated mutations)
 * and attaches the authenticated User document to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const { token, source } = extractRequestToken(req)
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication token is missing.',
      })
    }

    if (source === 'cookie' && !isCookieCsrfValid(req)) {
      return res.status(403).json({
        success: false,
        error: 'CsrfForbidden',
        message: 'Cross-site request validation failed.',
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

    const tokenVersion = decoded.tokenVersion ?? 0
    const currentVersion = user.tokenVersion ?? 0
    if (tokenVersion !== currentVersion) {
      return res.status(401).json({
        success: false,
        error: 'TokenRevoked',
        message: 'Session has been signed out. Please sign in again.',
      })
    }

    req.user = user
    req.authSource = source
    req.authToken = token
    return next()
  } catch (err) {
    return next(err)
  }
}

/**
 * Optional auth middleware: attaches req.user if a valid Bearer or Cookie JWT is provided,
 * otherwise marks req.sessionExpired (when a stale token was sent) and proceeds anonymously.
 */
const attachOptionalUser = async (req, _res, next) => {
  try {
    const { token, source } = extractRequestToken(req)
    const jwtSecret = process.env.JWT_SECRET
    if (!token || !jwtSecret || jwtSecret.trim() === '' || mongoose.connection.readyState !== 1) {
      return next()
    }

    let decoded
    try {
      decoded = jwt.verify(token, jwtSecret)
    } catch {
      req.sessionExpired = true
      return next()
    }

    if (!decoded || !decoded.userId || !mongoose.isValidObjectId(decoded.userId)) {
      req.sessionExpired = true
      return next()
    }

    const user = await User.findById(decoded.userId)
    if (user && (decoded.tokenVersion ?? 0) === (user.tokenVersion ?? 0)) {
      req.user = user
      req.authSource = source
      req.authToken = token
    } else {
      req.sessionExpired = true
    }
    return next()
  } catch {
    return next()
  }
}

module.exports = {
  protect,
  attachOptionalUser,
  extractRequestToken,
  isCookieCsrfValid,
}
