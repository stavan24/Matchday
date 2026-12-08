const express = require('express')
const router = express.Router()
const {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
  logoutAllDevices,
  deleteAccount,
} = require('../controllers/authController')
const { protect } = require('../middleware/authMiddleware')

// POST /api/auth/register - Register a new footballer account
router.post('/register', register)

// POST /api/auth/login - Sign in with email and password
router.post('/login', login)

// GET /api/auth/me - Retrieve current authenticated user
router.get('/me', protect, getMe)

// PUT/PATCH /api/auth/me - Update current authenticated user profile
router.put('/me', protect, updateMe)
router.patch('/me', protect, updateMe)

// DELETE /api/auth/me - Permanently delete current authenticated user account
router.delete('/me', protect, deleteAccount)

// PUT /api/auth/password - Change password for current authenticated user
router.put('/password', protect, changePassword)

// POST /api/auth/logout-all - Revoke all issued tokens for current authenticated user
router.post('/logout-all', protect, logoutAllDevices)

module.exports = router
