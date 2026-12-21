const express = require('express')
const router = express.Router()
const {
  register,
  login,
  getAuthProvidersConfig,
  googleAuth,
  linkGoogleAccount,
  unlinkGoogleAccount,
  getSession,
  logoutSession,
  getMe,
  updateMe,
  changePassword,
  logoutAllDevices,
  deleteAccount,
} = require('../controllers/authController')
const { protect, attachOptionalUser } = require('../middleware/authMiddleware')
const { authLimiter, sensitiveAccountLimiter } = require('../middleware/rateLimiters')

// GET /api/auth/providers - Public authentication provider configuration
router.get('/providers', getAuthProvidersConfig)

// POST /api/auth/register - Register a new footballer account
router.post('/register', authLimiter, register)

// POST /api/auth/login - Sign in with email and password
router.post('/login', authLimiter, login)

// GET /api/auth/session - Restore session quietly via HttpOnly cookie or Bearer JWT
router.get('/session', attachOptionalUser, getSession)

// POST /api/auth/logout - Clear persistent HttpOnly session cookie
router.post('/logout', logoutSession)

// POST /api/auth/google - Authenticate or register via verified Google ID token
router.post('/google', authLimiter, googleAuth)

// POST /api/auth/google/link - Link verified Google account to authenticated user
router.post('/google/link', protect, sensitiveAccountLimiter, linkGoogleAccount)

// DELETE /api/auth/google/link - Unlink Google account when password fallback exists
router.delete('/google/link', protect, sensitiveAccountLimiter, unlinkGoogleAccount)

// GET /api/auth/me - Retrieve current authenticated user
router.get('/me', protect, getMe)

// PUT/PATCH /api/auth/me - Update current authenticated user profile
router.put('/me', protect, updateMe)
router.patch('/me', protect, updateMe)

// DELETE /api/auth/me - Permanently delete current authenticated user account
router.delete('/me', protect, sensitiveAccountLimiter, deleteAccount)

// PUT /api/auth/password - Change password for current authenticated user
router.put('/password', protect, sensitiveAccountLimiter, changePassword)

// POST /api/auth/logout-all - Revoke all issued tokens for current authenticated user
router.post('/logout-all', protect, sensitiveAccountLimiter, logoutAllDevices)

module.exports = router
