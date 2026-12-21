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
    'X-Requested-With': 'MatchDay',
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
      credentials: 'include',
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

export const getNearbyMatchesRequest = (params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/matches/nearby${queryString}`, options)
}

export const getRecommendedMatchesRequest = (params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/matches/recommended${queryString}`, options)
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

export const deleteAccountRequest = (confirmation, options = {}) => {
  const payload =
    typeof confirmation === 'string'
      ? { password: confirmation }
      : confirmation || {}
  return sendJson('DELETE', '/api/auth/me', payload, {
    ...options,
    auth: true,
  })
}

export const getAuthProvidersRequest = (options = {}) => {
  return requestJson('/api/auth/providers', {
    ...options,
    auth: false,
  })
}

export const googleAuthRequest = (credential, options = {}) => {
  const { intent = 'auto', ...restOptions } = options
  return postJson('/api/auth/google', { credential, intent }, {
    ...restOptions,
    auth: false,
  })
}

export const linkGoogleAccountRequest = (credential, options = {}) => {
  return postJson('/api/auth/google/link', { credential }, {
    ...options,
    auth: true,
  })
}

export const unlinkGoogleAccountRequest = (options = {}) => {
  return deleteRequest('/api/auth/google/link', {
    ...options,
    auth: true,
  })
}

export const getAuthSessionRequest = (options = {}) => {
  return requestJson('/api/auth/session', {
    ...options,
    method: 'GET',
    auth: true,
  })
}

export const logoutSessionRequest = (options = {}) => {
  return postJson('/api/auth/logout', {}, {
    ...options,
    auth: false,
  })
}

export const discoverPlayersRequest = (params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/users${queryString}`, {
    ...options,
    auth: true,
  })
}

export const getCommunityOverviewRequest = (options = {}) => {
  return requestJson('/api/users/community', {
    ...options,
    auth: true,
  })
}

export const updateAvailabilityRequest = (availabilityPayload, options = {}) => {
  return putJson('/api/users/me/availability', availabilityPayload, {
    ...options,
    auth: true,
  })
}

export const getPublicUserMatchesRequest = (userId, options = {}) => {
  return requestJson(`/api/users/${encodeURIComponent(userId)}/matches`, {
    ...options,
    auth: true,
  })
}

export const followPlayerRequest = (userId, options = {}) => {
  return postJson(`/api/users/${encodeURIComponent(userId)}/follow`, {}, {
    ...options,
    auth: true,
  })
}

export const unfollowPlayerRequest = (userId, options = {}) => {
  return deleteRequest(`/api/users/${encodeURIComponent(userId)}/follow`, {
    ...options,
    auth: true,
  })
}

export const getFollowStatusRequest = (userId, options = {}) => {
  return requestJson(`/api/users/${encodeURIComponent(userId)}/follow-status`, {
    ...options,
    auth: true,
  })
}

export const getPlayerFollowersRequest = (userId, params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/users/${encodeURIComponent(userId)}/followers${queryString}`, {
    ...options,
    auth: true,
  })
}

export const getPlayerFollowingRequest = (userId, params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(`/api/users/${encodeURIComponent(userId)}/following${queryString}`, {
    ...options,
    auth: true,
  })
}

export const getMessageUnreadSummaryRequest = (options = {}) => {
  return requestJson('/api/messages/summary', {
    ...options,
    auth: true,
  })
}

export const listDirectConversationsRequest = (options = {}) => {
  return requestJson('/api/messages/direct', {
    ...options,
    auth: true,
  })
}

export const sendDirectMessageRequest = (payload, options = {}) => {
  return postJson('/api/messages/direct', payload, {
    ...options,
    auth: true,
  })
}

export const getDirectMessagesRequest = (conversationId, params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(
    `/api/messages/direct/${encodeURIComponent(conversationId)}/messages${queryString}`,
    {
      ...options,
      auth: true,
    }
  )
}

export const respondMessageRequestApi = (conversationId, action, options = {}) => {
  return patchJson(
    `/api/messages/direct/${encodeURIComponent(conversationId)}/request`,
    { action },
    {
      ...options,
      auth: true,
    }
  )
}

export const markDirectConversationReadRequest = (conversationId, options = {}) => {
  return patchJson(
    `/api/messages/direct/${encodeURIComponent(conversationId)}/read`,
    {},
    {
      ...options,
      auth: true,
    }
  )
}

export const listMatchGroupsRequest = (options = {}) => {
  return requestJson('/api/messages/groups', {
    ...options,
    auth: true,
  })
}

export const getMatchGroupMessagesRequest = (matchId, params = {}, options = {}) => {
  const queryString = buildQueryString(params)
  return requestJson(
    `/api/messages/groups/match/${encodeURIComponent(matchId)}/messages${queryString}`,
    {
      ...options,
      auth: true,
    }
  )
}

export const sendGroupMessageRequest = (matchId, content, options = {}) => {
  return postJson(
    `/api/messages/groups/match/${encodeURIComponent(matchId)}`,
    { content },
    {
      ...options,
      auth: true,
    }
  )
}

export const markMatchGroupReadRequest = (matchId, options = {}) => {
  return patchJson(
    `/api/messages/groups/match/${encodeURIComponent(matchId)}/read`,
    {},
    {
      ...options,
      auth: true,
    }
  )
}

export const listBlockedUsersRequest = (options = {}) => {
  return requestJson('/api/safety/blocks', {
    ...options,
    auth: true,
  })
}

export const blockUserRequest = (userId, options = {}) => {
  return postJson(`/api/safety/blocks/${encodeURIComponent(userId)}`, {}, {
    ...options,
    auth: true,
  })
}

export const unblockUserRequest = (userId, options = {}) => {
  return deleteRequest(`/api/safety/blocks/${encodeURIComponent(userId)}`, {
    ...options,
    auth: true,
  })
}

export const submitSafetyReportRequest = (payload, options = {}) => {
  return postJson('/api/safety/reports', payload, {
    ...options,
    auth: true,
  })
}

export { API_BASE_URL, AUTH_TOKEN_KEY }
