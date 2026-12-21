import {
  requestJson,
  postJson,
  putJson,
  getAuthProvidersRequest,
  getAuthSessionRequest,
  logoutSessionRequest,
  googleAuthRequest,
  linkGoogleAccountRequest,
  unlinkGoogleAccountRequest,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
} from './api.js'

export const registerUser = async (userData, options = {}) => {
  const payload = await postJson('/api/auth/register', userData, {
    ...options,
    auth: false,
  })
  if (payload?.token) {
    setAuthToken(payload.token)
  }
  return payload
}

export const loginUser = async (credentials, options = {}) => {
  const payload = await postJson('/api/auth/login', credentials, {
    ...options,
    auth: false,
  })
  if (payload?.token) {
    setAuthToken(payload.token)
  }
  return payload
}

export const getAuthProviders = async (options = {}) => {
  return getAuthProvidersRequest(options)
}

export const getAuthSession = async (options = {}) => {
  return getAuthSessionRequest(options)
}

export const googleAuthUser = async (credential, options = {}) => {
  const payload = await googleAuthRequest(credential, options)
  if (payload?.token) {
    setAuthToken(payload.token)
  }
  return payload
}

export const linkGoogleUserAccount = async (credential, options = {}) => {
  return linkGoogleAccountRequest(credential, options)
}

export const unlinkGoogleUserAccount = async (options = {}) => {
  return unlinkGoogleAccountRequest(options)
}

export const getCurrentUser = async (options = {}) => {
  return requestJson('/api/auth/me', {
    ...options,
    method: 'GET',
    auth: true,
  })
}

export const updateProfile = async (profileData, options = {}) => {
  return putJson('/api/auth/me', profileData, {
    ...options,
    auth: true,
  })
}

export const logoutUser = async () => {
  clearAuthToken()
  try {
    await logoutSessionRequest()
  } catch {
    // Clearing local token already logs the client out even if offline
  }
}

export { getAuthToken, setAuthToken, clearAuthToken }
