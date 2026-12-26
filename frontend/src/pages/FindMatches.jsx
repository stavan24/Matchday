import { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilSearch,
  cilX,
  cilLocationPin,
  cilCalendar,
  cilFootball,
  cilChart,
  cilFilter,
  cilWarning,
  cilReload,
  cilClock,
  cilUser,
  cilOptions,
  cilSortAscending,
  cilCompass,
} from '@coreui/icons'
import { useMatches } from '../context/useMatches'
import { useAuth } from '../context/useAuth'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import Seo from '../components/seo/Seo'
import { PUBLIC_CITY_LIST, buildWebPageSchema } from '../utils/seoConfig'
import '../components/matches/matches.css'

const LOCATIONS = ['All', 'Thane', 'Mumbai', 'Navi Mumbai']
const DATES = ['All', 'Today', 'Tomorrow', 'This Weekend', 'Next 7 Days']
const FORMATS = ['All', '5v5', '7v7', '11v11']
const SKILLS = ['All', 'Beginner', 'Intermediate', 'Advanced']
const POSITIONS = ['All', 'Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const TIME_RANGES = [
  { value: 'All', label: 'Any Time of Day' },
  { value: 'morning', label: 'Morning (5 AM – 12 PM)' },
  { value: 'afternoon', label: 'Afternoon (12 PM – 5 PM)' },
  { value: 'evening', label: 'Evening (5 PM – 9 PM)' },
  { value: 'night', label: 'Night (9 PM – 5 AM)' },
]
const STATUS_OPTIONS = [
  { value: 'upcoming', label: 'Upcoming Only' },
  { value: 'All', label: 'All Statuses' },
  { value: 'past', label: 'Past' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]
const SORT_OPTIONS = [
  { value: 'soonest', label: 'Soonest Kickoff' },
  { value: 'newest', label: 'Newest Listed' },
  { value: 'slots', label: 'Most Available Slots' },
  { value: 'nearest', label: 'Nearest First (Location Required)' },
]
const RADIUS_OPTIONS = [5, 10, 15, 25, 50]
const PAGE_LIMIT = 9

const MatchSkeletonGrid = ({ count = 6 }) => (
  <div className="matches-grid" aria-busy="true" aria-label="Loading matches">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="match-card match-card-skeleton">
        <div className="skeleton-pill" />
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-line skeleton-sub" />
        <div className="skeleton-line skeleton-meta" />
        <div className="skeleton-btn" />
      </div>
    ))}
  </div>
)

