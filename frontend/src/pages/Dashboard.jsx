import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilLocationPin,
  cilCalendar,
  cilFootball,
  cilChart,
  cilSearch,
  cilChevronBottom,
  cilCompass,
  cilPlus,
} from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { useMatches } from '../context/useMatches'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import Seo from '../components/seo/Seo'

const QUICK_CHIPS = [
  { label: 'Today', to: '/find-matches?date=Today' },
  { label: 'Tomorrow', to: '/find-matches?date=Tomorrow' },
  { label: '5v5', to: '/find-matches?format=5v5' },
  { label: '7v7', to: '/find-matches?format=7v7' },
  { label: 'Thane', to: '/find-matches?location=Thane' },
  { label: 'Mumbai', to: '/find-matches?location=Mumbai' },
  { label: 'Navi Mumbai', to: '/find-matches?location=Navi%20Mumbai' },
]

const HomeSkeletonStrip = () => (
  <div className="mobile-home-carousel" aria-busy="true">
    {Array.from({ length: 2 }).map((_, idx) => (
      <div key={idx} className="match-card match-card-skeleton mobile-home-carousel-card">
        <div className="skeleton-pill" />
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-line skeleton-sub" />
        <div className="skeleton-btn" />
      </div>
    ))}
  </div>
)

