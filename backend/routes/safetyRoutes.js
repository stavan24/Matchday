const express = require('express')
const router = express.Router()
const {
  listBlockedUsers,
  blockUser,
  unblockUser,
  reportUserOrMessage,
} = require('../controllers/safetyController')
const { protect } = require('../middleware/authMiddleware')
const { reportLimiter } = require('../middleware/rateLimiters')

router.use(protect)

router.get('/blocks', listBlockedUsers)
router.post('/blocks/:userId', reportLimiter, blockUser)
router.delete('/blocks/:userId', reportLimiter, unblockUser)
router.post('/reports', reportLimiter, reportUserOrMessage)

module.exports = router
