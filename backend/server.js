
require('dotenv').config()

const http = require('http')
const express = require('express')
const cors = require('cors')
const { connectDB } = require('./config/db')
const healthRoutes = require('./routes/healthRoutes')
const matchRoutes = require('./routes/matchRoutes')
const authRoutes = require('./routes/authRoutes')
const userRoutes = require('./routes/userRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const chatRoutes = require('./routes/chatRoutes')
const safetyRoutes = require('./routes/safetyRoutes')
const { initSocketServer } = require('./socket/socketServer')
const { securityHeaders, sanitizeInputs } = require('./middleware/security')
const notFound = require('./middleware/notFound')
const errorHandler = require('./middleware/errorHandler')
const { parseAllowedOrigins } = require('./utils/cookies')

const app = express()
const httpServer = http.createServer(app)
const PORT = process.env.PORT || 5000

// Add local development origins without removing configured origins.
const allowedOrigins = [
  ...new Set([
    ...parseAllowedOrigins(),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
  ]),
]

// Remove Express server fingerprint
app.disable('x-powered-by')

// Respect reverse-proxy client IPs only when explicitly enabled in deployment config
if (process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1)
}

const io = initSocketServer(httpServer, { allowedOrigins })
app.set('io', io)
app.httpServer = httpServer

// ============================================================================
// MIDDLEWARE CONFIGURATION
// ============================================================================

app.use(securityHeaders)

// CORS Configuration
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no Origin header (health probes, server-to-server, CLI/tests)
      if (!origin) return callback(null, true)

      const normalized = origin.replace(/\/+$/, '')

      if (allowedOrigins.includes(normalized)) {
        return callback(null, true)
      }

      const corsErr = new Error(`CORS Error: Origin ${origin} not permitted.`)
      corsErr.statusCode = 403
      return callback(corsErr)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-MatchDay-CSRF',
    ],
  })
)

// Body Parser Middleware with explicit payload cap
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// Strip MongoDB $ operators & prototype-pollution keys
app.use(sanitizeInputs)

// Request Logger (Development)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    const start = Date.now()
    res.on('finish', () => {
      const duration = Date.now() - start
      console.log(
        `[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`
      )
    })
    next()
  })
}

// ============================================================================
// API ROUTES
// ============================================================================

// Root Info Endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'MatchDay Backend API',
    version: '1.0.0',
    description: 'Casual friendly football platform backend service',
    healthEndpoint: '/api/health',
    timestamp: new Date().toISOString(),
  })
})

// Health Check API
app.use('/api/health', healthRoutes)

// Match Read, Discovery & Participation APIs
app.use('/api/matches', matchRoutes)

// Authentication APIs
app.use('/api/auth', authRoutes)

// Community, Player Directory & Profile APIs
app.use('/api/users', userRoutes)

// Notification APIs
app.use('/api/notifications', notificationRoutes)

// Real-Time Messaging & Match Group Chat APIs
app.use('/api/messages', chatRoutes)

// Player Block & Report Safety APIs
app.use('/api/safety', safetyRoutes)

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

app.use(notFound)
app.use(errorHandler)

// ============================================================================
// SERVER INITIALIZATION
// ============================================================================

const validateStartupConfig = () => {
  const isProd = process.env.NODE_ENV === 'production'
  const jwtSecret = (process.env.JWT_SECRET || '').trim()
  const mongoUri = (process.env.MONGODB_URI || '').trim()

  if (
    !jwtSecret ||
    jwtSecret.length < 24 ||
    jwtSecret.includes('replace_with_a_strong')
  ) {
    const msg =
      'JWT_SECRET is missing or too weak (recommend >= 32 random characters).'

    if (isProd) {
      throw new Error(`Startup Configuration Error: ${msg}`)
    }

    console.warn(`⚠️  [Config Warning] ${msg}`)
  }

  if (isProd && allowedOrigins.length === 0) {
    throw new Error(
      'Startup Configuration Error: CLIENT_URL or CORS_ORIGINS must be configured in production.'
    )
  }

  if (isProd && !mongoUri) {
    throw new Error(
      'Startup Configuration Error: MONGODB_URI must be configured in production.'
    )
  }
}

const startServer = async () => {
  validateStartupConfig()

  await connectDB()

  const server = httpServer.listen(PORT, () => {
    console.log(
      `\n🚀 [Server] MatchDay Express + Socket.IO server running on port ${PORT}`
    )
    console.log(`🔗 [Server] Health check: http://localhost:${PORT}/api/health`)
    console.log(
      `🌐 [Server] Allowed CORS origins: ${allowedOrigins.join(', ') || 'none'}\n`
    )
  })

  const shutdown = async (signal) => {
    console.log(
      `\n🛑 [Server] Received ${signal}. Shutting down gracefully...`
    )

    server.close(async () => {
      try {
        const mongoose = require('mongoose')
        await mongoose.connection.close()
        console.log('📦 [Database] Mongoose connection closed.')
      } catch (err) {
        console.error('Error closing database connection:', err.message)
      }

      process.exit(0)
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  return server
}

if (require.main === module) {
  startServer()
}

module.exports = app
