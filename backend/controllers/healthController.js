const { getDatabaseStatus } = require('../config/db')

/**
 * Health Check Controller
 * Returns server operational status and MongoDB connection state.
 * Never exposes connection strings, credentials, or internal configuration details.
 */
const getHealthStatus = (_req, res) => {
  const dbStatus = getDatabaseStatus()

  const response = {
    success: true,
    status: dbStatus.isConnected ? 'OK' : 'DEGRADED',
    message: dbStatus.isConnected
      ? 'MatchDay backend API is fully operational with active database connection'
      : 'MatchDay backend API is running; MongoDB is currently disconnected',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    database: {
      status: dbStatus.status,
      readyState: dbStatus.readyState,
      connected: dbStatus.isConnected,
      ...(process.env.NODE_ENV !== 'production' && {
        name: dbStatus.name || 'None',
      }),
    },
  }

  res.status(200).json(response)
}

module.exports = {
  getHealthStatus,
}
