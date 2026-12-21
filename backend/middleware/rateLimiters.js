const { rateLimit } = require('express-rate-limit')

const buildRateLimitHandler = (errorMessage) => (_req, res) => {
  return res.status(429).json({
    success: false,
    error: 'TooManyRequests',
    message: errorMessage,
  })
}

const createLimiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: buildRateLimitHandler(message),
  })

// Strict protection for registration & login brute-force attempts
const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  message: 'Too many authentication attempts from this IP. Please try again in 15 minutes.',
})

// Sensitive account security actions (password change, logout-all, delete account)
const sensitiveAccountLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: 'Too many security requests. Please wait a few minutes and try again.',
})

// Match creation, updates, join/leave, and cancellations
const matchWriteLimiter = createLimiter({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  message: 'Too many match update requests. Please slow down briefly.',
})

// Follow / unfollow social actions
const followLimiter = createLimiter({
  windowMs: 5 * 60 * 1000,
  limit: 40,
  message: 'Too many follow requests. Please wait a moment before trying again.',
})

// Real-time / REST message sending protection
const messageSendLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 60,
  message: 'You are sending messages too quickly. Please wait a moment and try again.',
})

// Safety block & report abuse protection
const reportLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: 'Too many safety requests submitted. Please try again shortly.',
})

module.exports = {
  authLimiter,
  sensitiveAccountLimiter,
  matchWriteLimiter,
  followLimiter,
  messageSendLimiter,
  reportLimiter,
}
