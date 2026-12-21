const { OAuth2Client } = require('google-auth-library')

const VALID_GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com'])

let cachedClient = null
let cachedClientId = null

const getConfiguredGoogleClientId = () => {
  const id = (process.env.GOOGLE_CLIENT_ID || '').trim()
  return id || null
}

const getOAuth2Client = (clientId) => {
  if (!cachedClient || cachedClientId !== clientId) {
    cachedClient = new OAuth2Client(clientId)
    cachedClientId = clientId
  }
  return cachedClient
}

const createAuthError = (statusCode, error, message) => {
  const err = new Error(message)
  err.statusCode = statusCode
  err.error = error
  return err
}

/**
 * Verifies a Google Identity Services ID token against GOOGLE_CLIENT_ID,
 * checking audience, issuer, verified email, expiration, and stable `sub`.
 * Optional `verifyFn` dependency injection enables deterministic unit testing.
 */
const verifyGoogleIdToken = async (idToken, { verifyFn = null } = {}) => {
  if (typeof idToken !== 'string' || !idToken.trim()) {
    throw createAuthError(400, 'ValidationError', 'Google ID token is required.')
  }

  const clientId = getConfiguredGoogleClientId()
  if (!clientId) {
    throw createAuthError(
      503,
      'GoogleAuthUnavailable',
      'Google Sign-In is not configured on this server.'
    )
  }

  let ticket
  try {
    if (typeof verifyFn === 'function') {
      ticket = await verifyFn({ idToken: idToken.trim(), audience: clientId })
    } else {
      const client = getOAuth2Client(clientId)
      ticket = await client.verifyIdToken({
        idToken: idToken.trim(),
        audience: clientId,
      })
    }
  } catch (err) {
    const rawMsg = String(err?.message || '').toLowerCase()
    if (rawMsg.includes('token used too late') || rawMsg.includes('expired')) {
      throw createAuthError(
        401,
        'GoogleTokenExpired',
        'Google sign-in session expired. Please try again.'
      )
    }
    throw createAuthError(
      401,
      'InvalidGoogleToken',
      'Unable to verify Google credentials. Please try signing in again.'
    )
  }

  const payload = typeof ticket?.getPayload === 'function' ? ticket.getPayload() : ticket
  if (!payload || typeof payload !== 'object') {
    throw createAuthError(401, 'InvalidGoogleToken', 'Invalid Google authentication payload.')
  }

  if (!payload.sub || typeof payload.sub !== 'string') {
    throw createAuthError(401, 'InvalidGoogleToken', 'Google account identifier is missing.')
  }

  if (payload.aud !== clientId) {
    throw createAuthError(401, 'InvalidGoogleToken', 'Google token audience mismatch.')
  }

  if (!VALID_GOOGLE_ISSUERS.has(payload.iss)) {
    throw createAuthError(401, 'InvalidGoogleToken', 'Untrusted Google token issuer.')
  }

  if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
    throw createAuthError(
      401,
      'GoogleTokenExpired',
      'Google authentication token has expired. Please try again.'
    )
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  if (!email || payload.email_verified !== true) {
    throw createAuthError(
      403,
      'EmailNotVerified',
      'A verified Google email address is required to continue.'
    )
  }

  const rawName = typeof payload.name === 'string' ? payload.name.trim() : ''
  const safeName =
    rawName.length >= 2 ? rawName.slice(0, 80) : email.split('@')[0].slice(0, 40) || 'MatchDay Player'

  const rawPicture = typeof payload.picture === 'string' ? payload.picture.trim() : ''
  const safePicture = /^https:\/\/[^\s"'<>]+$/i.test(rawPicture) && rawPicture.length <= 300
    ? rawPicture
    : '/avatar.svg'

  return {
    sub: payload.sub.trim(),
    email,
    emailVerified: true,
    name: safeName,
    avatar: safePicture,
  }
}

module.exports = {
  getConfiguredGoogleClientId,
  verifyGoogleIdToken,
}
