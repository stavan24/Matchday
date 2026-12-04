const { getDatabaseStatus } = require('../config/db')

/**
 * Health Check Controller
 * Returns server operational status and MongoDB connection state.
 * Never exposes connection string or credentials.
 */
const getHealthStatus = (req, res) => {
  const dbStatus = getDatabaseStatus()
  const isHealthy = true // Express server is operational

  const response = {
    success: true,
    status: dbStatus.isConnected ? 'OK' : 'DEGRADED',
    message: dbStatus.isConnected
      ? 'MatchDay backend API is fully operational with active database connection'
      : 'MatchDay backend API is running; MongoDB is currently disconnected',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    environment: process.env.NODE_ENV || 'development',
    server: {
      port: process.env.PORT || 5000,
      clientOrigin: process.env.CLIENT_URL || 'http://localhost:5173',
    },
    database: {
      status: dbStatus.status,
      readyState: dbStatus.readyState,
      connected: dbStatus.isConnected,
      host: dbStatus.host || 'Not connected',
      name: dbStatus.name || 'None',
    },
  }

  res.status(isHealthy ? 200 : 503).json(response)
}

module.exports = {
  getHealthStatus,
}

