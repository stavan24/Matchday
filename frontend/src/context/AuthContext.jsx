import { useState, useEffect, useCallback } from 'react'
import { AuthContext } from './authContextInstance'
import {
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile as updateProfileRequest,
  logoutUser,
  getAuthToken,
  clearAuthToken,
} from '../services/authService'
import {
  updatePreferencesRequest,
  changePasswordRequest,
  logoutAllDevicesRequest,
  deleteAccountRequest,
} from '../services/api'

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => getAuthToken())
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()))
  const [authError, setAuthError] = useState(null)

  const restoreSession = useCallback(async (options = {}) => {
    const storedToken = getAuthToken()
    if (!storedToken) {
      setUser(null)
      setToken(null)
      setAuthLoading(false)
      return null
    }

    setAuthLoading(true)
    try {
      const payload = await getCurrentUser({ ...options, token: storedToken })
      if (options.signal?.aborted) return null

      setUser(payload?.user || null)
      setToken(storedToken)
      setAuthError(null)
      setAuthLoading(false)
      return payload?.user || null
    } catch (err) {
      if (err.name === 'AbortError' || options.signal?.aborted) return null

      if (err.status === 401) {
        clearAuthToken()
        setToken(null)
        setUser(null)
        setAuthError(err.message || 'Your session expired. Please sign in again.')
      } else {
        setUser(null)
        setAuthError(err.message || 'Unable to verify your session.')
      }
      setAuthLoading(false)
      return null
    }
  }, [])

  useEffect(() => {
    const storedToken = getAuthToken()
    if (!storedToken) return undefined

    const controller = new AbortController()
    const timerId = setTimeout(() => {
      restoreSession({ signal: controller.signal })
    }, 0)

    return () => {
      clearTimeout(timerId)
      controller.abort()
    }
  }, [restoreSession])

  const register = useCallback(async (formData) => {
    setAuthError(null)
    const payload = await registerUser(formData)
    setToken(payload?.token || getAuthToken())
    setUser(payload?.user || null)
    return payload?.user || null
  }, [])

  const login = useCallback(async (credentials) => {
    setAuthError(null)
    const payload = await loginUser(credentials)
    setToken(payload?.token || getAuthToken())
    setUser(payload?.user || null)
    return payload?.user || null
  }, [])

  const logout = useCallback(() => {
    logoutUser()
    setToken(null)
    setUser(null)
    setAuthError(null)
  }, [])

  const updateProfile = useCallback(async (profileData) => {
    try {
      const payload = await updateProfileRequest(profileData)
      if (payload?.user) {
        setUser(payload.user)
      }
      setAuthError(null)
      return payload?.user || null
    } catch (err) {
      if (err.status === 401) {
        clearAuthToken()
        setToken(null)
        setUser(null)
        setAuthError(err.message || 'Your session expired. Please sign in again.')
      }
      throw err
    }
  }, [])

  const updatePreferences = useCallback(async (preferencesData) => {
    try {
      const payload = await updatePreferencesRequest(preferencesData)
      if (payload?.user) {
        setUser(payload.user)
      } else if (payload?.preferences) {
        setUser((prev) => (prev ? { ...prev, preferences: payload.preferences } : prev))
      }
      setAuthError(null)
      return payload?.preferences || null
    } catch (err) {
      if (err.status === 401) {
        clearAuthToken()
        setToken(null)
        setUser(null)
        setAuthError(err.message || 'Your session expired. Please sign in again.')
      }
      throw err
    }
  }, [])

  const changePassword = useCallback(async (passwordData) => {
    try {
      return await changePasswordRequest(passwordData)
    } catch (err) {
      if (err.status === 401 && err.code === 'TokenRevoked') {
        clearAuthToken()
        setToken(null)
        setUser(null)
        setAuthError(err.message || 'Your session expired. Please sign in again.')
      }
      throw err
    }
  }, [])

  const logoutAllDevices = useCallback(async () => {
    try {
      await logoutAllDevicesRequest()
    } finally {
      logoutUser()
      setToken(null)
      setUser(null)
      setAuthError(null)
    }
  }, [])

  const deleteAccount = useCallback(async (password) => {
    const payload = await deleteAccountRequest(password)
    logoutUser()
    setToken(null)
    setUser(null)
    setAuthError(null)
    return payload
  }, [])

  const clearAuthError = useCallback(() => {
    setAuthError(null)
  }, [])

  const expireSession = useCallback((message) => {
    clearAuthToken()
    setToken(null)
    setUser(null)
    setAuthError(message || 'Your session expired. Please sign in again.')
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        authLoading,
        authError,
        register,
        login,
        logout,
        updateProfile,
        updatePreferences,
        changePassword,
        logoutAllDevices,
        deleteAccount,
        expireSession,
        getCurrentUser: restoreSession,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
