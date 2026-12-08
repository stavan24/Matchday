require('dotenv').config()

const express = require('express')
const cors = require('cors')
const { connectDB } = require('./config/db')
const healthRoutes = require('./routes/healthRoutes')
const matchRoutes = require('./routes/matchRoutes')
const authRoutes = require('./routes/authRoutes')
const userRoutes = require('./routes/userRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const notFound = require('./middleware/notFound')
const errorHandler = require('./middleware/errorHandler')

const app = express()
const PORT = process.env.PORT || 5000
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'

// ============================================================================
// MIDDLEWARE CONFIGURATION
// ============================================================================

// CORS Configuration for Vite Frontend Origin
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!origin) return callback(null, true)

      // Allow configured CLIENT_URL or any local dev port
      const allowedOrigins = [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173']
      if (allowedOrigins.includes(origin)) {
        return callback(null, true)
      }

      callback(new Error(`CORS Error: Origin ${origin} not permitted.`))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

// Body Parser Middleware
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// Request Logger (Development)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    const start = Date.now()
    res.on('finish', () => {
      const duration = Date.now() - start
      console.log(`[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`)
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

// Match Read APIs
app.use('/api/matches', matchRoutes)

// Authentication APIs
app.use('/api/auth', authRoutes)

// Public Player Profile APIs
app.use('/api/users', userRoutes)

// Notification APIs
app.use('/api/notifications', notificationRoutes)

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

// 404 Route Not Found
app.use(notFound)

// Centralized Error Handler
app.use(errorHandler)

// ============================================================================
// SERVER INITIALIZATION
// ============================================================================

const startServer = async () => {
  // Connect to MongoDB Atlas (handles missing URI safely)
  await connectDB()

  // Start Express Server
  const server = app.listen(PORT, () => {
    console.log(`\n🚀 [Server] MatchDay Express server running on port ${PORT}`)
    console.log(`🔗 [Server] Health check: http://localhost:${PORT}/api/health`)
    console.log(`🌐 [Server] CORS allowed for client origin: ${CLIENT_URL}\n`)
  })

  // Graceful Shutdown Handlers
  const shutdown = async (signal) => {
    console.log(`\n🛑 [Server] Received ${signal}. Shutting down gracefully...`)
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
}

// Boot server
if (require.main === module) {
  startServer()
}

module.exports = app

