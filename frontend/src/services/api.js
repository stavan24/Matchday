const DEFAULT_API_BASE_URL = 'http://localhost:5000'
const AUTH_TOKEN_KEY = 'matchday_token'

const API_BASE_URL = (import.meta.env?.VITE_API_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '')

export const getAuthToken = () => {
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export const setAuthToken = (token) => {
  try {
    if (typeof localStorage === 'undefined') return
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    // localStorage unavailable
  }
}

export const clearAuthToken = () => {
  setAuthToken(null)
}

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return
    const str = String(value).trim()
    if (!str || str === 'All') return
    searchParams.set(key, str)
  })

  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

export const requestJson = async (path, options = {}) => {
  const url = `${API_BASE_URL}${path}`
  const { auth = true, token: explicitToken, headers = {}, ...fetchOptions } = options

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  }

  if (auth) {
    const token = explicitToken || getAuthToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  let response

  try {
    response = await fetch(url, {
      method: 'GET',
      ...fetchOptions,
      headers: requestHeaders,
    })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err
    }
    const networkError = new Error(
      'Unable to reach the MatchDay server. Please verify the backend is running.'
    )
    networkError.isNetworkError = true
    throw networkError
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message =
      payload?.message || `Request failed with status ${response.status}`
    const apiError = new Error(message)
    apiError.status = response.status
    apiError.code = payload?.error || 'RequestError'
    throw apiError
  }

  return payload
}

const sendJson = (method, path, body, options = {}) => {
  return requestJson(path, {
    ...options,
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: JSON.stringify(body ?? {}),
  })
}

export const postJson = (path, body, options = {}) => {
  return sendJson('POST', path, body, options)
}

export const putJson = (path, body, options = {}) => {
  return sendJson('PUT', path, body, options)
}

export const patchJson = (path, body = {}, options = {}) => {
  return sendJson('PATCH', path, body, options)
}

export const deleteRequest = (path, options = {}) => {
  return requestJson(path, {
    ...options,
    method: 'DELETE',
  })
}

export const getMatches = (params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/matches${queryString}`, options)
}

export const getMatchById = (id, options = {}) => {
  if (!id) {
    return Promise.reject(new Error('Match ID is required.'))
  }
  return requestJson(`/api/matches/${encodeURIComponent(id)}`, options)
}

export const getHealth = (options = {}) => {
  return requestJson('/api/health', options)
}

export const createMatchRequest = (matchPayload, options = {}) => {
  return postJson('/api/matches', matchPayload, {
    ...options,
    auth: true,
  })
}

export const getMyMatchesRequest = (options = {}) => {
  return requestJson('/api/matches/my', {
    ...options,
    auth: true,
  })
}

export const joinMatchRequest = (matchId, options = {}) => {
  return postJson(`/api/matches/${encodeURIComponent(matchId)}/join`, {}, {
    ...options,
    auth: true,
  })
}

export const leaveMatchRequest = (matchId, options = {}) => {
  return postJson(`/api/matches/${encodeURIComponent(matchId)}/leave`, {}, {
    ...options,
    auth: true,
  })
}

export const getPublicUserProfile = (userId, options = {}) => {
  return requestJson(`/api/users/${encodeURIComponent(userId)}`, options)
}

export const cancelMatchRequest = (matchId, options = {}) => {
  return postJson(`/api/matches/${encodeURIComponent(matchId)}/cancel`, {}, {
    ...options,
    auth: true,
  })
}

export const getNotificationsRequest = (params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/notifications${queryString}`, {
    ...options,
    auth: true,
  })
}

export const getUnreadNotificationCountRequest = (options = {}) => {
  return requestJson('/api/notifications/unread-count', {
    ...options,
    auth: true,
  })
}

export const markNotificationReadRequest = (notificationId, options = {}) => {
  return patchJson(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {}, {
    ...options,
    auth: true,
  })
}

export const markAllNotificationsReadRequest = (options = {}) => {
  return patchJson('/api/notifications/read-all', {}, {
    ...options,
    auth: true,
  })
}

export const deleteNotificationRequest = (notificationId, options = {}) => {
  return deleteRequest(`/api/notifications/${encodeURIComponent(notificationId)}`, {
    ...options,
    auth: true,
  })
}

export const clearAllNotificationsRequest = (options = {}) => {
  return deleteRequest('/api/notifications', {
    ...options,
    auth: true,
  })
}

export const getPreferencesRequest = (options = {}) => {
  return requestJson('/api/users/me/preferences', {
    ...options,
    auth: true,
  })
}

export const updatePreferencesRequest = (preferencesPayload, options = {}) => {
  return putJson('/api/users/me/preferences', preferencesPayload, {
    ...options,
    auth: true,
  })
}

export const changePasswordRequest = (passwordPayload, options = {}) => {
  return putJson('/api/auth/password', passwordPayload, {
    ...options,
    auth: true,
  })
}

export const logoutAllDevicesRequest = (options = {}) => {
  return postJson('/api/auth/logout-all', {}, {
    ...options,
    auth: true,
  })
}

export const deleteAccountRequest = (password, options = {}) => {
  return sendJson('DELETE', '/api/auth/me', { password }, {
    ...options,
    auth: true,
  })
}

export { API_BASE_URL, AUTH_TOKEN_KEY }
