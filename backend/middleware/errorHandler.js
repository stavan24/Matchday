/**
 * Centralized Error Handling Middleware
 * Catches application runtime errors and returns sanitized structured responses.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let explicitStatus = err.statusCode || err.status
  let errorCode = err.error || err.name || 'RequestError'
  let rawMessage = err.message || 'An unexpected server error occurred'

  // Malformed JSON payload from express.json()
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && explicitStatus === 400)) {
    explicitStatus = 400
    errorCode = 'ValidationError'
    rawMessage = 'Invalid JSON request body.'
  } else if (err.type === 'entity.too.large') {
    explicitStatus = 413
    errorCode = 'PayloadTooLarge'
    rawMessage = 'Request payload exceeds allowed size limit.'
  } else if (err.name === 'CastError') {
    explicitStatus = 400
    errorCode = 'ValidationError'
    rawMessage = `Invalid value for ${err.path || 'identifier'}.`
  } else if (err.name === 'ValidationError') {
    explicitStatus = 400
    errorCode = 'ValidationError'
  } else if (err.code === 11000) {
    explicitStatus = 409
    errorCode = 'Conflict'
    rawMessage = 'Duplicate resource already exists.'
  } else if (typeof err.message === 'string' && err.message.startsWith('CORS Error:')) {
    explicitStatus = 403
    errorCode = 'CorsForbidden'
  }

  const statusCode =
    Number.isInteger(explicitStatus) && explicitStatus >= 400 && explicitStatus < 600
      ? explicitStatus
      : res.statusCode && res.statusCode !== 200
        ? res.statusCode
        : 500

  const isProduction = process.env.NODE_ENV === 'production'
  if (!isProduction || statusCode >= 500) {
    console.error(`[Server Error] ${req.method} ${req.originalUrl} -> ${statusCode}:`, err.message)
  }

  const message =
    statusCode >= 500 && isProduction
      ? 'An unexpected server error occurred.'
      : rawMessage

  res.status(statusCode).json({
    success: false,
    error: statusCode >= 500 ? 'InternalServerError' : errorCode,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}

module.exports = errorHandler
