import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { MatchContext } from './matchContextInstance'
import { useAuth } from './useAuth'
import { MOCK_MATCHES } from '../data/mockMatches'
import {
  getMatches,
  getNearbyMatchesRequest,
  getRecommendedMatchesRequest,
  getMatchById,
  getMyMatchesRequest,
  createMatchRequest,
  cancelMatchRequest,
  joinMatchRequest,
  leaveMatchRequest,
} from '../services/api'
import { normalizeMatches, normalizeMatch } from '../utils/matchMapper'

const INITIAL_FILTER = {
  location: 'All',
  date: 'All',
  format: 'All',
  skill: 'All',
  query: '',
}

const INITIAL_USER = {
  name: 'Alex Morgan',
  tag: '@alex_m10',
  city: 'Thane',
  preferredPosition: 'Midfielder',
  skillLevel: 'Intermediate',
  phone: '+91 98765 43210',
  bio: 'Passionate box-to-box midfielder looking for regular weeknight and weekend friendly turf matches in Thane & Mumbai.',
  matchesPlayed: 16,
  matchesOrganized: 3,
  rating: 4.8,
  notifications: true,
}

const DISCOVERY_PARAM_KEYS = [
  'location',
  'date',
  'dateFrom',
  'dateTo',
  'timeRange',
  'format',
  'skill',
  'position',
  'status',
  'availableOnly',
  'minSlots',
  'q',
  'sort',
  'lat',
  'lng',
  'radiusKm',
  'page',
  'limit',
]

const normalizeQueryParams = (params = {}) => {
  const clean = {}
  DISCOVERY_PARAM_KEYS.forEach((key) => {
    const val = params[key]
    if (val === undefined || val === null || val === false) return
    const str = String(val).trim()
    if (!str || str === 'All') return
    clean[key] = str
  })
  return clean
}

const INITIAL_PAGINATION = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 1,
  hasMore: false,
}