const FindMatches = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { isAuthenticated, user: authUser } = useAuth()
  const {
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
    joinMatch,
    leaveMatch,
    matchActionLoading,
  } = useMatches()

  const [actionError, setActionError] = useState(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const appliedDefaultPrefsRef = useRef(false)
  const savedMatchPrefs = authUser?.preferences?.matchPreferences

  // Ephemeral opt-in browser coordinates (never persisted to backend/storage/URL)
  const [userCoords, setUserCoords] = useState(null)
  const [geoStatus, setGeoStatus] = useState('idle') // 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported'
  const [geoError, setGeoError] = useState('')
  const [radiusKm, setRadiusKm] = useState(15)

  // Read URL filter state
  const locationFilter = searchParams.get('location') || 'All'
  const dateFilter = searchParams.get('date') || 'All'
  const dateFromParam = searchParams.get('dateFrom') || ''
  const dateToParam = searchParams.get('dateTo') || ''
  const timeRangeFilter = searchParams.get('timeRange') || 'All'
  const formatFilter = searchParams.get('format') || 'All'
  const skillFilter = searchParams.get('skill') || 'All'
  const positionFilter = searchParams.get('position') || 'All'
  const statusFilter = searchParams.get('status') || 'upcoming'
  const availableOnly = searchParams.get('availableOnly') === 'true'
  const minSlotsFilter = searchParams.get('minSlots') || ''
  const sortParam = searchParams.get('sort') || 'soonest'
  const queryParam = searchParams.get('q') || ''
  const matchIdParam = searchParams.get('matchId') || ''
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)

  const hasAdvancedValues = Boolean(
    dateFromParam ||
      dateToParam ||
      timeRangeFilter !== 'All' ||
      positionFilter !== 'All' ||
      statusFilter !== 'upcoming' ||
      availableOnly ||
      minSlotsFilter
  )

  const [showAdvanced, setShowAdvanced] = useState(hasAdvancedValues)
  const [searchDraft, setSearchDraft] = useState(queryParam)
  const [syncedQueryParam, setSyncedQueryParam] = useState(queryParam)

  // Synchronize search input cleanly when URL q changes externally (Reset / Navbar search)
  if (queryParam !== syncedQueryParam) {
    setSyncedQueryParam(queryParam)
    setSearchDraft(queryParam)
  }

  // Debounce search query updates to URL searchParams
  useEffect(() => {
    if (searchDraft === queryParam) return undefined
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams)
      if (searchDraft.trim()) {
        next.set('q', searchDraft.trim())
      } else {
        next.delete('q')
      }
      next.delete('page')
      setSearchParams(next, { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [searchDraft, queryParam, searchParams, setSearchParams])

  // Auto-apply saved match preference defaults on initial visit when enabled
  useEffect(() => {
    if (
      appliedDefaultPrefsRef.current ||
      !isAuthenticated ||
      !savedMatchPrefs?.applyDefaultFilters ||
      searchParams.toString() !== ''
    ) {
      return
    }
    appliedDefaultPrefsRef.current = true
    const nextParams = new URLSearchParams()
    if (savedMatchPrefs.city) nextParams.set('location', savedMatchPrefs.city)
    if (savedMatchPrefs.preferredFormat) nextParams.set('format', savedMatchPrefs.preferredFormat)
    if (savedMatchPrefs.skillLevel) nextParams.set('skill', savedMatchPrefs.skillLevel)
    if (savedMatchPrefs.preferredPosition) nextParams.set('position', savedMatchPrefs.preferredPosition)
    if (nextParams.toString()) {
      setSearchParams(nextParams, { replace: true })
    }
  }, [isAuthenticated, savedMatchPrefs, searchParams, setSearchParams])

  // Modal detail state fetched via GET /api/matches/:id
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const activeMatchId = selectedMatchId || matchIdParam
  const [detailState, setDetailState] = useState({
    id: '',
    match: null,
    loading: false,
    error: null,
  })

  const buildMainQueryParams = useCallback(() => {
    const effectiveSort =
      sortParam === 'nearest' && !userCoords ? 'soonest' : sortParam
    return {
      location: locationFilter,
      date: dateFilter,
      dateFrom: dateFromParam,
      dateTo: dateToParam,
      timeRange: timeRangeFilter,
      format: formatFilter,
      skill: skillFilter,
      position: positionFilter,
      status: statusFilter,
      availableOnly: availableOnly ? 'true' : undefined,
      minSlots: minSlotsFilter,
      q: queryParam,
      sort: effectiveSort,
      lat: userCoords ? userCoords.lat : undefined,
      lng: userCoords ? userCoords.lng : undefined,
      radiusKm: userCoords && effectiveSort === 'nearest' ? radiusKm : undefined,
      page: pageParam,
      limit: PAGE_LIMIT,
    }
  }, [
    locationFilter,
    dateFilter,
    dateFromParam,
    dateToParam,
    timeRangeFilter,
    formatFilter,
    skillFilter,
    positionFilter,
    statusFilter,
    availableOnly,
    minSlotsFilter,
    queryParam,
    sortParam,
    userCoords,
    radiusKm,
    pageParam,
  ])

  // Fetch filtered & sorted paginated matches from MongoDB
  useEffect(() => {
    fetchMatches(buildMainQueryParams())
  }, [buildMainQueryParams, fetchMatches])

  // Fetch Nearby section (coordinate radius when granted, else safe city fallback)
  useEffect(() => {
    fetchNearbyMatches({
      lat: userCoords?.lat,
      lng: userCoords?.lng,
      radiusKm,
      city: locationFilter !== 'All' ? locationFilter : savedMatchPrefs?.city || authUser?.city,
      limit: 3,
    })
  }, [
    fetchNearbyMatches,
    userCoords,
    radiusKm,
    locationFilter,
    savedMatchPrefs?.city,
    authUser?.city,
  ])

  // Fetch Smart Personalized Recommendations for authenticated players
  useEffect(() => {
    if (!isAuthenticated) return
    fetchRecommendedMatches({
      lat: userCoords?.lat,
      lng: userCoords?.lng,
      limit: 3,
    })
  }, [isAuthenticated, userCoords, fetchRecommendedMatches])

  const loadMatchDetail = useCallback(
    (id, signal) => {
      if (!id) return
      Promise.resolve()
        .then(() => {
          if (signal?.aborted) return null
          setDetailState({ id, match: null, loading: true, error: null })
          return fetchMatchById(id, { signal })
        })
        .then((loadedMatch) => {
          if (!loadedMatch || signal?.aborted) return
          setDetailState({ id, match: loadedMatch, loading: false, error: null })
        })
        .catch((err) => {
          if (err.name === 'AbortError' || signal?.aborted) return
          setDetailState({
            id,
            match: null,
            loading: false,
            error: err.message || 'Unable to load match details.',
          })
        })
    },
    [fetchMatchById]
  )

  useEffect(() => {
    if (!activeMatchId) return undefined
    const controller = new AbortController()
    loadMatchDetail(activeMatchId, controller.signal)
    return () => controller.abort()
  }, [activeMatchId, loadMatchDetail])

  const updateParam = (field, value, defaultValue = 'All') => {
    const newParams = new URLSearchParams(searchParams)
    if (value === undefined || value === null || value === '' || value === false || value === defaultValue) {
      newParams.delete(field)
    } else {
      newParams.set(field, String(value))
    }
    if (field !== 'page') {
      newParams.delete('page')
    }
    setSearchParams(newParams, { replace: true })
  }

  const handleClearFilters = () => {
    setSearchDraft('')
    const newParams = new URLSearchParams()
    if (matchIdParam) newParams.set('matchId', matchIdParam)
    setSearchParams(newParams, { replace: true })
  }

  const handleApplySavedPreferences = () => {
    if (!savedMatchPrefs) return
    const nextParams = new URLSearchParams()
    if (savedMatchPrefs.city) nextParams.set('location', savedMatchPrefs.city)
    if (savedMatchPrefs.preferredFormat) nextParams.set('format', savedMatchPrefs.preferredFormat)
    if (savedMatchPrefs.skillLevel) nextParams.set('skill', savedMatchPrefs.skillLevel)
    if (savedMatchPrefs.preferredPosition) nextParams.set('position', savedMatchPrefs.preferredPosition)
    if (matchIdParam) nextParams.set('matchId', matchIdParam)
    setSearchParams(nextParams, { replace: true })
  }

  const handleRequestLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('unsupported')
      setGeoError('Browser geolocation is unavailable. Showing matches by city instead.')
      return
    }
    setGeoStatus('requesting')
    setGeoError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        })
        setGeoStatus('granted')
        setGeoError('')
      },
      () => {
        setGeoStatus('denied')
        setGeoError('Location permission declined. Using city-based fallback without distances.')
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 180000 }
    )
  }

  const handleClearLocation = () => {
    setUserCoords(null)
    setGeoStatus('idle')
    setGeoError('')
    if (sortParam === 'nearest') {
      updateParam('sort', 'soonest', 'soonest')
    }
  }

  const handleSelectMatch = (match) => {
    if (!match?.id) return
    setActionError(null)
    setSelectedMatchId(match.id)
  }

  const handleCloseModal = () => {
    setActionError(null)
    setSelectedMatchId('')
    setDetailState({ id: '', match: null, loading: false, error: null })
    if (matchIdParam) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('matchId')
      setSearchParams(newParams, { replace: true })
    }
  }

  const handleToggleJoin = async (matchId) => {
    if (!isAuthenticated || !matchId) return
    setActionError(null)

    const targetMatch =
      (detailState.id === matchId && detailState.match) ||
      apiMatches.find((m) => m.id === matchId) ||
      nearbyMatches.find((m) => m.id === matchId) ||
      recommendedMatches.find((m) => m.id === matchId)

    try {
      const updatedMatch = targetMatch?.isJoined
        ? await leaveMatch(matchId)
        : await joinMatch(matchId)

      if (updatedMatch) {
        setDetailState((prev) =>
          prev.id === matchId ? { ...prev, match: updatedMatch, error: null } : prev
        )
        fetchNearbyMatches({
          lat: userCoords?.lat,
          lng: userCoords?.lng,
          radiusKm,
          city: locationFilter !== 'All' ? locationFilter : savedMatchPrefs?.city || authUser?.city,
          limit: 3,
        })
        fetchRecommendedMatches({
          lat: userCoords?.lat,
          lng: userCoords?.lng,
          limit: 3,
        })
      }
    } catch (err) {
      setActionError(err.message || 'Unable to update match registration.')
    }
  }

  const hasActiveFilters =
    locationFilter !== 'All' ||
    dateFilter !== 'All' ||
    Boolean(dateFromParam) ||
    Boolean(dateToParam) ||
    timeRangeFilter !== 'All' ||
    formatFilter !== 'All' ||
    skillFilter !== 'All' ||
    positionFilter !== 'All' ||
    statusFilter !== 'upcoming' ||
    availableOnly ||
    Boolean(minSlotsFilter) ||
    sortParam !== 'soonest' ||
    queryParam.trim() !== ''

  const modalVisible = Boolean(activeMatchId)
  const isCurrentDetail = detailState.id === activeMatchId
  const seoTitle =
    locationFilter && locationFilter !== 'All'
      ? `Find Football Matches in ${locationFilter} | MatchDay`
      : 'Find Local Football Matches Near You | MatchDay'
  const seoDescription =
    locationFilter && locationFilter !== 'All'
      ? `Browse upcoming 5v5, 7v7, and 11v11 football matches in ${locationFilter}. Filter by skill level, kickoff time, and open slots on MatchDay.`
      : 'Find football matches near you across Thane, Mumbai, and Navi Mumbai. Filter open 5v5, 7v7, and 11v11 games by time, skill level, and position.'

  return (
    <div className="find-matches-page">
      <Seo
        title={seoTitle}
        description={seoDescription}
        canonicalPath="/find-matches"
        jsonLd={buildWebPageSchema({
          name: seoTitle,
          description: seoDescription,
          path: '/find-matches',
          type: 'CollectionPage',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Find Matches', path: '/find-matches' },
          ],
        })}
      />
      {/* HEADER SECTION */}
      <div className="discovery-header-row">
        <div>
          <h1 className="discovery-title">Discover Matches</h1>
          <p className="discovery-subtitle">
            Search upcoming turf games across Thane, Mumbai &amp; Navi Mumbai with smart squad matching.
          </p>
        </div>

        <div className="discovery-header-actions">
          {isAuthenticated && savedMatchPrefs && (
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={handleApplySavedPreferences}
              title="Apply your saved Match Preferences to filters"
            >
              Use My Preferences
            </button>
          )}

          {userCoords ? (
            <button
              type="button"
              className="btn-location-active"
              onClick={handleClearLocation}
              title="Location active for nearby search; click to clear"
            >
              <CIcon icon={cilCompass} style={{ width: '14px', height: '14px' }} />
              <span>Location Shared ×</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={handleRequestLocation}
              disabled={geoStatus === 'requesting'}
              title="Optionally share browser location to sort matches by distance"
            >
              <CIcon icon={cilCompass} style={{ width: '14px', height: '14px' }} />
              <span>{geoStatus === 'requesting' ? 'Locating...' : 'Near My Location'}</span>
            </button>
          )}
        </div>
      </div>

      {geoError && (
        <div className="discovery-geo-notice" role="status">
          <span>{geoError}</span>
        </div>
      )}

      {/* SECTION A: SMART PERSONALIZED RECOMMENDATIONS */}
      {isAuthenticated && (
        <section className="discovery-highlight-section" aria-label="Recommended Matches">
          <div className="discovery-section-head">
            <div>
              <h2 className="discovery-section-title">Recommended for You</h2>
              <p className="discovery-section-sub">
                Open upcoming games ranked using your city, skill level, format, and position preferences.
              </p>
            </div>
          </div>

          {recommendedLoading ? (
            <MatchSkeletonGrid count={3} />
          ) : recommendedError ? (
            <div className="discovery-inline-note">{recommendedError}</div>
          ) : recommendedPersonalized && recommendedMatches.length > 0 ? (
            <div className="matches-grid matches-grid-swipe-mobile">
              {recommendedMatches.map((match) => (
                <MatchCard
                  key={`rec-${match.id}`}
                  match={match}
                  variant="compact"
                  showReasons
                  onSelect={handleSelectMatch}
                  onToggleJoin={handleToggleJoin}
                  isActionLoading={matchActionLoading}
                />
              ))}
            </div>
          ) : (
            <div className="discovery-inline-note">
              No additional open matches matched your preferences right now. Update your Match Preferences in Settings or explore all upcoming matches below.
            </div>
          )}
        </section>
      )}

      {/* SECTION B: NEARBY MATCHES WITH OPTIONAL RADIUS & SAFE CITY FALLBACK */}
      <section className="discovery-highlight-section" aria-label="Nearby Matches">
        <div className="discovery-section-head">
          <div>
            <h2 className="discovery-section-title">
              {userCoords && nearbyMeta.mode === 'geospatial'
                ? `Nearby Matches (Within ${nearbyMeta.radiusKm} km)`
                : nearbyMeta.fallbackCity
                  ? `Open Matches in ${nearbyMeta.fallbackCity}`
                  : 'Upcoming Open Matches Nearby'}
            </h2>
            <p className="discovery-section-sub">
              {userCoords && nearbyMeta.mode === 'geospatial'
                ? 'Sorted by straight-line distance from your optional location pin.'
                : userCoords && !nearbyMeta.hasCoordinateMatches
                  ? `No coordinate-tagged venues found within ${nearbyMeta.radiusKm} km — showing ${nearbyMeta.fallbackCity || 'upcoming'} matches instead.`
                  : 'Optional location sharing is off. Distances appear only when both your location and venue coordinates are available.'}
            </p>
          </div>

          <div className="nearby-controls-bar">
            {userCoords && (
              <label className="nearby-radius-select-wrap">
                <span>Radius</span>
                <select
                  className="custom-filter-select compact"
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                  aria-label="Search radius in kilometers"
                >
                  {RADIUS_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r} km
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        {nearbyLoading ? (
          <MatchSkeletonGrid count={3} />
        ) : nearbyError ? (
          <div className="discovery-inline-note">{nearbyError}</div>
        ) : nearbyMatches.length > 0 ? (
          <div className="matches-grid matches-grid-swipe-mobile">
            {nearbyMatches.map((match) => (
              <MatchCard
                key={`near-${match.id}`}
                match={match}
                variant="compact"
                onSelect={handleSelectMatch}
                onToggleJoin={handleToggleJoin}
                isActionLoading={matchActionLoading}
              />
            ))}
          </div>
        ) : (
          <div className="discovery-inline-note">
            No open upcoming matches found for this area yet.
          </div>
        )}
      </section>

      {/* MOBILE COMPACT SEARCH, QUICK CHIPS & FILTER SHEET TRIGGER (<= 768px) */}
      <div className="mobile-explore-bar">
        <div className="mobile-explore-search-row">
          <div className="search-field-box">
            <CIcon icon={cilSearch} className="search-field-icon" />
            <input
              type="text"
              className="search-field-input"
              placeholder="Search matches, venues..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              aria-label="Search matches mobile"
            />
            {searchDraft && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setSearchDraft('')
                  updateParam('q', '', '')
                }}
                aria-label="Clear search"
              >
                <CIcon icon={cilX} />
              </button>
            )}
          </div>

          <button
            type="button"
            className={`mobile-filters-trigger ${hasActiveFilters ? 'has-active' : ''}`}
            onClick={() => setMobileFiltersOpen(true)}
          >
            <CIcon icon={cilOptions} style={{ width: '16px', height: '16px' }} />
            <span>Filters</span>
          </button>
        </div>

        <div className="mobile-chips-scroller" aria-label="Quick match filters">
          <button
            type="button"
            className={`mobile-explore-chip ${dateFilter === 'Today' ? 'is-active' : ''}`}
            onClick={() => updateParam('date', dateFilter === 'Today' ? 'All' : 'Today', 'All')}
          >
            Today
          </button>
          <button
            type="button"
            className={`mobile-explore-chip ${dateFilter === 'Tomorrow' ? 'is-active' : ''}`}
            onClick={() => updateParam('date', dateFilter === 'Tomorrow' ? 'All' : 'Tomorrow', 'All')}
          >
            Tomorrow
          </button>
          <button
            type="button"
            className={`mobile-explore-chip ${formatFilter === '5v5' ? 'is-active' : ''}`}
            onClick={() => updateParam('format', formatFilter === '5v5' ? 'All' : '5v5', 'All')}
          >
            5v5
          </button>
          <button
            type="button"
            className={`mobile-explore-chip ${formatFilter === '7v7' ? 'is-active' : ''}`}
            onClick={() => updateParam('format', formatFilter === '7v7' ? 'All' : '7v7', 'All')}
          >
            7v7
          </button>
          <button
            type="button"
            className={`mobile-explore-chip ${minSlotsFilter === '1' || availableOnly ? 'is-active' : ''}`}
            onClick={() => {
              const next = new URLSearchParams(searchParams)
              next.delete('availableOnly')
              if (minSlotsFilter === '1' || availableOnly) {
                next.delete('minSlots')
              } else {
                next.set('minSlots', '1')
              }
              next.delete('page')
              setSearchParams(next, { replace: true })
            }}
          >
            Open Spots
          </button>
          {LOCATIONS.filter((l) => l !== 'All').map((loc) => (
            <button
              key={loc}
              type="button"
              className={`mobile-explore-chip ${locationFilter === loc ? 'is-active' : ''}`}
              onClick={() => updateParam('location', locationFilter === loc ? 'All' : loc, 'All')}
            >
              {loc}
            </button>
          ))}
        </div>
      </div>

      {/* FILTER & SEARCH BAR CONTAINER (Desktop Inline / Mobile Filter Bottom Sheet) */}
      <div
        className={`discovery-filters-container ${
          mobileFiltersOpen ? 'mobile-sheet-open' : 'mobile-sheet-closed'
        }`}
      >
        <div className="mobile-sheet-header-bar">
          <div className="bottom-sheet-handle" aria-hidden="true" />
          <div className="mobile-sheet-title-row">
            <h2>Filter Matches</h2>
            <button
              type="button"
              className="match-modal-close-btn"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Close filters"
            >
              <CIcon icon={cilX} />
            </button>
          </div>
        </div>
        {/* TOP ROW: SEARCH + SORT + ADVANCED TOGGLE */}
        <div className="discovery-search-sort-row">
          <div className="search-field-box">
            <CIcon icon={cilSearch} className="search-field-icon" />
            <input
              type="text"
              className="search-field-input"
              placeholder="Search by match title, venue, address, or description..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              aria-label="Search matches"
            />
            {searchDraft && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setSearchDraft('')
                  updateParam('q', '', '')
                }}
                title="Clear search text"
              >
                <CIcon icon={cilX} />
              </button>
            )}
          </div>

          <div className="sort-field-wrap">
            <label className="filter-group-label" htmlFor="fm-sort">
              <CIcon icon={cilSortAscending} className="filter-label-icon" />
              Sort By
            </label>
            <select
              id="fm-sort"
              className="custom-filter-select"
              value={sortParam}
              onChange={(e) => {
                const val = e.target.value
                if (val === 'nearest' && !userCoords) {
                  handleRequestLocation()
                }
                updateParam('sort', val, 'soonest')
              }}
            >
              {SORT_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.value === 'nearest' && !userCoords}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className={`btn-toggle-advanced ${showAdvanced ? 'active' : ''}`}
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
          >
            <CIcon icon={cilOptions} style={{ width: '14px', height: '14px' }} />
            <span>{showAdvanced ? 'Hide Filters' : 'More Filters'}</span>
          </button>
        </div>

        {/* PRIMARY SELECTORS */}
        <div className="discovery-selects-grid">
          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="fm-location">
              <CIcon icon={cilLocationPin} className="filter-label-icon" />
              City
            </label>
            <select
              id="fm-location"
              className="custom-filter-select"
              value={locationFilter}
              onChange={(e) => updateParam('location', e.target.value, 'All')}
            >
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? 'All Cities' : loc}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="fm-date">
              <CIcon icon={cilCalendar} className="filter-label-icon" />
              Date Preset
            </label>
            <select
              id="fm-date"
              className="custom-filter-select"
              value={dateFilter}
              onChange={(e) => updateParam('date', e.target.value, 'All')}
            >
              {DATES.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'Any Date' : d}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="fm-format">
              <CIcon icon={cilFootball} className="filter-label-icon" />
              Format
            </label>
            <select
              id="fm-format"
              className="custom-filter-select"
              value={formatFilter}
              onChange={(e) => updateParam('format', e.target.value, 'All')}
            >
              {FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt === 'All' ? 'All Formats' : fmt}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="fm-skill">
              <CIcon icon={cilChart} className="filter-label-icon" />
              Skill Level
            </label>
            <select
              id="fm-skill"
              className="custom-filter-select"
              value={skillFilter}
              onChange={(e) => updateParam('skill', e.target.value, 'All')}
            >
              {SKILLS.map((sk) => (
                <option key={sk} value={sk}>
                  {sk === 'All' ? 'Any Skill Level' : sk}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <div className="filter-reset-cell">
              <button
                type="button"
                className="btn-clear-filters"
                onClick={handleClearFilters}
                title="Reset all active search filters"
              >
                <CIcon icon={cilFilter} className="me-1 inline-block" />
                Reset
              </button>
            </div>
          )}
        </div>

        {/* COLLAPSIBLE ADVANCED FILTERS */}
        {showAdvanced && (
          <div className="discovery-advanced-grid">
            <div className="filter-select-group">
              <label className="filter-group-label" htmlFor="fm-position">
                <CIcon icon={cilUser} className="filter-label-icon" />
                Position Needed
              </label>
              <select
                id="fm-position"
                className="custom-filter-select"
                value={positionFilter}
                onChange={(e) => updateParam('position', e.target.value, 'All')}
              >
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos === 'All' ? 'Any Position' : pos}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-select-group">
              <label className="filter-group-label" htmlFor="fm-time">
                <CIcon icon={cilClock} className="filter-label-icon" />
                Time Window
              </label>
              <select
                id="fm-time"
                className="custom-filter-select"
                value={timeRangeFilter}
                onChange={(e) => updateParam('timeRange', e.target.value, 'All')}
              >
                {TIME_RANGES.map((tr) => (
                  <option key={tr.value} value={tr.value}>
                    {tr.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-select-group">
              <label className="filter-group-label" htmlFor="fm-status">
                Match Status
              </label>
              <select
                id="fm-status"
                className="custom-filter-select"
                value={statusFilter}
                onChange={(e) => updateParam('status', e.target.value, 'upcoming')}
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-select-group">
              <label className="filter-group-label" htmlFor="fm-from">
                Date From
              </label>
              <input
                id="fm-from"
                type="date"
                className="custom-filter-select"
                value={dateFromParam}
                onChange={(e) => updateParam('dateFrom', e.target.value, '')}
              />
            </div>

            <div className="filter-select-group">
              <label className="filter-group-label" htmlFor="fm-to">
                Date To
              </label>
              <input
                id="fm-to"
                type="date"
                className="custom-filter-select"
                value={dateToParam}
                onChange={(e) => updateParam('dateTo', e.target.value, '')}
              />
            </div>

            <div className="filter-select-group">
              <label className="filter-group-label" htmlFor="fm-slots">
                Min Open Slots
              </label>
              <select
                id="fm-slots"
                className="custom-filter-select"
                value={minSlotsFilter || (availableOnly ? '1' : '')}
                onChange={(e) => {
                  const v = e.target.value
                  const next = new URLSearchParams(searchParams)
                  next.delete('availableOnly')
                  if (!v) {
                    next.delete('minSlots')
                  } else {
                    next.set('minSlots', v)
                  }
                  next.delete('page')
                  setSearchParams(next, { replace: true })
                }}
              >
                <option value="">Any Slots</option>
                <option value="1">Open Matches Only (1+)</option>
                <option value="2">2+ Slots Available</option>
                <option value="4">4+ Slots (Group Friendly)</option>
              </select>
            </div>
          </div>
        )}

        {/* ACTIVE FILTER CHIPS */}
        {hasActiveFilters && (
          <div className="active-filters-chips-row">
            <span className="active-filters-title">Active Filters:</span>

            {locationFilter !== 'All' && (
              <span className="active-chip">
                City: {locationFilter}
                <button type="button" onClick={() => updateParam('location', 'All', 'All')}>
                  ×
                </button>
              </span>
            )}
            {dateFilter !== 'All' && (
              <span className="active-chip">
                Date: {dateFilter}
                <button type="button" onClick={() => updateParam('date', 'All', 'All')}>
                  ×
                </button>
              </span>
            )}
            {dateFromParam && (
              <span className="active-chip">
                From: {dateFromParam}
                <button type="button" onClick={() => updateParam('dateFrom', '', '')}>
                  ×
                </button>
              </span>
            )}
            {dateToParam && (
              <span className="active-chip">
                To: {dateToParam}
                <button type="button" onClick={() => updateParam('dateTo', '', '')}>
                  ×
                </button>
              </span>
            )}
            {timeRangeFilter !== 'All' && (
              <span className="active-chip">
                Time: {timeRangeFilter}
                <button type="button" onClick={() => updateParam('timeRange', 'All', 'All')}>
                  ×
                </button>
              </span>
            )}
            {formatFilter !== 'All' && (
              <span className="active-chip">
                Format: {formatFilter}
                <button type="button" onClick={() => updateParam('format', 'All', 'All')}>
                  ×
                </button>
              </span>
            )}
            {skillFilter !== 'All' && (
              <span className="active-chip">
                Skill: {skillFilter}
                <button type="button" onClick={() => updateParam('skill', 'All', 'All')}>
                  ×
                </button>
              </span>
            )}
            {positionFilter !== 'All' && (
              <span className="active-chip">
                Position: {positionFilter}
                <button type="button" onClick={() => updateParam('position', 'All', 'All')}>
                  ×
                </button>
              </span>
            )}
            {statusFilter !== 'upcoming' && (
              <span className="active-chip">
                Status: {statusFilter}
                <button type="button" onClick={() => updateParam('status', 'upcoming', 'upcoming')}>
                  ×
                </button>
              </span>
            )}
            {(availableOnly || minSlotsFilter) && (
              <span className="active-chip">
                Slots: {minSlotsFilter || 1}+
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams)
                    next.delete('minSlots')
                    next.delete('availableOnly')
                    next.delete('page')
                    setSearchParams(next, { replace: true })
                  }}
                >
                  ×
                </button>
              </span>
            )}
            {sortParam !== 'soonest' && (
              <span className="active-chip">
                Sort: {sortParam}
                <button type="button" onClick={() => updateParam('sort', 'soonest', 'soonest')}>
                  ×
                </button>
              </span>
            )}
            {queryParam.trim() && (
              <span className="active-chip">
                Query: &ldquo;{queryParam}&rdquo;
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft('')
                    updateParam('q', '', '')
                  }}
                >
                  ×
                </button>
              </span>
            )}

            <button
              type="button"
              className="active-chips-clear-all"
              onClick={handleClearFilters}
            >
              Clear All Filters
            </button>
          </div>
        )}

        <div className="mobile-sheet-apply-row">
          {hasActiveFilters && (
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={handleClearFilters}
            >
              Reset
            </button>
          )}
          <button
            type="button"
            className="btn-modal-join"
            onClick={() => setMobileFiltersOpen(false)}
          >
            Show {matchesPagination?.total ?? apiMatches.length} Matches
          </button>
        </div>
      </div>

      {/* RESULTS COUNT & META */}
      <div className="discovery-results-meta">
        <span className="results-count-text">
          {matchesLoading ? (
            'Searching matches...'
          ) : (
            <>
              Showing <strong>{apiMatches.length}</strong> of{' '}
              <strong>{matchesPagination?.total ?? apiMatches.length}</strong> match
              {(matchesPagination?.total ?? apiMatches.length) === 1 ? '' : 'es'}
            </>
          )}
        </span>
      </div>

      {/* SKELETONS, ERROR, MATCH GRID, OR EMPTY STATE */}
      {matchesLoading ? (
        <MatchSkeletonGrid count={6} />
      ) : matchesError ? (
        <div className="discovery-status-state discovery-error-state" role="alert">
          <div className="error-state-icon-box">
            <CIcon icon={cilWarning} />
          </div>
          <h3 className="empty-state-title">Could Not Load Matches</h3>
          <p className="empty-state-description">{matchesError}</p>
          <div className="empty-state-actions">
            <button
              type="button"
              className="dashboard-btn find-btn"
              onClick={() => refreshMatches(buildMainQueryParams())}
            >
              <CIcon icon={cilReload} className="me-1 inline-block" style={{ width: '14px', height: '14px' }} />
              Retry
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                className="dashboard-btn create-btn"
                onClick={handleClearFilters}
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : apiMatches.length > 0 ? (
        <>
          <div className="matches-grid">
            {apiMatches.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                onSelect={handleSelectMatch}
                onToggleJoin={handleToggleJoin}
                isActionLoading={matchActionLoading}
              />
            ))}
          </div>

          {matchesPagination && matchesPagination.totalPages > 1 && (
            <div className="discover-pagination-bar">
              <button
                type="button"
                className="btn-modal-cancel"
                disabled={pageParam <= 1}
                onClick={() => updateParam('page', pageParam - 1, '1')}
              >
                Previous
              </button>
              <span className="results-count-text">
                Page <strong>{matchesPagination.page}</strong> of{' '}
                <strong>{matchesPagination.totalPages}</strong>
              </span>
              <button
                type="button"
                className="btn-modal-cancel"
                disabled={!matchesPagination.hasMore}
                onClick={() => updateParam('page', pageParam + 1, '1')}
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">⚽</div>
          <h3 className="empty-state-title">No Matches Found</h3>
          <p className="empty-state-description">
            We couldn&apos;t find any matches matching your current filter settings. Try adjusting
            your date, position, city, or search terms.
          </p>
          <div className="empty-state-actions">
            {hasActiveFilters && (
              <button
                type="button"
                className="dashboard-btn find-btn"
                onClick={handleClearFilters}
              >
                Clear All Filters
              </button>
            )}
            <Link to="/create-match" className="dashboard-btn create-btn">
              + Host a Match Instead
            </Link>
          </div>
        </div>
      )}

      {/* LOCAL CITY HUBS DIRECTORY LINKS */}
      <section className="discovery-highlight-section" aria-label="Local football hubs">
        <div className="discovery-section-head">
          <div>
            <h2 className="discovery-section-title">Explore Local Football Cities</h2>
            <p className="discovery-section-sub">
              Jump directly to dedicated city match guides or organize a friendly match in your neighborhood.
            </p>
          </div>
          <Link to="/organize-match" className="btn-inline-action">
            Organize a Match &rarr;
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {PUBLIC_CITY_LIST.map((city) => (
            <Link
              key={city.slug}
              to={`/cities/${city.slug}`}
              className="btn-modal-cancel"
              style={{ textDecoration: 'none' }}
            >
              Football in {city.name}
            </Link>
          ))}
        </div>
      </section>

      {/* MATCH DETAILS MODAL (GET /api/matches/:id) */}
      {modalVisible && (
        <MatchDetailsModal
          match={isCurrentDetail ? detailState.match : null}
          loading={isCurrentDetail ? detailState.loading : true}
          error={isCurrentDetail ? detailState.error : null}
          onRetry={() => loadMatchDetail(activeMatchId)}
          onClose={handleCloseModal}
          onToggleJoin={handleToggleJoin}
          readOnly={!isAuthenticated}
          actionLoading={matchActionLoading}
          actionError={actionError}
        />
      )}
    </div>
  )
}

export default FindMatches
