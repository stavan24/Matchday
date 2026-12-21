const SESSION_COOKIE_NAME = 'matchday_session'

const parseCookies = (cookieHeader = '') => {
  if (!cookieHeader || typeof cookieHeader !== 'string') return {}
  const parsed = {}
  const pairs = cookieHeader.split(';')
  for (const pair of pairs) {
    const idx = pair.indexOf('=')
    if (idx <= 0) continue
    const key = pair.slice(0, idx).trim()
    const rawVal = pair.slice(idx + 1).trim()
    if (!key) continue
    try {
      parsed[key] = decodeURIComponent(rawVal)
    } catch {
      parsed[key] = rawVal
    }
  }
  return parsed
}

const parseAllowedOrigins = () => {
  const configured = [process.env.CLIENT_URL, process.env.CORS_ORIGINS]
    .filter(Boolean)
    .flatMap((val) => val.split(','))
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  if (process.env.NODE_ENV !== 'production') {
    configured.push('http://localhost:5173', 'http://127.0.0.1:5173')
  }

  return [...new Set(configured)]
}

const getSessionCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production'
  const requestedSameSite = (process.env.COOKIE_SAMESITE || '').trim().toLowerCase()
  let sameSite = isProd && requestedSameSite === 'none' ? 'none' : 'lax'
  if (requestedSameSite === 'strict') sameSite = 'strict'

  const secure = sameSite === 'none' ? true : isProd

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

const setSessionCookie = (res, token) => {
  if (!res || !token) return
  res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions())
}

const clearSessionCookie = (res) => {
  if (!res) return
  const { maxAge: _unused, ...opts } = getSessionCookieOptions()
  res.clearCookie(SESSION_COOKIE_NAME, opts)
}

module.exports = {
  SESSION_COOKIE_NAME,
  parseCookies,
  parseAllowedOrigins,
  getSessionCookieOptions,
  setSessionCookie,
  clearSessionCookie,
}
