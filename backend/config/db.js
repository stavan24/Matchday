const mongoose = require('mongoose')

/**
 * Connect to MongoDB Atlas using Mongoose
 * Reads MONGODB_URI from environment variables.
 * Handles missing URI gracefully without crashing the server.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI

  if (!uri || uri.trim() === '') {
    console.warn(
      '\n⚠️  [Database Warning] MONGODB_URI is not configured in environment variables.'
    )
    console.warn(
      '👉 [Action Required] Copy server/.env.example to server/.env and provide your MongoDB Atlas connection string.\n'
    )
    return {
      connected: false,
      message: 'MONGODB_URI is not configured. Server running in disconnected mode.',
    }
  }

  try {
    const conn = await mongoose.connect(uri)

    console.log(
      `✅ [Database] MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name || 'default'})`
    )

    return {
      connected: true,
      host: conn.connection.host,
      name: conn.connection.name,
    }
  } catch (error) {
    // Sanitize error message to prevent accidental credential leakage in logs
    const sanitizedMessage = error.message.replace(/mongodb(\+srv)?:\/\/[^@]+@/, 'mongodb://***:***@')
    console.error(`❌ [Database Error] Failed to connect to MongoDB: ${sanitizedMessage}`)

    return {
      connected: false,
      error: sanitizedMessage,
    }
  }
}

/**
 * Get current database connection status
 */
const getDatabaseStatus = () => {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  }

  const readyState = mongoose.connection.readyState
  const isConnected = readyState === 1

  return {
    status: stateMap[readyState] || 'unknown',
    readyState,
    isConnected,
    host: isConnected ? mongoose.connection.host : null,
    name: isConnected ? mongoose.connection.name : null,
  }
}

module.exports = {
  connectDB,
  getDatabaseStatus,
}

