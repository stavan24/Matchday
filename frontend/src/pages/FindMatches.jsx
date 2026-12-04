import { useState, useMemo } from 'react'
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
} from '@coreui/icons'
import { useMatches } from '../context/useMatches'
import MatchCard from '../components/matches/MatchCard'
import MatchDetailsModal from '../components/matches/MatchDetailsModal'
import '../components/matches/matches.css'

const LOCATIONS = ['All', 'Thane', 'Mumbai', 'Navi Mumbai']
const DATES = ['All', 'Today', 'Tomorrow', 'This Weekend']
const FORMATS = ['All', '5v5', '7v7', '11v11']
const SKILLS = ['All', 'Beginner', 'Intermediate', 'Advanced']

const FindMatches = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { matches, selectedMatch, setSelectedMatch, toggleJoinMatch } = useMatches()

  // Read filter values directly from URL searchParams
  const locationFilter = searchParams.get('location') || 'All'
  const dateFilter = searchParams.get('date') || 'All'
  const formatFilter = searchParams.get('format') || 'All'
  const skillFilter = searchParams.get('skill') || 'All'
  const queryParam = searchParams.get('q') || ''

  // Controlled input for immediate typing feedback
  const [searchInput, setSearchInput] = useState(queryParam)

  // Direct match link support via URL ?matchId=...
  const matchIdParam = searchParams.get('matchId')
  const activeModalMatch =
    selectedMatch || (matchIdParam ? matches.find((m) => m.id === matchIdParam) : null)

  const handleSearchChange = (value) => {
    setSearchInput(value)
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
    setSearchInput('')
    setSearchParams({}, { replace: true })
  }

  // Combined filtering logic
  const filteredMatches = useMemo(() => {
    const q = (searchParams.get('q') || searchInput || '').toLowerCase().trim()

    return matches.filter((match) => {
      // Location
      if (locationFilter !== 'All' && match.location !== locationFilter) {
        return false
      }

      // Date
      if (dateFilter !== 'All' && match.date !== dateFilter) {
        return false
      }

      // Format
      if (formatFilter !== 'All' && match.format !== formatFilter) {
        return false
      }

      // Skill
      if (skillFilter !== 'All' && match.skill !== skillFilter) {
        return false
      }

      // Search Query
      if (q) {
        const titleMatch = match.title.toLowerCase().includes(q)
        const venueMatch = match.venue.toLowerCase().includes(q)
        const locationMatch = match.location.toLowerCase().includes(q)
        const formatMatch = match.format.toLowerCase().includes(q)
        if (!titleMatch && !venueMatch && !locationMatch && !formatMatch) {
          return false
        }
      }

      return true
    })
  }, [matches, locationFilter, dateFilter, formatFilter, skillFilter, searchParams, searchInput])

  const hasActiveFilters =
    locationFilter !== 'All' ||
    dateFilter !== 'All' ||
    formatFilter !== 'All' ||
    skillFilter !== 'All' ||
    searchInput.trim() !== ''

  const handleCloseModal = () => {
    setSelectedMatch(null)
    if (matchIdParam) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('matchId')
      setSearchParams(newParams, { replace: true })
    }
  }

  return (
    <div className="find-matches-page">
      {/* HEADER SECTION */}
      <div className="discovery-header-row">
        <div>
          <h1 className="discovery-title">Discover Matches</h1>
          <p className="discovery-subtitle">
            Find and join casual friendly football matches in Thane, Mumbai & Navi Mumbai.
          </p>
        </div>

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
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            {searchInput && (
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

            {searchInput.trim() && (
              <span className="active-chip">
                Query: &ldquo;{searchInput}&rdquo;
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
          Showing <strong>{filteredMatches.length}</strong> available match
          {filteredMatches.length === 1 ? '' : 'es'}
        </span>
      </div>

      {/* MATCH CARDS GRID OR EMPTY STATE */}
      {filteredMatches.length > 0 ? (
        <div className="matches-grid">
          {filteredMatches.map((match) => (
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
          <h3 className="empty-state-title">No Matches Found</h3>
          <p className="empty-state-description">
            We couldn&apos;t find any matches matching your current filter settings. Try adjusting
            your filters or search terms.
          </p>
          <div className="empty-state-actions">
            <button
              type="button"
              className="dashboard-btn find-btn"
              onClick={handleClearFilters}
            >
              Reset All Filters
            </button>
            <Link to="/create-match" className="dashboard-btn create-btn">
              + Host a Match Instead
            </Link>
          </div>
        </div>
      )}

      {/* MATCH DETAILS MODAL */}
      {activeModalMatch && (
        <MatchDetailsModal
          match={activeModalMatch}
          onClose={handleCloseModal}
          onToggleJoin={toggleJoinMatch}
        />
      )}
    </div>
  )
}

export default FindMatches
