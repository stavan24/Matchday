import { useState, useEffect, useCallback, useRef } from 'react'
import { AuthContext } from './authContextInstance'
import {
  registerUser,
  loginUser,
  googleAuthUser,
  linkGoogleUserAccount,
  unlinkGoogleUserAccount,
  getAuthSession,
  updateProfile as updateProfileRequest,
  logoutUser,
  getAuthToken,
  clearAuthToken,
} from '../services/authService'
import { AUTH_TOKEN_KEY } from '../services/api'
import {
  disableGoogleAutoSelect,
  setOneTapCooldown,
} from '../utils/googleIdentity'
import {
  updatePreferencesRequest,
  updateAvailabilityRequest,
  changePasswordRequest,
  logoutAllDevicesRequest,
  deleteAccountRequest,
} from '../services/api'

const AUTH_CHANNEL_NAME = 'matchday_auth'

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => getAuthToken())
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState(null)
  const channelRef = useRef(null)
  const hasUserRef = useRef(false)

  useEffect(() => {
    hasUserRef.current = Boolean(user)
  }, [user])

  const broadcastAuthEvent = useCallback((type, payload = {}) => {
    try {
      channelRef.current?.postMessage({ type, ...payload })
    } catch {
      // BroadcastChannel unsupported or closed
    }
  }, [])

  const restoreSession = useCallback(async (options = {}) => {
    const isBackgroundRefresh = Boolean(options.background || hasUserRef.current)
    if (!isBackgroundRefresh) {
      setAuthLoading(true)
    }
    try {
      const payload = await getAuthSession(options)
      if (options.signal?.aborted) return null

      if (payload?.authenticated && payload?.user) {
        setUser(payload.user)
        setToken(getAuthToken())
        setAuthError(null)
        setAuthLoading(false)
        return payload.user
      }

      clearAuthToken()
      setToken(null)
      setUser(null)
      if (payload?.sessionExpired) {
        setAuthError('Your session expired. Please sign in again.')
      } else {
        setAuthError(null)
      }
      setAuthLoading(false)
      return null
    } catch (err) {
      if (err.name === 'AbortError' || options.signal?.aborted) return null

      if (err.status === 401) {
        clearAuthToken()
        setToken(null)
        setUser(null)
        setAuthError(err.message || 'Your session expired. Please sign in again.')
      } else if (!isBackgroundRefresh) {
        setUser(null)
        setAuthError(null)
      }
      setAuthLoading(false)
      return null
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timerId = setTimeout(() => {
      restoreSession({ signal: controller.signal })
    }, 0)

    return () => {
      clearTimeout(timerId)
      controller.abort()
    }
  }, [restoreSession])

  // Synchronize auth state cleanly across open browser tabs
  useEffect(() => {
    let channel = null
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(AUTH_CHANNEL_NAME)
      channelRef.current = channel
      channel.onmessage = (event) => {
        const msg = event?.data
        if (!msg?.type) return
        if (msg.type === 'SESSION_CLEARED') {
          clearAuthToken()
          setToken(null)
          setUser(null)
          setAuthError(msg.reason || null)
          setAuthLoading(false)
        } else if (msg.type === 'SESSION_UPDATED' && msg.user) {
          setToken(getAuthToken())
          setUser(msg.user)
          setAuthError(null)
          setAuthLoading(false)
        } else if (msg.type === 'SESSION_REFRESH') {
          restoreSession()
        }
      }
    }

    const handleStorage = (e) => {
      if (e.key !== AUTH_TOKEN_KEY) return
      if (!e.newValue) {
        restoreSession()
      } else {
        setToken(e.newValue)
        restoreSession()
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('storage', handleStorage)
      if (channel) {
        channel.close()
        if (channelRef.current === channel) {
          channelRef.current = null
        }
      }
    }
  }, [restoreSession])

  const register = useCallback(async (formData) => {
    setAuthError(null)
    const payload = await registerUser(formData)
    setToken(payload?.token || getAuthToken())
    setUser(payload?.user || null)
    if (payload?.user) broadcastAuthEvent('SESSION_UPDATED', { user: payload.user })
    return payload?.user || null
  }, [broadcastAuthEvent])

  const login = useCallback(async (credentials) => {
    setAuthError(null)
    const payload = await loginUser(credentials)
    setToken(payload?.token || getAuthToken())
    setUser(payload?.user || null)
    if (payload?.user) broadcastAuthEvent('SESSION_UPDATED', { user: payload.user })
    return payload?.user || null
  }, [broadcastAuthEvent])

  const googleLogin = useCallback(async (credential, options = {}) => {
    setAuthError(null)
    const payload = await googleAuthUser(credential, options)
    setToken(payload?.token || getAuthToken())
    setUser(payload?.user || null)
    if (payload?.user) broadcastAuthEvent('SESSION_UPDATED', { user: payload.user })
    return payload
  }, [broadcastAuthEvent])

  const linkGoogleAccount = useCallback(async (credential) => {
    const payload = await linkGoogleUserAccount(credential)
    if (payload?.user) {
      setUser(payload.user)
      broadcastAuthEvent('SESSION_UPDATED', { user: payload.user })
    }
    return payload
  }, [broadcastAuthEvent])

  const unlinkGoogleAccount = useCallback(async () => {
    const payload = await unlinkGoogleUserAccount()
    if (payload?.user) {
      setUser(payload.user)
      broadcastAuthEvent('SESSION_UPDATED', { user: payload.user })
    }
    return payload
  }, [broadcastAuthEvent])

  const logout = useCallback(async () => {
    disableGoogleAutoSelect()
    setOneTapCooldown()
    clearAuthToken()
    setToken(null)
    setUser(null)
    setAuthError(null)
    broadcastAuthEvent('SESSION_CLEARED', { reason: null })
    await logoutUser()
  }, [broadcastAuthEvent])

  const updateProfile = useCallback(async (profileData) => {
    try {
      const payload = await updateProfileRequest(profileData)
      if (payload?.user) {
        setUser(payload.user)
        broadcastAuthEvent('SESSION_UPDATED', { user: payload.user })
      }
      setAuthError(null)
      return payload?.user || null
    } catch (err) {
      if (err.status === 401) {
        clearAuthToken()
        setToken(null)
        setUser(null)
        const msg = err.message || 'Your session expired. Please sign in again.'
        setAuthError(msg)
        broadcastAuthEvent('SESSION_CLEARED', { reason: msg })
      }
      throw err
    }
  }, [broadcastAuthEvent])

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

  const updateAvailability = useCallback(async (availabilityData) => {
    try {
      const payload = await updateAvailabilityRequest(availabilityData)
      if (payload?.user) {
        setUser(payload.user)
      } else if (payload?.availability) {
        setUser((prev) => (prev ? { ...prev, availability: payload.availability } : prev))
      }
      setAuthError(null)
      return payload?.availability || null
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
      const payload = await changePasswordRequest(passwordData)
      if (payload?.user) {
        setUser(payload.user)
      }
      return payload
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
      disableGoogleAutoSelect()
      setOneTapCooldown()
      await logoutUser()
      setToken(null)
      setUser(null)
      setAuthError(null)
      broadcastAuthEvent('SESSION_CLEARED', { reason: null })
    }
  }, [broadcastAuthEvent])

  const deleteAccount = useCallback(async (password) => {
    const payload = await deleteAccountRequest(password)
    disableGoogleAutoSelect()
    setOneTapCooldown()
    await logoutUser()
    setToken(null)
    setUser(null)
    setAuthError(null)
    broadcastAuthEvent('SESSION_CLEARED', { reason: null })
    return payload
  }, [broadcastAuthEvent])

  const clearAuthError = useCallback(() => {
    setAuthError(null)
  }, [])

  const expireSession = useCallback((message) => {
    clearAuthToken()
    setToken(null)
    setUser(null)
    const reason = message || 'Your session expired. Please sign in again.'
    setAuthError(reason)
    broadcastAuthEvent('SESSION_CLEARED', { reason })
  }, [broadcastAuthEvent])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        authLoading,
        authError,
        register,
        login,
        googleLogin,
        linkGoogleAccount,
        unlinkGoogleAccount,
        logout,
        updateProfile,
        updatePreferences,
        updateAvailability,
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
