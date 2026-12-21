/**
 * Lightweight security headers and recursive NoSQL / prototype-pollution input sanitizer.
 * Uses zero external runtime dependencies.
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

const sanitizeObjectInPlace = (target) => {
  if (!target || typeof target !== 'object') return target

  if (Array.isArray(target)) {
    for (let i = 0; i < target.length; i += 1) {
      if (target[i] && typeof target[i] === 'object') {
        sanitizeObjectInPlace(target[i])
      }
    }
    return target
  }

  for (const key of Object.keys(target)) {
    if (FORBIDDEN_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
      delete target[key]
      continue
    }
    const val = target[key]
    if (val && typeof val === 'object') {
      sanitizeObjectInPlace(val)
    }
  }
  return target
}

const securityHeaders = (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-DNS-Prefetch-Control', 'off')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=()')
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains')
  }
  return next()
}

const sanitizeInputs = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    sanitizeObjectInPlace(req.body)
  }
  if (req.query && typeof req.query === 'object') {
    sanitizeObjectInPlace(req.query)
  }
  if (req.params && typeof req.params === 'object') {
    sanitizeObjectInPlace(req.params)
  }
  return next()
}

module.exports = {
  securityHeaders,
  sanitizeInputs,
  sanitizeObjectInPlace,
}
