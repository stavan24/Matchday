import { useState, useMemo, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilCalendar, cilPlus, cilSearch, cilWarning, cilReload } from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { useMatches } from '../context/useMatches'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import Seo from '../components/seo/Seo'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const isTodayOrTomorrowLabel = (dateStr) =>
  dateStr === 'Today' || dateStr === 'Tomorrow'

const getDateBucket = (match) => {
  if (!match?.kickoffAt) return match?.date || 'Upcoming Schedule'
  const kickoff = new Date(match.kickoffAt)
  if (Number.isNaN(kickoff.getTime())) return match?.date || 'Upcoming Schedule'

  const now = new Date()
  if (isTodayOrTomorrowLabel(match.date)) return match.date

  const endOfWeekend = new Date(now)
  const day = now.getDay()
  const daysToSunday = day === 0 ? 0 : 7 - day
  endOfWeekend.setDate(now.getDate() + daysToSunday)
  endOfWeekend.setHours(23, 59, 59, 999)

  if (kickoff <= endOfWeekend && (kickoff.getDay() === 0 || kickoff.getDay() === 6)) {
    return 'This Weekend'
  }
  return 'Later Upcoming'
}

const BUCKET_ORDER = ['Today', 'Tomorrow', 'This Weekend', 'Later Upcoming']

