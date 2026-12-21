import { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilSearch,
  cilX,
  cilLocationPin,
  cilFootball,
  cilChart,
  cilFilter,
  cilWarning,
  cilReload,
  cilSortAscending,
  cilCheckCircle,
} from '@coreui/icons'
import {
  discoverPlayersRequest,
  followPlayerRequest,
  unfollowPlayerRequest,
} from '../services/api'
import { useAuth } from '../context/useAuth'
import { useMatches } from '../context/useMatches'
import PlayerCard from '../components/profile/PlayerCard'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const CITIES = ['All', 'Thane', 'Mumbai', 'Navi Mumbai']
const POSITIONS = ['All', 'Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const SKILLS = ['All', 'Beginner', 'Intermediate', 'Advanced']
const FORMATS = ['All', '5v5', '7v7', '11v11']
const AVAILABILITY_OPTIONS = [
  { value: 'All', label: 'Any Availability' },
  { value: 'available', label: 'Looking for Matches' },
  { value: 'unavailable', label: 'Not Currently Available' },
]
const SORT_OPTIONS = [
  { value: 'matchesPlayed', label: 'Most Matches Played' },
  { value: 'matchesOrganized', label: 'Most Matches Organized' },
  { value: 'recent', label: 'Recently Joined' },
]

const PlayerDirectorySkeleton = ({ count = 6 }) => (
  <div className="discover-players-grid" aria-busy="true" aria-label="Loading players">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="discover-player-card match-card-skeleton">
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-pill" />
        <div className="skeleton-line skeleton-sub" />
        <div className="skeleton-btn" />
      </div>
    ))}
  </div>
)

