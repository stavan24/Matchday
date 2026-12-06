import {
  requestJson,
  postJson,
  putJson,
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

export const logoutUser = () => {
  clearAuthToken()
}

export { getAuthToken, setAuthToken, clearAuthToken }