const Dashboard = () => {
  const [location, setLocation] = useState('Thane')
  const [date, setDate] = useState('Today')
  const [format, setFormat] = useState('5v5')
  const [skill, setSkill] = useState('Intermediate')
  const [openDropdown, setOpenDropdown] = useState(null)

  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [detailState, setDetailState] = useState({
    id: '',
    match: null,
    loading: false,
    error: null,
  })
  const [actionError, setActionError] = useState(null)
  const [geoCoords, setGeoCoords] = useState(null)
  const [geoLoading, setGeoLoading] = useState(false)

  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const {
    setFilter,
    apiMatches,
    matchesLoading,
    fetchMatches,
    nearbyMatches,
    nearbyLoading,
    fetchNearbyMatches,
    recommendedMatches,
    recommendedLoading,
    fetchRecommendedMatches,
    myMatches,
    fetchMyMatches,
    fetchMatchById,
    joinMatch,
    leaveMatch,
    cancelApiMatch,
    matchActionLoading,
  } = useMatches()

  const userCity = user?.city || 'Thane'
  const firstName = useMemo(() => {
    const raw = (user?.name || '').trim()
    if (!raw) return 'Player'
    return raw.split(/\s+/)[0]
  }, [user?.name])

  // Close desktop finder dropdown on outside click or Escape key
  useEffect(() => {
    if (!openDropdown) return
    const handleOutside = (e) => {
      if (!e.target.closest('.finder-field')) {
        setOpenDropdown(null)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenDropdown(null)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [openDropdown])

  // Hydrate nearby, recommended, upcoming & user matches for mobile home feed
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMatches({ status: 'upcoming', sort: 'soonest', limit: 12 })
      fetchNearbyMatches({
        lat: geoCoords?.lat,
        lng: geoCoords?.lng,
        radiusKm: 15,
        city: userCity,
        limit: 8,
      })
      if (isAuthenticated) {
        fetchRecommendedMatches({
          lat: geoCoords?.lat,
          lng: geoCoords?.lng,
          limit: 6,
        })
        fetchMyMatches()
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [
    fetchMatches,
    fetchNearbyMatches,
    fetchRecommendedMatches,
    fetchMyMatches,
    isAuthenticated,
    userCity,
    geoCoords,
  ])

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

  const handleRequestLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        })
        setGeoLoading(false)
      },
      () => {
        setGeoLoading(false)
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 180000 }
    )
  }

  const handleOpenMatch = (match) => {
    if (!match?.id) return
    setActionError(null)
    setSelectedMatchId(match.id)
  }

  const handleToggleJoin = async (matchId) => {
    if (!isAuthenticated || !matchId) return
    setActionError(null)
    const targetMatch =
      (detailState.id === matchId && detailState.match) ||
      nearbyMatches.find((m) => m.id === matchId) ||
      apiMatches.find((m) => m.id === matchId) ||
      recommendedMatches.find((m) => m.id === matchId) ||
      myMatches.find((m) => m.id === matchId)

    try {
      const updated = targetMatch?.isJoined
        ? await leaveMatch(matchId)
        : await joinMatch(matchId)
      if (updated) {
        setDetailState((prev) =>
          prev.id === matchId ? { ...prev, match: updated, error: null } : prev
        )
        fetchNearbyMatches({
          lat: geoCoords?.lat,
          lng: geoCoords?.lng,
          radiusKm: 15,
          city: userCity,
          limit: 8,
        })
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
      setActionError(err?.message || 'Unable to cancel match.')
    }
  }

  const primaryNearbyList = useMemo(() => {
    if (nearbyMatches.length > 0) return nearbyMatches
    return apiMatches.filter((m) => m.status === 'upcoming').slice(0, 6)
  }, [nearbyMatches, apiMatches])

  const secondaryCarouselMatches = useMemo(() => {
    const recIds = new Set(recommendedMatches.map((m) => m.id))
    if (recommendedMatches.length > 0) {
      return recommendedMatches
    }
    return apiMatches
      .filter((m) => m.status === 'upcoming' && !recIds.has(m.id))
      .slice(0, 6)
  }, [recommendedMatches, apiMatches])

  const myUpcomingMatches = useMemo(
    () =>
      myMatches.filter(
        (m) =>
          m.status === 'upcoming' &&
          (m.isJoined || m.isOrganized) &&
          (!m.kickoffAt || new Date(m.kickoffAt) > new Date())
      ),
    [myMatches]
  )

  const handleTriggerKeyDown = (field) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setOpenDropdown((prev) => (prev === field ? null : field))
    } else if (e.key === 'Escape') {
      setOpenDropdown(null)
    }
  }

  const handleSearch = () => {
    setFilter({
      location,
      date,
      format,
      skill,
      query: '',
    })

    const params = new URLSearchParams()
    if (location && location !== 'All') params.set('location', location)
    if (date && date !== 'All') params.set('date', date)
    if (format && format !== 'All') params.set('format', format)
    if (skill && skill !== 'All') params.set('skill', skill)

    navigate(`/find-matches?${params.toString()}`)
  }

  return (
    <div className="dashboard">
      <Seo
        title="Dashboard | MatchDay"
        description="Manage your MatchDay football schedule, nearby games, and squad invitations."
        canonicalPath={null}
        noindex
      />
      {/* =================================================================
          MOBILE-FIRST HOME VIEW (<= 768px)
         ================================================================= */}
      <div className="dashboard-mobile-shell">
        {/* Compact Greeting & Avatar */}
        <section className="mobile-home-greeting-card">
          <div className="mobile-home-top-row">
            <div className="mobile-home-greeting-text">
              <span className="mobile-home-city-pill">
                <CIcon icon={cilLocationPin} style={{ width: '12px', height: '12px' }} />
                {userCity}
              </span>
              <h1>Hey, {firstName}</h1>
              <p>Next kickoff is a tap away.</p>
            </div>

            <Link
              to="/profile"
              className="mobile-home-avatar-link"
              aria-label="Open player profile"
            >
              <img
                src={user?.avatar || '/avatar.svg'}
                alt={user?.name || 'Player avatar'}
                className="mobile-home-avatar"
              />
            </Link>
          </div>

          <div className="mobile-home-primary-actions">
            <Link to="/find-matches" className="mobile-home-cta-primary">
              <CIcon icon={cilSearch} style={{ width: '16px', height: '16px' }} />
              <span>Find a Match</span>
            </Link>
            <Link to="/create-match" className="mobile-home-cta-secondary">
              <CIcon icon={cilPlus} style={{ width: '15px', height: '15px' }} />
              <span>Host</span>
            </Link>
          </div>

          {/* Compact Filter Chips */}
          <div className="mobile-chips-scroller" aria-label="Quick match filters">
            {QUICK_CHIPS.map((chip) => (
              <Link key={chip.label} to={chip.to} className="mobile-filter-chip">
                {chip.label}
              </Link>
            ))}
          </div>
        </section>

        {/* Nearby / Open Matches */}
        <section className="mobile-home-section" aria-label="Nearby matches">
          <div className="mobile-home-section-head">
            <div>
              <h2>{geoCoords ? 'Nearby Pitch Games' : `Open in ${userCity}`}</h2>
              <p>Tap any card for details or join in one tap.</p>
            </div>
            <button
              type="button"
              className={`mobile-home-geo-btn ${geoCoords ? 'is-active' : ''}`}
              onClick={geoCoords ? () => setGeoCoords(null) : handleRequestLocation}
              disabled={geoLoading}
            >
              <CIcon icon={cilCompass} style={{ width: '13px', height: '13px' }} />
              <span>{geoLoading ? '...' : geoCoords ? 'GPS On' : 'Near Me'}</span>
            </button>
          </div>

          {nearbyLoading && nearbyMatches.length === 0 && matchesLoading ? (
            <HomeSkeletonStrip />
          ) : primaryNearbyList.length > 0 ? (
            <div className="mobile-home-carousel">
              {primaryNearbyList.map((match) => (
                <div key={`m-near-${match.id}`} className="mobile-home-carousel-card">
                  <MatchCard
                    match={match}
                    variant="compact"
                    onSelect={handleOpenMatch}
                    onToggleJoin={handleToggleJoin}
                    isActionLoading={matchActionLoading}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="mobile-home-empty">
              <p>No upcoming matches near {userCity} yet.</p>
              <Link to="/create-match" className="btn-inline-action">
                + Host one now
              </Link>
            </div>
          )}
        </section>

        {/* Horizontal Scrollable Secondary Section: Your Upcoming Squads */}
        {isAuthenticated && myUpcomingMatches.length > 0 && (
          <section className="mobile-home-section" aria-label="Your upcoming matches">
            <div className="mobile-home-section-head">
              <div>
                <h2>Your Next Matches</h2>
                <p>Upcoming squads you have joined or organized.</p>
              </div>
              <Link to="/my-matches" className="mobile-home-see-all">
                See all
              </Link>
            </div>

            <div className="mobile-home-carousel">
              {myUpcomingMatches.map((match) => (
                <div key={`m-up-${match.id}`} className="mobile-home-carousel-card">
                  <MatchCard
                    match={match}
                    variant="compact"
                    onSelect={handleOpenMatch}
                    onToggleJoin={handleToggleJoin}
                    isActionLoading={matchActionLoading}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Horizontal Scrollable Secondary Section: Recommended / Open Games */}
        <section className="mobile-home-section" aria-label="More matches for you">
          <div className="mobile-home-section-head">
            <div>
              <h2>{recommendedMatches.length > 0 ? 'Picked For Your Style' : 'Upcoming Sessions'}</h2>
              <p>Swipe to browse upcoming kickoff slots.</p>
            </div>
            <Link to="/find-matches" className="mobile-home-see-all">
              Explore all
            </Link>
          </div>

          {recommendedLoading && secondaryCarouselMatches.length === 0 ? (
            <HomeSkeletonStrip />
          ) : secondaryCarouselMatches.length > 0 ? (
            <div className="mobile-home-carousel">
              {secondaryCarouselMatches.map((match) => (
                <div key={`m-sec-${match.id}`} className="mobile-home-carousel-card">
                  <MatchCard
                    match={match}
                    variant="compact"
                    onSelect={handleOpenMatch}
                    onToggleJoin={handleToggleJoin}
                    isActionLoading={matchActionLoading}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="mobile-home-empty">
              <p>No upcoming sessions listed right now.</p>
              <Link to="/find-matches" className="btn-inline-action">
                Browse Explore
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* =================================================================
          DESKTOP HOME VIEW (> 768px — PRESERVED)
         ================================================================= */}
      <div className="dashboard-desktop-shell">
        {/* WELCOME SECTION */}
        <div className="dashboard-heading-row">
          <div className="heading-text">
            <h1>Welcome back!</h1>
            <br />
            <h1>
              <b>Ready for your next match??</b>
            </h1>
            <h3>Find your next game or create one for your squad.</h3>
          </div>

          <div className="dashboard-actions">
            <Link to="/find-matches" className="dashboard-btn find-btn">
              Find Matches
            </Link>

            <Link to="/create-match" className="dashboard-btn create-btn">
              + Create Match
            </Link>
          </div>
        </div>

        {/* MATCH FINDER */}
        <section className="match-finder">
          <div className="match-finder-fields">
            {/* LOCATION */}
            <div className="finder-field">
              <label>Location</label>

              <div
                role="button"
                tabIndex={0}
                aria-expanded={openDropdown === 'location'}
                aria-haspopup="listbox"
                className="finder-select"
                onKeyDown={handleTriggerKeyDown('location')}
                onClick={() =>
                  setOpenDropdown(openDropdown === 'location' ? null : 'location')
                }
              >
                <CIcon icon={cilLocationPin} className="finder-icon" />
                <span>{location}</span>
                <CIcon icon={cilChevronBottom} className="finder-chevron" />
              </div>

              {openDropdown === 'location' && (
                <div className="finder-dropdown">
                  <div
                    onClick={() => {
                      setLocation('Thane')
                      setOpenDropdown(null)
                    }}
                  >
                    Thane
                  </div>
                  <div
                    onClick={() => {
                      setLocation('Mumbai')
                      setOpenDropdown(null)
                    }}
                  >
                    Mumbai
                  </div>
                  <div
                    onClick={() => {
                      setLocation('Navi Mumbai')
                      setOpenDropdown(null)
                    }}
                  >
                    Navi Mumbai
                  </div>
                </div>
              )}
            </div>

            {/* DATE */}
            <div className="finder-field">
              <label>Date</label>

              <div
                role="button"
                tabIndex={0}
                aria-expanded={openDropdown === 'date'}
                aria-haspopup="listbox"
                className="finder-select"
                onKeyDown={handleTriggerKeyDown('date')}
                onClick={() => setOpenDropdown(openDropdown === 'date' ? null : 'date')}
              >
                <CIcon icon={cilCalendar} className="finder-icon" />
                <span>{date}</span>
                <CIcon icon={cilChevronBottom} className="finder-chevron" />
              </div>

              {openDropdown === 'date' && (
                <div className="finder-dropdown">
                  <div
                    onClick={() => {
                      setDate('Today')
                      setOpenDropdown(null)
                    }}
                  >
                    Today
                  </div>
                  <div
                    onClick={() => {
                      setDate('Tomorrow')
                      setOpenDropdown(null)
                    }}
                  >
                    Tomorrow
                  </div>
                  <div
                    onClick={() => {
                      setDate('This Weekend')
                      setOpenDropdown(null)
                    }}
                  >
                    This Weekend
                  </div>
                </div>
              )}
            </div>

            {/* FORMAT */}
            <div className="finder-field">
              <label>Format</label>

              <div
                role="button"
                tabIndex={0}
                aria-expanded={openDropdown === 'format'}
                aria-haspopup="listbox"
                className="finder-select"
                onKeyDown={handleTriggerKeyDown('format')}
                onClick={() => setOpenDropdown(openDropdown === 'format' ? null : 'format')}
              >
                <CIcon icon={cilFootball} className="finder-icon" />
                <span>{format}</span>
                <CIcon icon={cilChevronBottom} className="finder-chevron" />
              </div>

              {openDropdown === 'format' && (
                <div className="finder-dropdown">
                  <div
                    onClick={() => {
                      setFormat('5v5')
                      setOpenDropdown(null)
                    }}
                  >
                    5v5
                  </div>
                  <div
                    onClick={() => {
                      setFormat('7v7')
                      setOpenDropdown(null)
                    }}
                  >
                    7v7
                  </div>
                  <div
                    onClick={() => {
                      setFormat('11v11')
                      setOpenDropdown(null)
                    }}
                  >
                    11v11
                  </div>
                </div>
              )}
            </div>

            {/* SKILL */}
            <div className="finder-field">
              <label>Skill Level</label>

              <div
                role="button"
                tabIndex={0}
                aria-expanded={openDropdown === 'skill'}
                aria-haspopup="listbox"
                className="finder-select"
                onKeyDown={handleTriggerKeyDown('skill')}
                onClick={() => setOpenDropdown(openDropdown === 'skill' ? null : 'skill')}
              >
                <CIcon icon={cilChart} className="finder-icon" />
                <span>{skill}</span>
                <CIcon icon={cilChevronBottom} className="finder-chevron" />
              </div>

              {openDropdown === 'skill' && (
                <div className="finder-dropdown">
                  <div
                    onClick={() => {
                      setSkill('Beginner')
                      setOpenDropdown(null)
                    }}
                  >
                    Beginner
                  </div>
                  <div
                    onClick={() => {
                      setSkill('Intermediate')
                      setOpenDropdown(null)
                    }}
                  >
                    Intermediate
                  </div>
                  <div
                    onClick={() => {
                      setSkill('Advanced')
                      setOpenDropdown(null)
                    }}
                  >
                    Advanced
                  </div>
                </div>
              )}
            </div>

            {/* SEARCH BUTTON */}
            <button type="button" className="finder-search-btn" onClick={handleSearch}>
              <CIcon icon={cilSearch} />
              Search
            </button>
          </div>
        </section>
      </div>

      {/* MOBILE BOTTOM-SHEET / DETAILS MODAL */}
      {selectedMatchId && (
        <MatchDetailsModal
          match={detailState.id === selectedMatchId ? detailState.match : null}
          loading={detailState.id === selectedMatchId ? detailState.loading : true}
          error={detailState.id === selectedMatchId ? detailState.error : null}
          onRetry={() => loadDetail(selectedMatchId)}
          onClose={() => {
            setActionError(null)
            setSelectedMatchId('')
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

export default Dashboard