const Calendar = () => {
  const { isAuthenticated } = useAuth()
  const {
    apiMatches,
    matchesLoading,
    matchesError,
    fetchMatches,
    myMatches,
    myMatchesLoading,
    fetchMyMatches,
    fetchMatchById,
    joinMatch,
    leaveMatch,
    cancelApiMatch,
    matchActionLoading,
  } = useMatches()

  const [filterView, setFilterView] = useState('all') // 'all' | 'my_games'
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [detailState, setDetailState] = useState({
    id: '',
    match: null,
    loading: false,
    error: null,
  })
  const [actionError, setActionError] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMatches({ status: 'upcoming', sort: 'soonest', limit: 36 })
      if (isAuthenticated) {
        fetchMyMatches()
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchMatches, fetchMyMatches, isAuthenticated])

  const loadDetail = useCallback(
    (id, signal) => {
      if (!id) return
      Promise.resolve()
        .then(() => {
          if (signal?.aborted) return null
          setDetailState({ id, match: null, loading: true, error: null })
          return fetchMatchById(id, { signal })
        })
        .then((loaded) => {
          if (!loaded || signal?.aborted) return
          setDetailState({ id, match: loaded, loading: false, error: null })
        })
        .catch((err) => {
          if (err.name === 'AbortError' || signal?.aborted) return
          setDetailState({
            id,
            match: null,
            loading: false,
            error: err?.message || 'Unable to load match details.',
          })
        })
    },
    [fetchMatchById]
  )

  useEffect(() => {
    if (!selectedMatchId) return undefined
    const controller = new AbortController()
    loadDetail(selectedMatchId, controller.signal)
    return () => controller.abort()
  }, [selectedMatchId, loadDetail])

  const sourceList = useMemo(() => {
    const raw = filterView === 'my_games' ? myMatches : apiMatches
    return raw.filter((m) => {
      if (m.status !== 'upcoming') return false
      if (filterView === 'my_games') return m.isJoined || m.isOrganized
      return true
    })
  }, [filterView, apiMatches, myMatches])

  const groupedByBucket = useMemo(() => {
    const map = new Map(BUCKET_ORDER.map((b) => [b, []]))
    for (const m of sourceList) {
      const bucket = getDateBucket(m)
      if (!map.has(bucket)) map.set(bucket, [])
      map.get(bucket).push(m)
    }
    return BUCKET_ORDER.map((bucket) => ({
      bucket,
      items: map.get(bucket) || [],
    })).filter((g) => g.items.length > 0)
  }, [sourceList])

  const isLoading = filterView === 'my_games' ? myMatchesLoading : matchesLoading

  const handleToggleJoin = async (matchId) => {
    if (!isAuthenticated || !matchId) return
    setActionError(null)
    const target =
      (detailState.id === matchId && detailState.match) ||
      sourceList.find((m) => m.id === matchId)
    try {
      const updated = target?.isJoined ? await leaveMatch(matchId) : await joinMatch(matchId)
      if (updated) {
        setDetailState((prev) =>
          prev.id === matchId ? { ...prev, match: updated, error: null } : prev
        )
      }
    } catch (err) {
      setActionError(err?.message || 'Unable to update match registration.')
    }
  }

  const handleCancelMatch = async (matchId) => {
    if (!isAuthenticated || !matchId) return
    setActionError(null)
    try {
      await cancelApiMatch(matchId)
      setSelectedMatchId('')
      setDetailState({ id: '', match: null, loading: false, error: null })
    } catch (err) {
      setActionError(err?.message || 'Unable to cancel this match.')
    }
  }

  return (
    <div className="app-page-container">
      <Seo
        title="Match Calendar | MatchDay"
        description="Track upcoming football sessions across your MatchDay schedule."
        canonicalPath={null}
        noindex
      />
      {/* HEADER SECTION */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Match Calendar</h1>
          <p className="page-main-subtitle">
            Live schedule of upcoming football sessions across Thane, Mumbai &amp; Navi Mumbai.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link to="/create-match" className="dashboard-btn create-btn">
            <CIcon icon={cilPlus} style={{ width: '14px', height: '14px' }} className="me-1" />
            Host Match
          </Link>
        </div>
      </div>

      {/* FILTER TOGGLE BUTTONS */}
      <div className="my-matches-tabs-bar" role="tablist" aria-label="Calendar view">
        <button
          type="button"
          role="tab"
          aria-selected={filterView === 'all'}
          className={`tab-btn ${filterView === 'all' ? 'tab-active' : ''}`}
          onClick={() => setFilterView('all')}
        >
          All Upcoming Matches
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={filterView === 'my_games'}
          className={`tab-btn ${filterView === 'my_games' ? 'tab-active' : ''}`}
          onClick={() => setFilterView('my_games')}
        >
          My Booked &amp; Hosted Games
        </button>
      </div>

      {isLoading ? (
        <div className="matches-grid" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="match-card match-card-skeleton">
              <div className="skeleton-pill" />
              <div className="skeleton-line skeleton-title" />
              <div className="skeleton-line skeleton-sub" />
              <div className="skeleton-btn" />
            </div>
          ))}
        </div>
      ) : matchesError && filterView === 'all' ? (
        <div className="discovery-status-state discovery-error-state" role="alert">
          <div className="error-state-icon-box">
            <CIcon icon={cilWarning} />
          </div>
          <h3 className="empty-state-title">Unable to Load Calendar</h3>
          <p className="empty-state-description">{matchesError}</p>
          <button
            type="button"
            className="dashboard-btn find-btn"
            onClick={() => fetchMatches({ status: 'upcoming', sort: 'soonest', limit: 36 }, { force: true })}
          >
            <CIcon icon={cilReload} className="me-1 inline-block" style={{ width: '14px', height: '14px' }} />
            Retry
          </button>
        </div>
      ) : groupedByBucket.length > 0 ? (
        groupedByBucket.map(({ bucket, items }) => (
          <div key={bucket} className="calendar-date-group">
            <div className="calendar-date-header">
              <span className="calendar-date-badge">
                <CIcon icon={cilCalendar} className="inline me-1" style={{ width: '13px', height: '13px' }} />
                {bucket}
              </span>
              <span className="calendar-date-count">
                {items.length} match{items.length > 1 ? 'es' : ''} scheduled
              </span>
            </div>

            <div className="matches-grid">
              {items.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onToggleJoin={handleToggleJoin}
                  isActionLoading={matchActionLoading}
                  onSelect={(m) => {
                    setActionError(null)
                    setSelectedMatchId(m.id)
                  }}
                />
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">📅</div>
          <h3 className="empty-state-title">No Upcoming Matches Scheduled</h3>
          <p className="empty-state-description">
            {filterView === 'my_games'
              ? isAuthenticated
                ? "You don't have any upcoming booked or hosted games yet."
                : 'Sign in to view your booked and hosted matches here.'
              : 'There are no upcoming matches in the schedule right now.'}
          </p>
          <div className="empty-state-actions">
            {filterView === 'my_games' && !isAuthenticated ? (
              <Link to="/login" className="dashboard-btn find-btn">
                Sign In
              </Link>
            ) : (
              <Link to="/find-matches" className="dashboard-btn find-btn">
                <CIcon icon={cilSearch} style={{ width: '14px', height: '14px' }} className="me-1" />
                Discover Matches
              </Link>
            )}
          </div>
        </div>
      )}

      {selectedMatchId && (
        <MatchDetailsModal
          match={detailState.id === selectedMatchId ? detailState.match : null}
          loading={detailState.id === selectedMatchId ? detailState.loading : true}
          error={detailState.id === selectedMatchId ? detailState.error : null}
          onRetry={() => loadDetail(selectedMatchId)}
          onClose={() => {
            setSelectedMatchId('')
            setActionError(null)
            setDetailState({ id: '', match: null, loading: false, error: null })
          }}
          onToggleJoin={handleToggleJoin}
          onCancelMatch={handleCancelMatch}
          readOnly={!isAuthenticated}
          actionLoading={matchActionLoading}
          actionError={actionError}
        />
      )}
    </div>
  )
}

export default Calendar