const DiscoverPlayers = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user: authUser, isAuthenticated, expireSession } = useAuth()
  const { showToast } = useMatches()

  const cityFilter = searchParams.get('city') || 'All'
  const positionFilter = searchParams.get('position') || 'All'
  const skillFilter = searchParams.get('skill') || 'All'
  const formatFilter = searchParams.get('format') || 'All'
  const availabilityFilter = searchParams.get('availability') || 'All'
  const sortParam = searchParams.get('sort') || 'matchesPlayed'
  const queryParam = searchParams.get('q') || ''
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1)

  const [searchDraft, setSearchDraft] = useState(queryParam)
  const [syncedQueryParam, setSyncedQueryParam] = useState(queryParam)

  if (queryParam !== syncedQueryParam) {
    setSyncedQueryParam(queryParam)
    setSearchDraft(queryParam)
  }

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

  const [players, setPlayers] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
    hasMore: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pendingIds, setPendingIds] = useState(() => new Set())

  const loadPlayers = useCallback(
    async ({ q, city, position, skill, format, availability, sort, page, signal } = {}) => {
      if (!isAuthenticated) {
        setPlayers([])
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const params = {
          page: page || 1,
          limit: 12,
          sort: sort || 'matchesPlayed',
        }
        if (q && q.trim()) params.q = q.trim()
        if (city && city !== 'All') params.city = city
        if (position && position !== 'All') params.preferredPosition = position
        if (skill && skill !== 'All') params.skillLevel = skill
        if (format && format !== 'All') params.preferredFormat = format
        if (availability && availability !== 'All') params.availability = availability

        const payload = await discoverPlayersRequest(params, { signal })
        if (signal?.aborted) return

        setPlayers(Array.isArray(payload?.data) ? payload.data : [])
        if (payload?.pagination) {
          setPagination(payload.pagination)
        }
      } catch (err) {
        if (err.name === 'AbortError' || signal?.aborted) return
        if (err.status === 401) {
          expireSession(err.message || 'Your session expired. Please sign in again.')
        }
        setError(err.message || 'Unable to load players from the server.')
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [isAuthenticated, expireSession]
  )

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      loadPlayers({
        q: queryParam,
        city: cityFilter,
        position: positionFilter,
        skill: skillFilter,
        format: formatFilter,
        availability: availabilityFilter,
        sort: sortParam,
        page: pageParam,
        signal: controller.signal,
      })
    }, 0)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [
    queryParam,
    cityFilter,
    positionFilter,
    skillFilter,
    formatFilter,
    availabilityFilter,
    sortParam,
    pageParam,
    loadPlayers,
  ])

  const handleFilterChange = (key, value, defaultValue = 'All') => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === defaultValue) {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    if (key !== 'page') {
      next.delete('page')
    }
    setSearchParams(next, { replace: true })
  }

  const handlePageChange = (nextPage) => {
    const next = new URLSearchParams(searchParams)
    if (nextPage <= 1) {
      next.delete('page')
    } else {
      next.set('page', String(nextPage))
    }
    setSearchParams(next, { replace: true })
  }

  const handleClearFilters = () => {
    setSearchDraft('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  const handleToggleFollow = async (targetPlayer) => {
    if (!targetPlayer?.id || pendingIds.has(targetPlayer.id)) return

    setPendingIds((prev) => new Set(prev).add(targetPlayer.id))
    try {
      const payload = targetPlayer.isFollowing
        ? await unfollowPlayerRequest(targetPlayer.id)
        : await followPlayerRequest(targetPlayer.id)

      const result = payload?.data || {}
      const nextFollowing = Boolean(result.isFollowing)

      setPlayers((prev) =>
        prev.map((p) =>
          p.id === targetPlayer.id
            ? {
                ...p,
                isFollowing: nextFollowing,
                followersCount: result.followersCount ?? p.followersCount ?? 0,
                followingCount: result.followingCount ?? p.followingCount ?? 0,
              }
            : p
        )
      )

      showToast(
        nextFollowing
          ? `Following ${targetPlayer.name}`
          : `Unfollowed ${targetPlayer.name}`,
        nextFollowing ? 'success' : 'info'
      )
    } catch (err) {
      if (err.status === 401) {
        expireSession(err.message || 'Your session expired. Please sign in again.')
      }
      showToast(err.message || 'Unable to update follow status.', 'error')
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev)
        next.delete(targetPlayer.id)
        return next
      })
    }
  }

  const hasActiveFilters =
    cityFilter !== 'All' ||
    positionFilter !== 'All' ||
    skillFilter !== 'All' ||
    formatFilter !== 'All' ||
    availabilityFilter !== 'All' ||
    sortParam !== 'matchesPlayed' ||
    queryParam.trim() !== ''

  return (
    <div className="find-matches-page">
      {/* HEADER */}
      <div className="discovery-header-row">
        <div>
          <h1 className="discovery-title">Player Directory</h1>
          <p className="discovery-subtitle">
            Search verified footballers by city, position, format, skill level, and live availability.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link to="/community" className="btn-modal-cancel profile-action-link">
            Community Hub
          </Link>
          <Link to="/profile" className="btn-modal-cancel profile-action-link">
            My Profile
          </Link>
        </div>
      </div>

      {/* SEARCH, SORT & FILTERS */}
      <div className="discovery-filters-container">
        <div className="discovery-search-sort-row">
          <div className="search-field-box">
            <CIcon icon={cilSearch} className="search-field-icon" />
            <input
              type="text"
              className="search-field-input"
              placeholder="Search players by name or @username..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
            {searchDraft && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setSearchDraft('')
                  handleFilterChange('q', '', '')
                }}
                title="Clear search"
              >
                <CIcon icon={cilX} />
              </button>
            )}
          </div>

          <div className="sort-field-wrap">
            <label className="filter-group-label" htmlFor="dp-sort">
              <CIcon icon={cilSortAscending} className="filter-label-icon" />
              Sort By
            </label>
            <select
              id="dp-sort"
              className="custom-filter-select"
              value={sortParam}
              onChange={(e) => handleFilterChange('sort', e.target.value, 'matchesPlayed')}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="discovery-selects-grid">
          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="dp-city">
              <CIcon icon={cilLocationPin} className="filter-label-icon" />
              City
            </label>
            <select
              id="dp-city"
              className="custom-filter-select"
              value={cityFilter}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            >
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city === 'All' ? 'All Cities' : city}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="dp-position">
              <CIcon icon={cilFootball} className="filter-label-icon" />
              Position
            </label>
            <select
              id="dp-position"
              className="custom-filter-select"
              value={positionFilter}
              onChange={(e) => handleFilterChange('position', e.target.value)}
            >
              {POSITIONS.map((pos) => (
                <option key={pos} value={pos}>
                  {pos === 'All' ? 'All Positions' : pos}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="dp-skill">
              <CIcon icon={cilChart} className="filter-label-icon" />
              Skill Level
            </label>
            <select
              id="dp-skill"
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

          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="dp-format">
              <CIcon icon={cilFootball} className="filter-label-icon" />
              Format
            </label>
            <select
              id="dp-format"
              className="custom-filter-select"
              value={formatFilter}
              onChange={(e) => handleFilterChange('format', e.target.value)}
            >
              {FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt === 'All' ? 'Any Format' : fmt}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-select-group">
            <label className="filter-group-label" htmlFor="dp-availability">
              <CIcon icon={cilCheckCircle} className="filter-label-icon" />
              Availability
            </label>
            <select
              id="dp-availability"
              className="custom-filter-select"
              value={availabilityFilter}
              onChange={(e) => handleFilterChange('availability', e.target.value)}
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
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
              >
                <CIcon icon={cilFilter} className="me-1 inline-block" />
                Clear
              </button>
            </div>
          )}
        </div>

        {hasActiveFilters && (
          <div className="active-filters-chips-row">
            <span className="active-filters-title">Active Filters:</span>
            {cityFilter !== 'All' && (
              <span className="active-chip">
                City: {cityFilter}
                <button type="button" onClick={() => handleFilterChange('city', 'All')}>
                  ×
                </button>
              </span>
            )}
            {positionFilter !== 'All' && (
              <span className="active-chip">
                Position: {positionFilter}
                <button type="button" onClick={() => handleFilterChange('position', 'All')}>
                  ×
                </button>
              </span>
            )}
            {skillFilter !== 'All' && (
              <span className="active-chip">
                Skill: {skillFilter}
                <button type="button" onClick={() => handleFilterChange('skill', 'All')}>
                  ×
                </button>
              </span>
            )}
            {formatFilter !== 'All' && (
              <span className="active-chip">
                Format: {formatFilter}
                <button type="button" onClick={() => handleFilterChange('format', 'All')}>
                  ×
                </button>
              </span>
            )}
            {availabilityFilter !== 'All' && (
              <span className="active-chip">
                Availability:{' '}
                {availabilityFilter === 'available' ? 'Looking for matches' : 'Unavailable'}
                <button type="button" onClick={() => handleFilterChange('availability', 'All')}>
                  ×
                </button>
              </span>
            )}
            {sortParam !== 'matchesPlayed' && (
              <span className="active-chip">
                Sort: {sortParam}
                <button
                  type="button"
                  onClick={() => handleFilterChange('sort', 'matchesPlayed', 'matchesPlayed')}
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
                  onClick={() => {
                    setSearchDraft('')
                    handleFilterChange('q', '', '')
                  }}
                >
                  ×
                </button>
              </span>
            )}
            <button type="button" className="active-chips-clear-all" onClick={handleClearFilters}>
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* RESULTS SUMMARY */}
      <div className="results-summary-bar">
        <span className="results-count-text">
          Showing <strong>{players.length}</strong> of <strong>{pagination.total}</strong> players
        </span>
      </div>

      {/* PLAYER GRID / SKELETON / ERROR / EMPTY */}
      {loading ? (
        <PlayerDirectorySkeleton count={6} />
      ) : error ? (
        <div className="discovery-error-state" role="alert">
          <CIcon icon={cilWarning} style={{ width: '28px', height: '28px' }} />
          <h3>Unable to Load Players</h3>
          <p>{error}</p>
          <button
            type="button"
            className="dashboard-btn find-btn"
            onClick={() =>
              loadPlayers({
                q: queryParam,
                city: cityFilter,
                position: positionFilter,
                skill: skillFilter,
                format: formatFilter,
                availability: availabilityFilter,
                sort: sortParam,
                page: pageParam,
              })
            }
          >
            <CIcon icon={cilReload} style={{ width: '14px', height: '14px' }} />
            <span>Retry</span>
          </button>
        </div>
      ) : players.length === 0 ? (
        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">⚽</div>
          <h3 className="empty-state-title">No Players Found</h3>
          <p className="empty-state-description">
            No MatchDay players matched your current search or filters.
          </p>
          {hasActiveFilters && (
            <div className="empty-state-actions">
              <button
                type="button"
                className="dashboard-btn find-btn"
                onClick={handleClearFilters}
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="discover-players-grid">
            {players.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
                followBusy={pendingIds.has(player.id)}
                onToggleFollow={handleToggleFollow}
                isCurrentUser={authUser?.id === player.id}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="discover-pagination-bar">
              <button
                type="button"
                className="btn-modal-cancel"
                disabled={pageParam <= 1}
                onClick={() => handlePageChange(pageParam - 1)}
              >
                Previous
              </button>
              <span className="results-count-text">
                Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
              </span>
              <button
                type="button"
                className="btn-modal-cancel"
                disabled={!pagination.hasMore}
                onClick={() => handlePageChange(pageParam + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default DiscoverPlayers
