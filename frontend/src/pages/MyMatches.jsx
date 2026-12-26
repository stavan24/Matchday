import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilPeople,
  cilFootball,
  cilCheckCircle,
  cilPlus,
  cilSearch,
  cilWarning,
  cilReload,
  cilChatBubble,
} from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { useMatches } from '../context/useMatches'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import Seo from '../components/seo/Seo'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const isPastMatch = (match) => {
  if (!match) return false
  if (match.status === 'past' || match.status === 'completed') return true
  if (match.kickoffAt && new Date(match.kickoffAt) <= new Date()) return true
  return false
}

const MyMatches = () => {
  const { isAuthenticated, user: authUser } = useAuth()
  const {
    myMatches,
    myMatchesLoading,
    myMatchesError,
    fetchMyMatches,
    joinMatch,
    leaveMatch,
    cancelApiMatch,
    matchActionLoading,
    selectedMatch,
    setSelectedMatch,
  } = useMatches()

  const [activeTab, setActiveTab] = useState('joined') // 'joined' | 'organized' | 'past'
  const [actionError, setActionError] = useState(null)

  useEffect(() => {
    if (!isAuthenticated) return undefined
    const timer = setTimeout(() => {
      fetchMyMatches()
    }, 0)
    return () => clearTimeout(timer)
  }, [isAuthenticated, fetchMyMatches])

  // Tab 1: Joined Matches (User joined, not the organizer, upcoming)
  const joinedMatches = useMemo(() => {
    return myMatches.filter(
      (m) => m.isJoined && !m.isOrganized && !isPastMatch(m) && m.status !== 'cancelled'
    )
  }, [myMatches])

  // Tab 2: Organized Matches (Created by user, upcoming)
  const organizedMatches = useMemo(() => {
    return myMatches.filter(
      (m) => m.isOrganized && !isPastMatch(m) && m.status !== 'cancelled'
    )
  }, [myMatches])

  // Tab 3: Past Matches (Completed / Ended / Cancelled)
  const pastMatches = useMemo(() => {
    return myMatches.filter((m) => isPastMatch(m) || m.status === 'cancelled')
  }, [myMatches])

  const currentTabMatches =
    activeTab === 'joined'
      ? joinedMatches
      : activeTab === 'organized'
        ? organizedMatches
        : pastMatches

  const handleSelectMatch = (match) => {
    setActionError(null)
    setSelectedMatch(match)
  }

  const handleCloseModal = () => {
    setActionError(null)
    setSelectedMatch(null)
  }

  const handleToggleJoin = async (matchId) => {
    if (!isAuthenticated || !matchId) return
    setActionError(null)

    const targetMatch =
      (selectedMatch?.id === matchId && selectedMatch) ||
      myMatches.find((m) => m.id === matchId)

    try {
      const updated = targetMatch?.isJoined
        ? await leaveMatch(matchId)
        : await joinMatch(matchId)

      if (updated && !updated.isJoined && !updated.isOrganized) {
        setSelectedMatch(null)
      }
    } catch (err) {
      setActionError(err.message || 'Unable to update match registration.')
    }
  }

  const handleCancelMatch = async (matchId) => {
    if (!isAuthenticated || !matchId) return
    setActionError(null)
    try {
      await cancelApiMatch(matchId)
      setSelectedMatch(null)
    } catch (err) {
      setActionError(err.message || 'Unable to cancel match.')
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="app-page-container">
        <Seo
          title="My Matches | MatchDay"
          description="View your joined and hosted football matches on MatchDay."
          canonicalPath={null}
          noindex
        />
        <div className="page-header-row">
          <div>
            <h1 className="page-main-title">My Football Hub</h1>
            <p className="page-main-subtitle">
              Sign in to view your joined matches, hosted games, and playing history.
            </p>
          </div>
        </div>

        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">⚽</div>
          <h3 className="empty-state-title">Sign In Required</h3>
          <p className="empty-state-description">
            Log in to your MatchDay account to see the matches you have joined or hosted.
          </p>
          <div className="empty-state-actions">
            <Link
              to="/login"
              state={{ from: '/my-matches' }}
              className="dashboard-btn find-btn"
            >
              Sign In
            </Link>
            <Link to="/find-matches" className="btn-modal-cancel">
              Browse Matches
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app-page-container">
      <Seo
        title="My Matches | MatchDay"
        description="Manage your booked slots, hosted matches, and past game history on MatchDay."
        canonicalPath={null}
        noindex
      />
      {/* HEADER SECTION */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">My Football Hub</h1>
          <p className="page-main-subtitle">
            Manage your booked slots, hosted friendly matches, and playing history for{' '}
            {authUser?.name || 'Player'}.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/messages?tab=groups"
            className="btn-modal-cancel"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <CIcon icon={cilChatBubble} style={{ width: '13px', height: '13px' }} />
            Squad Chats
          </Link>

          <Link
            to="/find-matches"
            className="btn-modal-cancel"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <CIcon icon={cilSearch} style={{ width: '13px', height: '13px' }} />
            Find Games
          </Link>

          <Link to="/create-match" className="dashboard-btn create-btn">
            <CIcon icon={cilPlus} style={{ width: '14px', height: '14px' }} className="me-1" />
            Host Match
          </Link>
        </div>
      </div>

      {/* METRIC SUMMARY CARDS */}
      <div className="my-matches-metrics-row">
        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilFootball} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">{joinedMatches.length}</span>
            <span className="metric-card-title">Joined Upcoming Matches</span>
          </div>
        </div>

        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilPeople} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">{organizedMatches.length}</span>
            <span className="metric-card-title">Matches Hosted by You</span>
          </div>
        </div>

        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilCheckCircle} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">{authUser?.matchesPlayed ?? 0}</span>
            <span className="metric-card-title">Career Matches Played</span>
          </div>
        </div>
      </div>

      {/* TABS BAR */}
      <div className="my-matches-tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'joined' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('joined')}
        >
          Joined Matches
          <span className="tab-count-pill">{joinedMatches.length}</span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === 'organized' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('organized')}
        >
          Organized by Me
          <span className="tab-count-pill">{organizedMatches.length}</span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === 'past' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('past')}
        >
          Match History & Past
          <span className="tab-count-pill">{pastMatches.length}</span>
        </button>
      </div>

      {/* MATCHES GRID OR LOADING / ERROR / EMPTY STATE */}
      {myMatchesLoading ? (
        <div className="discovery-loading-state">
          <div className="loading-spinner" />
          <p>Loading your matches...</p>
        </div>
      ) : myMatchesError ? (
        <div className="discovery-error-state">
          <CIcon icon={cilWarning} style={{ width: '28px', height: '28px' }} />
          <h3>Unable to Load Your Matches</h3>
          <p>{myMatchesError}</p>
          <button
            type="button"
            className="dashboard-btn find-btn"
            onClick={() => fetchMyMatches()}
          >
            <CIcon icon={cilReload} style={{ width: '14px', height: '14px' }} className="me-1" />
            Retry
          </button>
        </div>
      ) : currentTabMatches.length > 0 ? (
        <div className="matches-grid">
          {currentTabMatches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onSelect={handleSelectMatch}
              secondaryAction={
                <Link
                  to={`/messages?group=${encodeURIComponent(match.id)}`}
                  className="btn-modal-cancel"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap',
                    textDecoration: 'none',
                  }}
                >
                  <CIcon icon={cilChatBubble} style={{ width: '13px', height: '13px' }} />
                  Chat
                </Link>
              }
            />
          ))}
        </div>
      ) : (
        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">⚽</div>
          <h3 className="empty-state-title">
            {activeTab === 'joined'
              ? 'No Joined Matches Yet'
              : activeTab === 'organized'
                ? "You Haven't Hosted Any Matches Yet"
                : 'No Past Matches Recorded'}
          </h3>
          <p className="empty-state-description">
            {activeTab === 'joined'
              ? 'Browse open casual games across Thane and Mumbai to reserve your slot on the pitch.'
              : activeTab === 'organized'
                ? 'Host your own casual friendly match, set your turf rules, and recruit local players.'
                : 'Completed matches and career history will automatically appear here.'}
          </p>
          <div className="empty-state-actions">
            {activeTab === 'joined' ? (
              <Link to="/find-matches" className="dashboard-btn find-btn">
                Discover Matches
              </Link>
            ) : (
              <Link to="/create-match" className="dashboard-btn create-btn">
                + Host Your First Match
              </Link>
            )}
          </div>
        </div>
      )}

      {/* MATCH DETAILS MODAL */}
      {selectedMatch && (
        <MatchDetailsModal
          match={selectedMatch}
          onClose={handleCloseModal}
          onToggleJoin={handleToggleJoin}
          onCancelMatch={handleCancelMatch}
          actionLoading={matchActionLoading}
          actionError={actionError}
        />
      )}
    </div>
  )
}

export default MyMatches
