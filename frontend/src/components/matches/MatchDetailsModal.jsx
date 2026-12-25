import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilX,
  cilLocationPin,
  cilCalendar,
  cilClock,
  cilPeople,
  cilCheck,
  cilStar,
  cilInfo,
  cilWarning,
  cilReload,
  cilChatBubble,
} from '@coreui/icons'

const MatchDetailsModal = ({
  match,
  loading = false,
  error = null,
  onRetry,
  onClose,
  onToggleJoin,
  onCancelMatch,
  readOnly = false,
  actionLoading = false,
  actionError = null,
}) => {
  const navigate = useNavigate()

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (!match && !loading && !error) return null

  const isFull = match ? match.availableSlots <= 0 : false
  const isJoined = match ? !!match.isJoined : false
  const isClosed = match
    ? match.status !== 'upcoming' ||
      (match.kickoffAt ? new Date(match.kickoffAt) <= new Date() : false)
    : false
  const capacityPct = match
    ? Math.min(100, Math.round((match.registeredPlayers / match.totalCapacity) * 100))
    : 0

  return (
    <div className="match-modal-backdrop" onClick={onClose}>
      <div
        className="match-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="bottom-sheet-handle" aria-hidden="true" />
        {/* MODAL HEADER */}
        <div className="match-modal-header">
          <div className="match-modal-badges">
            {match ? (
              <>
                <span className="badge badge-format">{match.format}</span>
                <span className="badge badge-skill">{match.skill}</span>
                {isFull ? (
                  <span className="status-pill status-full">Match Full</span>
                ) : (
                  <span className="status-pill status-open">
                    {match.availableSlots} slot{match.availableSlots > 1 ? 's' : ''} available
                  </span>
                )}
              </>
            ) : (
              <span className="badge badge-format">
                {loading ? 'Loading Match...' : 'Match Details'}
              </span>
            )}
          </div>

          <button
            type="button"
            className="match-modal-close-btn"
            onClick={onClose}
            aria-label="Close match details"
          >
            <CIcon icon={cilX} />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="match-modal-body">
          {loading ? (
            <div className="modal-status-state" role="status">
              <div className="discovery-spinner" aria-hidden="true" />
              <p className="empty-state-description">Loading match details...</p>
            </div>
          ) : error ? (
            <div className="modal-status-state" role="alert">
              <div className="error-state-icon-box">
                <CIcon icon={cilWarning} />
              </div>
              <h3 className="empty-state-title">Unable to Load Match Details</h3>
              <p className="empty-state-description">{error}</p>
              {onRetry && (
                <button type="button" className="dashboard-btn find-btn" onClick={onRetry}>
                  <CIcon icon={cilReload} className="me-1 inline-block" style={{ width: '14px', height: '14px' }} />
                  Retry
                </button>
              )}
            </div>
          ) : (
            <>
              {/* TITLE & FEE */}
              <div className="match-modal-title-row">
                <div>
                  <h2 className="match-modal-title">{match.title}</h2>
                  <div className="match-modal-venue-row">
                    <CIcon icon={cilLocationPin} className="match-modal-icon" />
                    <span>
                      <strong>{match.venue}</strong> — {match.location}
                    </span>
                  </div>
                  {match.address && (
                    <div className="match-modal-address-text">{match.address}</div>
                  )}
                </div>
                <div className="match-modal-fee-badge">
                  <span className="fee-label">Fee</span>
                  <span className="fee-amount">{match.fee}</span>
                </div>
              </div>

              {/* DATE & TIME METRICS */}
              <div className="match-modal-metrics-grid">
                <div className="metric-box">
                  <CIcon icon={cilCalendar} className="metric-icon" />
                  <div>
                    <div className="metric-label">Date</div>
                    <div className="metric-value">{match.date}</div>
                  </div>
                </div>

                <div className="metric-box">
                  <CIcon icon={cilClock} className="metric-icon" />
                  <div>
                    <div className="metric-label">Kickoff Time</div>
                    <div className="metric-value">{match.time}</div>
                  </div>
                </div>

                <div className="metric-box">
                  <CIcon icon={cilPeople} className="metric-icon" />
                  <div>
                    <div className="metric-label">Capacity</div>
                    <div className="metric-value">
                      {match.registeredPlayers} / {match.totalCapacity} Players
                    </div>
                  </div>
                </div>
              </div>

              {/* CAPACITY PROGRESS */}
              <div className="match-modal-capacity-card">
                <div className="capacity-bar-header">
                  <span>Squad Capacity Progress</span>
                  <span className="capacity-highlight">
                    {match.availableSlots > 0
                      ? `${match.availableSlots} open spot${match.availableSlots > 1 ? 's' : ''}`
                      : 'Roster full'}
                  </span>
                </div>
                <div className="capacity-bar-track">
                  <div
                    className={`capacity-bar-fill ${
                      isFull ? 'fill-full' : match.availableSlots <= 2 ? 'fill-urgent' : 'fill-normal'
                    }`}
                    style={{ width: `${capacityPct}%` }}
                  />
                </div>
              </div>

              {/* MATCH DESCRIPTION & GUIDELINES */}
              <div className="match-modal-section">
                <h4 className="section-heading">
                  <CIcon icon={cilInfo} className="section-icon" />
                  Match Information &amp; Rules
                </h4>
                <p className="match-modal-description">{match.description}</p>
                {match.rules && (
                  <p className="match-modal-subnote">
                    <strong>Rules:</strong> {match.rules}
                  </p>
                )}
                {match.instructions && (
                  <p className="match-modal-subnote">
                    <strong>Instructions:</strong> {match.instructions}
                  </p>
                )}
              </div>

              {/* AMENITIES */}
              {match.amenities && match.amenities.length > 0 && (
                <div className="match-modal-section">
                  <h4 className="section-heading">Venue Amenities</h4>
                  <div className="amenities-wrap">
                    {match.amenities.map((item, idx) => (
                      <span key={idx} className="amenity-pill">
                        ✓ {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* ORGANIZER PROFILE */}
              <div className="match-modal-section">
                <h4 className="section-heading">Match Host</h4>
                {(() => {
                  const organizerProfileId = match.organizerId || match.organizer?.id
                  const organizerContent = (
                    <>
                      <img
                        src={match.organizer?.avatar || '/avatar.svg'}
                        alt={match.organizer?.name}
                        className="organizer-avatar"
                      />
                      <div className="organizer-info">
                        <div className="organizer-name-row">
                          <span className="organizer-name">{match.organizer?.name}</span>
                          <span className="organizer-badge">{match.organizer?.role || 'Host'}</span>
                        </div>
                        <div className="organizer-stats">
                          <span className="organizer-rating">
                            <CIcon icon={cilStar} className="star-icon" />
                            {match.organizer?.rating || '4.8'}
                          </span>
                          <span className="stat-separator">•</span>
                          <span>{match.organizer?.matchesHosted ?? 0} matches hosted</span>
                        </div>
                      </div>
                    </>
                  )

                  return organizerProfileId ? (
                    <Link
                      to={`/players/${organizerProfileId}`}
                      onClick={onClose}
                      className="organizer-card organizer-card-link"
                      title={`View ${match.organizer?.name || 'Host'}'s profile`}
                    >
                      {organizerContent}
                    </Link>
                  ) : (
                    <div className="organizer-card">{organizerContent}</div>
                  )
                })()}
              </div>

              {/* REGISTERED SQUAD */}
              <div className="match-modal-section">
                <div className="squad-header-row">
                  <h4 className="section-heading">
                    Squad Lineup ({match.registeredPlayers} / {match.totalCapacity})
                  </h4>
                </div>

                <div className="squad-grid">
                  {(match.players || []).map((player, idx) => {
                    const chipContent = (
                      <>
                        <span className="player-num">#{player.number || idx + 1}</span>
                        <div className="player-meta">
                          <span className="player-name">{player.name}</span>
                          <span className="player-pos">{player.position || 'Player'}</span>
                        </div>
                      </>
                    )

                    return player.userId ? (
                      <Link
                        key={player.id || idx}
                        to={`/players/${player.userId}`}
                        onClick={onClose}
                        className="player-chip player-chip-link"
                        title={`View ${player.name}'s profile`}
                      >
                        {chipContent}
                      </Link>
                    ) : (
                      <div key={player.id || idx} className="player-chip">
                        {chipContent}
                      </div>
                    )
                  })}

                  {Array.from({ length: Math.max(0, match.availableSlots) }).map((_, idx) => (
                    <div key={`open_${idx}`} className="player-chip open-slot-chip">
                      <span className="player-num empty-num">?</span>
                      <span className="player-name empty-slot-text">Open Slot</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* MODAL FOOTER */}
        {actionError && (
          <div className="modal-action-error" role="alert">
            <CIcon icon={cilWarning} style={{ width: '15px', height: '15px', flexShrink: 0 }} />
            <span>{actionError}</span>
          </div>
        )}

        <div className="match-modal-footer">
          <button
            type="button"
            className="btn-modal-cancel"
            onClick={onClose}
            disabled={actionLoading}
          >
            Close
          </button>

          {!loading && !error && match && !readOnly && (match.isOrganized || isJoined) && (
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={() => {
                onClose()
                navigate(`/messages?group=${encodeURIComponent(match.id)}`)
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <CIcon icon={cilChatBubble} style={{ width: '14px', height: '14px' }} />
              <span>Match Chat</span>
            </button>
          )}

          {!loading && !error && match && (
            isClosed ? (
              <button type="button" className="btn-modal-full" disabled>
                Match Ended
              </button>
            ) : readOnly ? (
              <Link
                to="/login"
                className="btn-modal-join"
                style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}
                onClick={onClose}
              >
                Sign in to Join
              </Link>
            ) : match.isOrganized ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="host-indicator-pill">★ You are hosting this match</span>
                {onCancelMatch && (
                  <button
                    type="button"
                    className="btn-modal-delete-match"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to cancel and remove this match?')) {
                        onCancelMatch(match.id)
                        onClose()
                      }
                    }}
                  >
                    Cancel Match
                  </button>
                )}
              </div>
            ) : isJoined ? (
              <button
                type="button"
                className="btn-modal-joined"
                disabled={actionLoading}
                onClick={() => onToggleJoin && onToggleJoin(match.id)}
              >
                <CIcon icon={cilCheck} className="joined-check-icon" />
                {actionLoading ? 'Leaving...' : 'Joined (Click to Leave)'}
              </button>
            ) : isFull ? (
              <button type="button" className="btn-modal-full" disabled>
                Match Capacity Reached
              </button>
            ) : (
              <button
                type="button"
                className="btn-modal-join"
                disabled={actionLoading}
                onClick={() => onToggleJoin && onToggleJoin(match.id)}
              >
                {actionLoading ? 'Joining...' : `Join Match (${match.fee})`}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )
}

export default MatchDetailsModal
