/**
 * 404 Not Found Middleware
 * Handles all requests targeting unregistered endpoints.
 */
const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    error: 'NotFound',
    message: `Endpoint does not exist: ${req.method} ${req.originalUrl}`,
  })
}

module.exports = notFound

