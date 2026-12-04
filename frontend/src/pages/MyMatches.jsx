import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilPeople,
  cilFootball,
  cilCheckCircle,
  cilPlus,
  cilSearch,
} from '@coreui/icons'
import { useMatches } from '../context/useMatches'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const MyMatches = () => {
  const { matches, selectedMatch, setSelectedMatch, toggleJoinMatch, cancelMatch, user } =
    useMatches()
  const [activeTab, setActiveTab] = useState('joined') // 'joined' | 'organized' | 'past'

  // Tab 1: Joined Matches (User joined, not the organizer, not past)
  const joinedMatches = useMemo(() => {
    return matches.filter((m) => m.isJoined && !m.isOrganized && m.status !== 'past')
  }, [matches])

  // Tab 2: Organized Matches (Created by user, not past)
  const organizedMatches = useMemo(() => {
    return matches.filter((m) => m.isOrganized && m.status !== 'past')
  }, [matches])

  // Tab 3: Past Matches (Completed)
  const pastMatches = useMemo(() => {
    return matches.filter((m) => m.status === 'past' || m.date === 'Last Sunday')
  }, [matches])

  const currentTabMatches =
    activeTab === 'joined'
      ? joinedMatches
      : activeTab === 'organized'
        ? organizedMatches
        : pastMatches

  return (
    <div className="app-page-container">
      {/* HEADER SECTION */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">My Football Hub</h1>
          <p className="page-main-subtitle">
            Manage your booked slots, hosted friendly matches, and playing history for {user.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/find-matches" className="btn-modal-cancel" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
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
            <span className="metric-card-number">{user.matchesPlayed || 16}</span>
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

      {/* MATCHES GRID OR EMPTY STATE */}
      {currentTabMatches.length > 0 ? (
        <div className="matches-grid">
          {currentTabMatches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onSelect={(m) => setSelectedMatch(m)}
              onToggleJoin={toggleJoinMatch}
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
          onClose={() => setSelectedMatch(null)}
          onToggleJoin={toggleJoinMatch}
          onCancelMatch={cancelMatch}
        />
      )}
    </div>
  )
}

export default MyMatches
