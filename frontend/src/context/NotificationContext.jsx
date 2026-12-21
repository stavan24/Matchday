import { useState, useEffect, useRef, useCallback } from 'react'
import { NotificationContext } from './notificationContextInstance'
import { useAuth } from './useAuth'
import {
  getNotificationsRequest,
  getUnreadNotificationCountRequest,
  markNotificationReadRequest,
  markAllNotificationsReadRequest,
  deleteNotificationRequest,
  clearAllNotificationsRequest,
} from '../services/api'

const POLL_INTERVAL_MS = 30000

const playNotificationChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12)
    gain.gain.setValueAtTime(0.06, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.26)
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

const INITIAL_PAGINATION = {
  page: 1,
  limit: 15,
  total: 0,
  totalPages: 1,
  hasMore: false,
}

export const NotificationProvider = ({ children }) => {
  const { user, isAuthenticated, expireSession } = useAuth()

  const notifPrefs = user?.preferences?.notifications
  const notificationsEnabled =
    notifPrefs?.enabled !== undefined
      ? Boolean(notifPrefs.enabled)
      : user?.notifications !== undefined
        ? Boolean(user.notifications)
        : true
  const badgeEnabled =
    notificationsEnabled && (notifPrefs?.badge !== undefined ? Boolean(notifPrefs.badge) : true)
  const soundEnabled =
    notificationsEnabled && (notifPrefs?.sound !== undefined ? Boolean(notifPrefs.sound) : false)

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState(INITIAL_PAGINATION)

  const isMountedRef = useRef(true)
  const inFlightUnreadRef = useRef(false)
  const unreadAbortRef = useRef(null)
  const listAbortRef = useRef(null)
  const prevUnreadRef = useRef(null)

  const handleApiError = useCallback(
    (err) => {
      if (err?.status === 401) {
        expireSession(err.message || 'Your session expired. Please sign in again.')
      }
    },
    [expireSession]
  )

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated || inFlightUnreadRef.current) return null

    if (unreadAbortRef.current) {
      unreadAbortRef.current.abort()
    }

    const controller = new AbortController()
    unreadAbortRef.current = controller
    inFlightUnreadRef.current = true

    try {
      const payload = await getUnreadNotificationCountRequest({ signal: controller.signal })
      if (controller.signal.aborted || !isMountedRef.current) return null

      const nextCount = Number.isFinite(Number(payload?.unreadCount))
        ? Math.max(0, Number(payload.unreadCount))
        : 0
      if (
        soundEnabled &&
        prevUnreadRef.current !== null &&
        nextCount > prevUnreadRef.current
      ) {
        playNotificationChime()
      }
      prevUnreadRef.current = nextCount
      setUnreadCount(nextCount)
      return nextCount
    } catch (err) {
      if (err.name === 'AbortError' || controller.signal.aborted || !isMountedRef.current) {
        return null
      }
      handleApiError(err)
      return null
    } finally {
      inFlightUnreadRef.current = false
      if (unreadAbortRef.current === controller) {
        unreadAbortRef.current = null
      }
    }
  }, [isAuthenticated, soundEnabled, handleApiError])

  const fetchNotifications = useCallback(
    async ({ page = 1, limit = 15, append = false } = {}) => {
      if (!isAuthenticated) {
        setNotifications([])
        setUnreadCount(0)
        setError(null)
        setLoading(false)
        setLoadingMore(false)
        setPagination(INITIAL_PAGINATION)
        return []
      }

      if (listAbortRef.current) {
        listAbortRef.current.abort()
      }

      const controller = new AbortController()
      listAbortRef.current = controller

      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
      }
      setError(null)

      try {
        const payload = await getNotificationsRequest(
          { page, limit },
          { signal: controller.signal }
        )
        if (controller.signal.aborted || !isMountedRef.current) return []

        const items = Array.isArray(payload?.data) ? payload.data : []
        setNotifications((prev) => {
          if (!append) return items
          const seen = new Set(prev.map((n) => n.id))
          return [...prev, ...items.filter((n) => !seen.has(n.id))]
        })

        if (payload?.unreadCount !== undefined) {
          setUnreadCount(Math.max(0, Number(payload.unreadCount) || 0))
        }
        if (payload?.pagination) {
          setPagination(payload.pagination)
        }
        setError(null)
        return items
      } catch (err) {
        if (err.name === 'AbortError' || controller.signal.aborted || !isMountedRef.current) {
          return []
        }
        handleApiError(err)
        setError(err.message || 'Unable to load notifications.')
        return []
      } finally {
        if (listAbortRef.current === controller) {
          listAbortRef.current = null
        }
        if (isMountedRef.current) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [isAuthenticated, handleApiError]
  )

  const markAsRead = useCallback(
    async (notificationId) => {
      if (!isAuthenticated || !notificationId) return null

      try {
        const payload = await markNotificationReadRequest(notificationId)
        const updated = payload?.data
        setNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? updated || { ...n, isRead: true } : n))
        )
        if (payload?.unreadCount !== undefined) {
          setUnreadCount(Math.max(0, Number(payload.unreadCount) || 0))
        } else {
          setUnreadCount((prev) => Math.max(0, prev - 1))
        }
        return updated
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [isAuthenticated, handleApiError]
  )

  const markAllAsRead = useCallback(async () => {
    if (!isAuthenticated) return null

    try {
      const payload = await markAllNotificationsReadRequest()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
      return payload
    } catch (err) {
      handleApiError(err)
      throw err
    }
  }, [isAuthenticated, handleApiError])

  const deleteNotification = useCallback(
    async (notificationId) => {
      if (!isAuthenticated || !notificationId) return null

      try {
        const payload = await deleteNotificationRequest(notificationId)
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
        setPagination((prev) => ({
          ...prev,
          total: Math.max(0, (prev.total || 0) - 1),
        }))
        if (payload?.unreadCount !== undefined) {
          setUnreadCount(Math.max(0, Number(payload.unreadCount) || 0))
        }
        return payload
      } catch (err) {
        handleApiError(err)
        throw err
      }
    },
    [isAuthenticated, handleApiError]
  )

  const clearAllNotifications = useCallback(async () => {
    if (!isAuthenticated) return null

    try {
      const payload = await clearAllNotificationsRequest()
      setNotifications([])
      setUnreadCount(0)
      setPagination(INITIAL_PAGINATION)
      return payload
    } catch (err) {
      handleApiError(err)
      throw err
    }
  }, [isAuthenticated, handleApiError])

  // Track mount status
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (unreadAbortRef.current) unreadAbortRef.current.abort()
      if (listAbortRef.current) listAbortRef.current.abort()
    }
  }, [])

  // Periodic 30s unread-count polling while authenticated + dirty-event refresh
  useEffect(() => {
    if (!isAuthenticated) {
      if (unreadAbortRef.current) unreadAbortRef.current.abort()
      if (listAbortRef.current) listAbortRef.current.abort()
      inFlightUnreadRef.current = false
      prevUnreadRef.current = null
      const resetTimer = setTimeout(() => {
        setNotifications([])
        setUnreadCount(0)
        setError(null)
        setPagination(INITIAL_PAGINATION)
      }, 0)
      return () => clearTimeout(resetTimer)
    }

    const initTimer = setTimeout(() => {
      fetchUnreadCount()
    }, 0)

    const intervalId = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchUnreadCount()
      }
    }, POLL_INTERVAL_MS)

    const handleDirty = () => {
      fetchUnreadCount()
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchUnreadCount()
      }
    }
    window.addEventListener('matchday:notifications-dirty', handleDirty)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      clearTimeout(initTimer)
      clearInterval(intervalId)
      window.removeEventListener('matchday:notifications-dirty', handleDirty)
      document.removeEventListener('visibilitychange', handleVisibility)
      if (unreadAbortRef.current) {
        unreadAbortRef.current.abort()
      }
    }
  }, [isAuthenticated, fetchUnreadCount])

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        notificationsEnabled,
        badgeEnabled,
        soundEnabled,
        loading,
        loadingMore,
        error,
        pagination,
        fetchNotifications,
        fetchUnreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}
