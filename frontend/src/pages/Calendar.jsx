import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilCalendar, cilPlus, cilSearch } from '@coreui/icons'
import { useMatches } from '../context/useMatches'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const DATE_SECTIONS = ['Today', 'Tomorrow', 'This Weekend']

const Calendar = () => {
  const { matches, selectedMatch, setSelectedMatch, toggleJoinMatch, cancelMatch } = useMatches()
  const [filterView, setFilterView] = useState('all') // 'all' | 'my_games'

  const activeMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.status === 'past') return false
      if (filterView === 'my_games') return m.isJoined || m.isOrganized
      return true
    })
  }, [matches, filterView])

  return (
    <div className="app-page-container">
      {/* HEADER SECTION */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Match Calendar</h1>
          <p className="page-main-subtitle">
            Upcoming casual football schedule across Thane, Mumbai & Navi Mumbai.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/create-match" className="dashboard-btn create-btn">
            <CIcon icon={cilPlus} style={{ width: '14px', height: '14px' }} className="me-1" />
            Host Match
          </Link>
        </div>
      </div>

      {/* FILTER TOGGLE BUTTONS */}
      <div className="my-matches-tabs-bar">
        <button
          type="button"
          className={`tab-btn ${filterView === 'all' ? 'tab-active' : ''}`}
          onClick={() => setFilterView('all')}
        >
          All Scheduled Matches
        </button>

        <button
          type="button"
          className={`tab-btn ${filterView === 'my_games' ? 'tab-active' : ''}`}
          onClick={() => setFilterView('my_games')}
        >
          My Booked & Hosted Games
        </button>
      </div>

      {/* DATE TIMELINE SECTIONS */}
      {DATE_SECTIONS.map((dateKey) => {
        const dateMatches = activeMatches.filter((m) => m.date === dateKey)
        if (dateMatches.length === 0) return null

        return (
          <div key={dateKey} className="calendar-date-group">
            <div className="calendar-date-header">
              <span className="calendar-date-badge">
                <CIcon icon={cilCalendar} className="inline me-1" style={{ width: '13px', height: '13px' }} />
                {dateKey}
              </span>
              <span className="calendar-date-count">
                {dateMatches.length} match{dateMatches.length > 1 ? 'es' : ''} scheduled
              </span>
            </div>

            <div className="matches-grid">
              {dateMatches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onSelect={(m) => setSelectedMatch(m)}
                  onToggleJoin={toggleJoinMatch}
                />
              ))}
            </div>
          </div>
        )
      })}

      {activeMatches.length === 0 && (
        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">📅</div>
          <h3 className="empty-state-title">No Matches on Schedule</h3>
          <p className="empty-state-description">
            {filterView === 'my_games'
              ? "You don't have any booked games in your schedule. Explore upcoming matches to join."
              : 'There are no active matches scheduled for the selected view.'}
          </p>
          <div className="empty-state-actions">
            <Link to="/find-matches" className="dashboard-btn find-btn">
              <CIcon icon={cilSearch} style={{ width: '14px', height: '14px' }} className="me-1" />
              Discover Matches
            </Link>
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

export default Calendar