export const MatchProvider = ({ children }) => {
  const { user: authUser, isAuthenticated, getCurrentUser, expireSession } = useAuth()
  const currentUserId = authUser?.id || authUser?._id || ''
  const generalPrefs = authUser?.preferences?.general
  const formatOptions = useMemo(
    () => ({
      timeFormat: generalPrefs?.timeFormat || '12h',
      dateFormat: generalPrefs?.dateFormat || 'DD/MM/YYYY',
      timezone: generalPrefs?.timezone || 'Asia/Kolkata',
    }),
    [generalPrefs?.timeFormat, generalPrefs?.dateFormat, generalPrefs?.timezone]
  )

  // Real backend matches state (MongoDB)
  const [rawApiMatches, setRawApiMatches] = useState([])
  const [matchesPagination, setMatchesPagination] = useState(INITIAL_PAGINATION)
  const [matchesLoading, setMatchesLoading] = useState(true)
  const [matchesError, setMatchesError] = useState(null)

  const [rawNearbyMatches, setRawNearbyMatches] = useState([])
  const [nearbyMeta, setNearbyMeta] = useState({
    mode: 'upcoming_fallback',
    radiusKm: 15,
    fallbackCity: null,
    hasCoordinateMatches: false,
  })
  const [nearbyLoading, setNearbyLoading] = useState(false)
  const [nearbyError, setNearbyError] = useState(null)

  const [rawRecommendedMatches, setRawRecommendedMatches] = useState([])
  const [recommendedPersonalized, setRecommendedPersonalized] = useState(false)
  const [recommendedLoading, setRecommendedLoading] = useState(false)
  const [recommendedError, setRecommendedError] = useState(null)

  const [rawMyMatches, setRawMyMatches] = useState([])
  const [myMatchesLoading, setMyMatchesLoading] = useState(false)
  const [myMatchesError, setMyMatchesError] = useState(null)

  const apiMatches = useMemo(
    () => normalizeMatches(rawApiMatches, currentUserId, formatOptions),
    [rawApiMatches, currentUserId, formatOptions]
  )
  const nearbyMatches = useMemo(
    () => normalizeMatches(rawNearbyMatches, currentUserId, formatOptions),
    [rawNearbyMatches, currentUserId, formatOptions]
  )
  const recommendedMatches = useMemo(
    () => normalizeMatches(rawRecommendedMatches, currentUserId, formatOptions),
    [rawRecommendedMatches, currentUserId, formatOptions]
  )
  const myMatches = useMemo(
    () => normalizeMatches(rawMyMatches, currentUserId, formatOptions),
    [rawMyMatches, currentUserId, formatOptions]
  )

  const isMountedRef = useRef(true)
  const activeFetchControllerRef = useRef(null)
  const activeNearbyControllerRef = useRef(null)
  const activeRecommendedControllerRef = useRef(null)
  const inFlightQueryKeyRef = useRef(null)
  const lastCompletedQueryKeyRef = useRef(null)
  const lastParamsRef = useRef({})
  const inFlightMatchIdsRef = useRef(new Set())
  const [matchActionLoading, setMatchActionLoading] = useState(false)

  const fetchMatches = useCallback(async (params = {}, options = {}) => {
    const { force = false } = options
    const cleanParams = normalizeQueryParams(params)
    const queryKey = JSON.stringify(cleanParams)

    if (
      !force &&
      (lastCompletedQueryKeyRef.current === queryKey ||
        inFlightQueryKeyRef.current === queryKey)
    ) {
      return
    }

    if (activeFetchControllerRef.current) {
      activeFetchControllerRef.current.abort()
    }

    const controller = new AbortController()
    activeFetchControllerRef.current = controller
    inFlightQueryKeyRef.current = queryKey
    lastParamsRef.current = cleanParams

    setMatchesLoading(true)
    setMatchesError(null)

    try {
      const payload = await getMatches(cleanParams, { signal: controller.signal })
      if (controller.signal.aborted || !isMountedRef.current) return

      const docs = Array.isArray(payload?.data) ? payload.data : []
      setRawApiMatches(docs)
      if (payload?.pagination) {
        setMatchesPagination(payload.pagination)
      } else {
        setMatchesPagination({
          page: 1,
          limit: docs.length || 12,
          total: docs.length,
          totalPages: 1,
          hasMore: false,
        })
      }
      lastCompletedQueryKeyRef.current = queryKey
      setMatchesError(null)
      setMatchesLoading(false)
    } catch (err) {
      if (err.name === 'AbortError' || controller.signal.aborted || !isMountedRef.current) {
        return
      }
      lastCompletedQueryKeyRef.current = null
      setMatchesError(err.message || 'Unable to load matches from the server.')
      setMatchesLoading(false)
    } finally {
      if (activeFetchControllerRef.current === controller) {
        activeFetchControllerRef.current = null
        inFlightQueryKeyRef.current = null
      }
    }
  }, [])

  const refreshMatches = useCallback(
    (params) => {
      return fetchMatches(params !== undefined ? params : lastParamsRef.current, {
        force: true,
      })
    },
    [fetchMatches]
  )

  const fetchNearbyMatches = useCallback(async (params = {}) => {
    if (activeNearbyControllerRef.current) {
      activeNearbyControllerRef.current.abort()
    }
    const controller = new AbortController()
    activeNearbyControllerRef.current = controller
    setNearbyLoading(true)
    setNearbyError(null)

    try {
      const clean = {}
      ;['lat', 'lng', 'radiusKm', 'city', 'location', 'limit'].forEach((k) => {
        if (params[k] !== undefined && params[k] !== null && String(params[k]).trim() !== '') {
          clean[k] = String(params[k]).trim()
        }
      })
      const payload = await getNearbyMatchesRequest(clean, { signal: controller.signal })
      if (controller.signal.aborted || !isMountedRef.current) return null

      setRawNearbyMatches(Array.isArray(payload?.data) ? payload.data : [])
      setNearbyMeta({
        mode: payload?.mode || 'upcoming_fallback',
        radiusKm: payload?.radiusKm ?? 15,
        fallbackCity: payload?.fallbackCity || null,
        hasCoordinateMatches: Boolean(payload?.hasCoordinateMatches),
      })
      setNearbyLoading(false)
      return payload
    } catch (err) {
      if (err.name === 'AbortError' || controller.signal.aborted || !isMountedRef.current) {
        return null
      }
      setNearbyError(err.message || 'Unable to load nearby matches.')
      setNearbyLoading(false)
      return null
    } finally {
      if (activeNearbyControllerRef.current === controller) {
        activeNearbyControllerRef.current = null
      }
    }
  }, [])

  const fetchRecommendedMatches = useCallback(async (params = {}) => {
    if (activeRecommendedControllerRef.current) {
      activeRecommendedControllerRef.current.abort()
    }
    const controller = new AbortController()
    activeRecommendedControllerRef.current = controller
    setRecommendedLoading(true)
    setRecommendedError(null)

    try {
      const clean = {}
      ;['lat', 'lng', 'limit'].forEach((k) => {
        if (params[k] !== undefined && params[k] !== null && String(params[k]).trim() !== '') {
          clean[k] = String(params[k]).trim()
        }
      })
      const payload = await getRecommendedMatchesRequest(clean, { signal: controller.signal })
      if (controller.signal.aborted || !isMountedRef.current) return null

      setRawRecommendedMatches(Array.isArray(payload?.data) ? payload.data : [])
      setRecommendedPersonalized(Boolean(payload?.personalized))
      setRecommendedLoading(false)
      return payload
    } catch (err) {
      if (err.name === 'AbortError' || controller.signal.aborted || !isMountedRef.current) {
        return null
      }
      setRecommendedError(err.message || 'Unable to load recommended matches.')
      setRecommendedLoading(false)
      return null
    } finally {
      if (activeRecommendedControllerRef.current === controller) {
        activeRecommendedControllerRef.current = null
      }
    }
  }, [])

  const fetchMyMatches = useCallback(
    async (options = {}) => {
      if (!isAuthenticated) {
        setRawMyMatches([])
        setMyMatchesError(null)
        setMyMatchesLoading(false)
        return []
      }

      setMyMatchesLoading(true)
      setMyMatchesError(null)

      try {
        const payload = await getMyMatchesRequest(options)
        const docs = Array.isArray(payload?.data) ? payload.data : []
        if (isMountedRef.current) {
          setRawMyMatches(docs)
          setMyMatchesError(null)
          setMyMatchesLoading(false)
        }
        return docs
      } catch (err) {
        if (err.name === 'AbortError' || !isMountedRef.current) return []
        if (err.status === 401) {
          expireSession(err.message || 'Your session expired. Please sign in again.')
        }
        setMyMatchesError(err.message || 'Unable to load your matches from the server.')
        setMyMatchesLoading(false)
        return []
      }
    },
    [isAuthenticated, expireSession]
  )

  const fetchMatchById = useCallback(
    async (id, options = {}) => {
      const payload = await getMatchById(id, options)
      return normalizeMatch(payload?.data, currentUserId, formatOptions)
    },
    [currentUserId, formatOptions]
  )

  // Fetch initial matches when application initializes
  useEffect(() => {
    isMountedRef.current = true
    const initTimer = setTimeout(() => {
      fetchMatches({})
    }, 0)

    return () => {
      clearTimeout(initTimer)
      isMountedRef.current = false
      if (activeFetchControllerRef.current) {
        activeFetchControllerRef.current.abort()
        activeFetchControllerRef.current = null
      }
      inFlightQueryKeyRef.current = null
    }
  }, [fetchMatches])

  // Keep My Matches synced with authenticated session
  useEffect(() => {
    const syncTimer = setTimeout(() => {
      if (isAuthenticated && currentUserId) {
        fetchMyMatches()
      } else {
        setRawMyMatches([])
        setMyMatchesError(null)
        setMyMatchesLoading(false)
      }
    }, 0)

    return () => clearTimeout(syncTimer)
  }, [isAuthenticated, currentUserId, fetchMyMatches])

  // Local mock match state retained strictly for Calendar page
  const [matches, setMatches] = useState(() => {
    try {
      const saved = localStorage.getItem('matchday_matches')
      return saved ? JSON.parse(saved) : MOCK_MATCHES
    } catch {
      return MOCK_MATCHES
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('matchday_matches', JSON.stringify(matches))
    } catch (err) {
      console.warn('Storage save error:', err)
    }
  }, [matches])

  // Fallback mock user for Calendar when unauthenticated;
  // authenticated user from AuthContext takes precedence.
  const [mockUser, setMockUser] = useState(() => {
    try {
      const saved = localStorage.getItem('matchday_user')
      return saved ? JSON.parse(saved) : INITIAL_USER
    } catch {
      return INITIAL_USER
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('matchday_user', JSON.stringify(mockUser))
    } catch (err) {
      console.warn('Storage save error:', err)
    }
  }, [mockUser])

  const user = authUser || mockUser

  // Lightweight Toast System
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => {
      setToast(null)
    }, 3200)
  }, [])

  const resetToDemoData = () => {
    try {
      localStorage.removeItem('matchday_matches')
      localStorage.removeItem('matchday_user')
    } catch (err) {
      console.warn('Storage reset error:', err)
    }
    setMatches(MOCK_MATCHES)
    setMockUser(INITIAL_USER)
    showToast('Platform reset to initial demo data', 'info')
  }

  const [filter, setFilter] = useState(INITIAL_FILTER)
  const [selectedMatch, setSelectedMatch] = useState(null)

  const resetFilters = () => {
    setFilter(INITIAL_FILTER)
  }

  const toggleJoinMatch = (matchId) => {
    let actionTaken = null
    let targetMatchTitle = ''

    setMatches((prev) =>
      prev.map((match) => {
        if (match.id !== matchId) return match

        targetMatchTitle = match.title

        // Organizer cannot register as ordinary player in their own match
        if (match.isOrganized) return match

        const isCurrentlyJoined = match.isJoined

        if (isCurrentlyJoined) {
          // Leave match
          actionTaken = 'leave'
          const newRegistered = Math.max(0, match.registeredPlayers - 1)
          const updatedPlayers = (match.players || []).filter(
            (p) => p.name !== 'You' && p.name !== user.name
          )
          return {
            ...match,
            isJoined: false,
            registeredPlayers: newRegistered,
            availableSlots: match.totalCapacity - newRegistered,
            players: updatedPlayers,
          }
        } else {
          // Join match (only if slots available)
          if (match.availableSlots <= 0) return match
          actionTaken = 'join'

          const newRegistered = match.registeredPlayers + 1
          const updatedPlayers = [
            ...(match.players || []),
            {
              id: `user_${Date.now()}`,
              name: 'You',
              position: user.preferredPosition,
              number: 10,
            },
          ]
          return {
            ...match,
            isJoined: true,
            registeredPlayers: newRegistered,
            availableSlots: Math.max(0, match.totalCapacity - newRegistered),
            players: updatedPlayers,
          }
        }
      })
    )

    if (actionTaken === 'join') {
      showToast(`Reserved slot for ${targetMatchTitle}!`, 'success')
    } else if (actionTaken === 'leave') {
      showToast(`Left ${targetMatchTitle}. Slot opened up.`, 'info')
    }

    // Keep selectedMatch in sync if modal is open
    setSelectedMatch((prev) => {
      if (!prev || prev.id !== matchId) return prev
      if (prev.isOrganized) return prev

      const isCurrentlyJoined = prev.isJoined
      if (isCurrentlyJoined) {
        const newRegistered = Math.max(0, prev.registeredPlayers - 1)
        return {
          ...prev,
          isJoined: false,
          registeredPlayers: newRegistered,
          availableSlots: prev.totalCapacity - newRegistered,
          players: (prev.players || []).filter((p) => p.name !== 'You' && p.name !== user.name),
        }
      } else {
        if (prev.availableSlots <= 0) return prev
        const newRegistered = prev.registeredPlayers + 1
        return {
          ...prev,
          isJoined: true,
          registeredPlayers: newRegistered,
          availableSlots: Math.max(0, prev.totalCapacity - newRegistered),
          players: [
            ...(prev.players || []),
            {
              id: `user_${Date.now()}`,
              name: 'You',
              position: user.preferredPosition,
              number: 10,
            },
          ],
        }
      }
    })
  }

  const createMatch = useCallback(
    async (matchPayload) => {
      try {
        const response = await createMatchRequest(matchPayload)
        const rawCreated = response?.data
        const created = normalizeMatch(rawCreated, currentUserId, formatOptions)

        lastCompletedQueryKeyRef.current = null
        if (rawCreated && created) {
          setRawApiMatches((prev) => {
            const withoutDup = prev.filter((m) => (m.id || m._id) !== created.id)
            return [rawCreated, ...withoutDup]
          })
          setRawMyMatches((prev) => {
            const withoutDup = prev.filter((m) => (m.id || m._id) !== created.id)
            return [rawCreated, ...withoutDup]
          })
        }

        // Refresh authoritative MongoDB list and authenticated user hosted count
        await refreshMatches({})
        getCurrentUser().catch(() => {})

        showToast(`Match "${created?.title || matchPayload.title}" published!`, 'success')
        return created
      } catch (err) {
        if (err.status === 401) {
          expireSession(err.message || 'Your session expired. Please sign in again.')
        }
        throw err
      }
    },
    [currentUserId, formatOptions, refreshMatches, getCurrentUser, expireSession, showToast]
  )

  const mutateMatchParticipation = useCallback(
    async (matchId, action) => {
      if (!matchId || inFlightMatchIdsRef.current.has(matchId)) {
        return null
      }

      inFlightMatchIdsRef.current.add(matchId)
      setMatchActionLoading(true)

      try {
        const response =
          action === 'join'
            ? await joinMatchRequest(matchId)
            : await leaveMatchRequest(matchId)

        const rawUpdated = response?.data
        const normalized = normalizeMatch(rawUpdated, currentUserId, formatOptions)

        if (rawUpdated && normalized) {
          setRawApiMatches((prev) =>
            prev.map((m) => ((m.id || m._id) === normalized.id ? rawUpdated : m))
          )
          setRawMyMatches((prev) => {
            const filtered = prev.filter((m) => (m.id || m._id) !== normalized.id)
            if (normalized.isJoined || normalized.isOrganized) {
              return [rawUpdated, ...filtered]
            }
            return filtered
          })
          setSelectedMatch((prev) => (prev?.id === normalized.id ? normalized : prev))
        }

        getCurrentUser().catch(() => {})
        window.dispatchEvent(new CustomEvent('matchday:notifications-dirty'))

        if (action === 'join') {
          showToast(`Reserved slot for ${normalized?.title || 'match'}!`, 'success')
        } else {
          showToast(`Left ${normalized?.title || 'match'}. Slot opened up.`, 'info')
        }

        return normalized
      } catch (err) {
        if (err.status === 401) {
          expireSession(err.message || 'Your session expired. Please sign in again.')
        }
        throw err
      } finally {
        inFlightMatchIdsRef.current.delete(matchId)
        if (isMountedRef.current) {
          setMatchActionLoading(inFlightMatchIdsRef.current.size > 0)
        }
      }
    },
    [currentUserId, formatOptions, getCurrentUser, expireSession, showToast]
  )

  const joinMatch = useCallback(
    (matchId) => mutateMatchParticipation(matchId, 'join'),
    [mutateMatchParticipation]
  )

  const leaveMatch = useCallback(
    (matchId) => mutateMatchParticipation(matchId, 'leave'),
    [mutateMatchParticipation]
  )

  const cancelApiMatch = useCallback(
    async (matchId) => {
      if (!matchId || inFlightMatchIdsRef.current.has(matchId)) return null
      inFlightMatchIdsRef.current.add(matchId)
      setMatchActionLoading(true)

      try {
        const response = await cancelMatchRequest(matchId)
        const rawUpdated = response?.data
        const normalized = normalizeMatch(rawUpdated, currentUserId, formatOptions)

        if (rawUpdated && normalized) {
          setRawApiMatches((prev) =>
            prev.map((m) => ((m.id || m._id) === normalized.id ? rawUpdated : m))
          )
          setRawMyMatches((prev) =>
            prev.map((m) => ((m.id || m._id) === normalized.id ? rawUpdated : m))
          )
          setSelectedMatch((prev) => (prev?.id === normalized.id ? normalized : prev))
        }

        window.dispatchEvent(new CustomEvent('matchday:notifications-dirty'))
        showToast(`Match "${normalized?.title || 'match'}" cancelled.`, 'info')
        return normalized
      } catch (err) {
        if (err.status === 401) {
          expireSession(err.message || 'Your session expired. Please sign in again.')
        }
        throw err
      } finally {
        inFlightMatchIdsRef.current.delete(matchId)
        if (isMountedRef.current) {
          setMatchActionLoading(inFlightMatchIdsRef.current.size > 0)
        }
      }
    },
    [currentUserId, formatOptions, expireSession, showToast]
  )

  const cancelMatch = (matchId) => {
    setMatches((prev) => prev.filter((m) => m.id !== matchId))
    if (selectedMatch?.id === matchId) {
      setSelectedMatch(null)
    }
    showToast('Match cancelled and removed.', 'info')
  }

  const updateUser = (updatedData) => {
    if (authUser) return
    setMockUser((prev) => ({ ...prev, ...updatedData }))
    showToast('Profile updated successfully!', 'success')
  }

  return (
    <MatchContext.Provider
      value={{
        apiMatches,
        matchesPagination,
        matchesLoading,
        matchesError,
        fetchMatches,
        refreshMatches,
        nearbyMatches,
        nearbyMeta,
        nearbyLoading,
        nearbyError,
        fetchNearbyMatches,
        recommendedMatches,
        recommendedPersonalized,
        recommendedLoading,
        recommendedError,
        fetchRecommendedMatches,
        fetchMatchById,
        myMatches,
        myMatchesLoading,
        myMatchesError,
        fetchMyMatches,
        joinMatch,
        leaveMatch,
        cancelApiMatch,
        matchActionLoading,
        matches,
        user,
        filter,
        setFilter,
        setSearchFilter: setFilter,
        resetFilters,
        selectedMatch,
        setSelectedMatch,
        toggleJoinMatch,
        createMatch,
        cancelMatch,
        updateUser,
        toast,
        setToast,
        showToast,
        resetToDemoData,
      }}
    >
      {children}
    </MatchContext.Provider>
  )
}
