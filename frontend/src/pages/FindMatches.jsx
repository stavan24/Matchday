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
} from '@coreui/icons'
import { useMatches } from '../context/useMatches'
import { useAuth } from '../context/useAuth'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import '../components/matches/matches.css'

const LOCATIONS = ['All', 'Thane', 'Mumbai', 'Navi Mumbai']
const DATES = ['All', 'Today', 'Tomorrow', 'This Weekend']
const FORMATS = ['All', '5v5', '7v7', '11v11']
const SKILLS = ['All', 'Beginner', 'Intermediate', 'Advanced']

const FindMatches = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { isAuthenticated, user: authUser } = useAuth()
  const {
    apiMatches,
    matchesLoading,
    matchesError,
    fetchMatches,
    refreshMatches,
    fetchMatchById,
    joinMatch,
    leaveMatch,
    matchActionLoading,
  } = useMatches()

  const [actionError, setActionError] = useState(null)
  const appliedDefaultPrefsRef = useRef(false)
  const savedMatchPrefs = authUser?.preferences?.matchPreferences

  // Auto-apply saved match preference defaults on initial load when enabled and URL has no filters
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
    if (nextParams.toString()) {
      setSearchParams(nextParams, { replace: true })
    }
  }, [isAuthenticated, savedMatchPrefs, searchParams, setSearchParams])

  // Read filter values directly from URL searchParams
  const locationFilter = searchParams.get('location') || 'All'
  const dateFilter = searchParams.get('date') || 'All'
  const formatFilter = searchParams.get('format') || 'All'
  const skillFilter = searchParams.get('skill') || 'All'
  const queryParam = searchParams.get('q') || ''
  const matchIdParam = searchParams.get('matchId') || ''

  // Modal detail state fetched via GET /api/matches/:id
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const activeMatchId = selectedMatchId || matchIdParam
  const [detailState, setDetailState] = useState({
    id: '',
    match: null,
    loading: false,
    error: null,
  })

  // Fetch filtered matches from backend when filters or search query change
  useEffect(() => {
    const params = {
      location: locationFilter,
      date: dateFilter,
      format: formatFilter,
      skill: skillFilter,
      q: queryParam,
    }

    const delay = queryParam.trim() ? 250 : 0
    const timerId = setTimeout(() => {
      fetchMatches(params)
    }, delay)

    return () => clearTimeout(timerId)
  }, [locationFilter, dateFilter, formatFilter, skillFilter, queryParam, fetchMatches])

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

  const handleSearchChange = (value) => {
    const newParams = new URLSearchParams(searchParams)
    if (value.trim()) {
      newParams.set('q', value)
    } else {
      newParams.delete('q')
    }
    setSearchParams(newParams, { replace: true })
  }

  const handleFilterChange = (field, value) => {
    const newParams = new URLSearchParams(searchParams)
    if (value === 'All') {
      newParams.delete(field)
    } else {
      newParams.set(field, value)
    }
    setSearchParams(newParams, { replace: true })
  }

  const handleClearFilters = () => {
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
    if (matchIdParam) nextParams.set('matchId', matchIdParam)
    setSearchParams(nextParams, { replace: true })
  }

  const handleRetryList = () => {
    refreshMatches({
      location: locationFilter,
      date: dateFilter,
      format: formatFilter,
      skill: skillFilter,
      q: queryParam,
    })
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
      apiMatches.find((m) => m.id === matchId)

    try {
      const updatedMatch = targetMatch?.isJoined
        ? await leaveMatch(matchId)
        : await joinMatch(matchId)

      if (updatedMatch) {
        setDetailState((prev) =>
          prev.id === matchId ? { ...prev, match: updatedMatch, error: null } : prev
        )
      }
    } catch (err) {
      setActionError(err.message || 'Unable to update match registration.')
    }
  }

  const hasActiveFilters =
    locationFilter !== 'All' ||
    dateFilter !== 'All' ||
    formatFilter !== 'All' ||
    skillFilter !== 'All' ||
    queryParam.trim() !== ''

  const modalVisible = Boolean(activeMatchId)
  const isCurrentDetail = detailState.id === activeMatchId

  return (
    <div className="find-matches-page">
      {/* HEADER SECTION */}
      <div className="discovery-header-row">
        <div>
          <h1 className="discovery-title">Discover Matches</h1>
          <p className="discovery-subtitle">
            Find and join casual friendly football matches in Thane, Mumbai &amp; Navi Mumbai.
          </p>
        </div>

        {isAuthenticated && savedMatchPrefs && (
          <button
            type="button"
            className="btn-modal-cancel"
            onClick={handleApplySavedPreferences}
            title="Filter matches using your saved Match Preferences"
          >
            Use My Preferences
          </button>
        )}
      </div>

      {/* FILTER BAR CONTAINER */}
      <div className="discovery-filters-container">
        {/* TOP ROW: SEARCH BAR */}
        <div className="discovery-search-row">
          <div className="search-field-box">
            <CIcon icon={cilSearch} className="search-field-icon" />
            <input
              type="text"
              className="search-field-input"
              placeholder="Search by match title, venue name, or turf area..."
              value={queryParam}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            {queryParam && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => handleSearchChange('')}
                title="Clear search text"
              >
                <CIcon icon={cilX} />
              </button>
            )}
          </div>
        </div>

        {/* BOTTOM ROW: FILTER SELECTORS */}
        <div className="discovery-selects-grid">
          {/* LOCATION */}
          <div className="filter-select-group">
            <label className="filter-group-label">
              <CIcon icon={cilLocationPin} className="filter-label-icon" />
              Location
            </label>
            <select
              className="custom-filter-select"
              value={locationFilter}
              onChange={(e) => handleFilterChange('location', e.target.value)}
            >
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? 'All Locations' : loc}
                </option>
              ))}
            </select>
          </div>

          {/* DATE */}
          <div className="filter-select-group">
            <label className="filter-group-label">
              <CIcon icon={cilCalendar} className="filter-label-icon" />
              Date
            </label>
            <select
              className="custom-filter-select"
              value={dateFilter}
              onChange={(e) => handleFilterChange('date', e.target.value)}
            >
              {DATES.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'Any Date' : d}
                </option>
              ))}
            </select>
          </div>

          {/* FORMAT */}
          <div className="filter-select-group">
            <label className="filter-group-label">
              <CIcon icon={cilFootball} className="filter-label-icon" />
              Format
            </label>
            <select
              className="custom-filter-select"
              value={formatFilter}
              onChange={(e) => handleFilterChange('format', e.target.value)}
            >
              {FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt === 'All' ? 'All Formats' : fmt}
                </option>
              ))}
            </select>
          </div>

          {/* SKILL LEVEL */}
          <div className="filter-select-group">
            <label className="filter-group-label">
              <CIcon icon={cilChart} className="filter-label-icon" />
              Skill Level
            </label>
            <select
              className="custom-filter-select"
              value={skillFilter}
              onChange={(e) => handleFilterChange('skill', e.target.value)}
            >
              {SKILLS.map((sk) => (
                <option key={sk} value={sk}>
                  {sk === 'All' ? 'Any Skill Level' : sk}
                </option>
              ))}
            </select>
          </div>

          {/* CLEAR FILTERS BUTTON */}
          {hasActiveFilters && (
            <div className="filter-reset-cell">
              <button
                type="button"
                className="btn-clear-filters"
                onClick={handleClearFilters}
                title="Reset all active search filters"
              >
                <CIcon icon={cilFilter} className="me-1 inline-block" />
                Reset Filters
              </button>
            </div>
          )}
        </div>

        {/* ACTIVE FILTER BADGES ROW */}
        {hasActiveFilters && (
          <div className="active-filters-chips-row">
            <span className="active-filters-title">Active Filters:</span>

            {locationFilter !== 'All' && (
              <span className="active-chip">
                Location: {locationFilter}
                <button
                  type="button"
                  onClick={() => handleFilterChange('location', 'All')}
                  aria-label="Remove location filter"
                >
                  ×
                </button>
              </span>
            )}

            {dateFilter !== 'All' && (
              <span className="active-chip">
                Date: {dateFilter}
                <button
                  type="button"
                  onClick={() => handleFilterChange('date', 'All')}
                  aria-label="Remove date filter"
                >
                  ×
                </button>
              </span>
            )}

            {formatFilter !== 'All' && (
              <span className="active-chip">
                Format: {formatFilter}
                <button
                  type="button"
                  onClick={() => handleFilterChange('format', 'All')}
                  aria-label="Remove format filter"
                >
                  ×
                </button>
              </span>
            )}

            {skillFilter !== 'All' && (
              <span className="active-chip">
                Skill: {skillFilter}
                <button
                  type="button"
                  onClick={() => handleFilterChange('skill', 'All')}
                  aria-label="Remove skill filter"
                >
                  ×
                </button>
              </span>
            )}

            {queryParam.trim() && (
              <span className="active-chip">
                Query: &ldquo;{queryParam}&rdquo;
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Remove search query"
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
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* RESULTS COUNT & META */}
      <div className="discovery-results-meta">
        <span className="results-count-text">
          {matchesLoading ? (
            'Loading matches from server...'
          ) : (
            <>
              Showing <strong>{apiMatches.length}</strong> match
              {apiMatches.length === 1 ? '' : 'es'}
            </>
          )}
        </span>
      </div>

      {/* LOADING, ERROR, MATCH CARDS GRID, OR EMPTY STATE */}
      {matchesLoading ? (
        <div className="discovery-status-state" role="status" aria-live="polite">
          <div className="discovery-spinner" aria-hidden="true" />
          <h3 className="empty-state-title">Loading Matches</h3>
          <p className="empty-state-description">
            Fetching upcoming football matches from MatchDay database...
          </p>
        </div>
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
              onClick={handleRetryList}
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
        <div className="matches-grid">
          {apiMatches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onSelect={handleSelectMatch}
            />
          ))}
        </div>
      ) : (
        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">⚽</div>
          <h3 className="empty-state-title">No Matches Found</h3>
          <p className="empty-state-description">
            We couldn&apos;t find any matches matching your current filter settings. Try adjusting
            your filters or search terms.
          </p>
          <div className="empty-state-actions">
            {hasActiveFilters && (
              <button
                type="button"
                className="dashboard-btn find-btn"
                onClick={handleClearFilters}
              >
                Reset All Filters
              </button>
            )}
            <Link to="/create-match" className="dashboard-btn create-btn">
              + Host a Match Instead
            </Link>
          </div>
        </div>
      )}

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
