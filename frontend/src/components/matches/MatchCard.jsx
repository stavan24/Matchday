import { useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilCheck } from '@coreui/icons'
import { useAuth } from '../../context/useAuth'

const MatchCard = ({
  match,
  onSelect,
  onToggleJoin = null,
  isActionLoading = false,
  secondaryAction = null,
  showReasons = false,
  variant = 'default', // 'default' | 'compact'
}) => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const hasDistance =
    typeof match.distanceKm === 'number' && Number.isFinite(match.distanceKm)
  const reasons =
    showReasons && Array.isArray(match.recommendationReasons)
      ? match.recommendationReasons
      : []

  const isUpcoming = match.status === 'upcoming'
  const isFull = typeof match.availableSlots === 'number' && match.availableSlots <= 0
  const isClosed =
    !isUpcoming ||
    (match.kickoffAt ? new Date(match.kickoffAt) <= new Date() : false)

  const handlePrimaryAction = (e) => {
    e.stopPropagation()
    if (!onToggleJoin) {
      onSelect(match)
      return
    }
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (match.isOrganized || isClosed || (isFull && !match.isJoined)) {
      onSelect(match)
      return
    }
    onToggleJoin(match.id)
  }

  const slotsBadgeText = !isUpcoming
    ? match.status === 'cancelled'
      ? 'Cancelled'
      : 'Ended'
    : isFull
      ? 'Full'
      : `${match.availableSlots} left`

  const slotsBadgeClass = !isUpcoming || isFull ? 'match-slots-full' : 'match-slots-open'

  const renderMobileActionLabel = () => {
    if (isActionLoading) return '...'
    if (match.isOrganized) return 'Host'
    if (isClosed) return 'Closed'
    if (match.isJoined) return 'Joined'
    if (isFull) return 'Full'
    return 'Join'
  }

  const mobileBtnClass = match.isOrganized
    ? 'btn-card-mobile-action is-host'
    : match.isJoined
      ? 'btn-card-mobile-action is-joined'
      : isClosed || isFull
        ? 'btn-card-mobile-action is-disabled'
        : 'btn-card-mobile-action is-primary'

  return (
    <div
      role="button"
      tabIndex={0}
      className={`match-card ${variant === 'compact' ? 'match-card-compact' : ''}`}
      onClick={() => onSelect(match)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(match)
        }
      }}
    >
      {/* FORMAT & STATUS/DISTANCE BADGES */}
      <div className="match-card-badge-row">
        <span className="badge badge-format">{match.format}</span>
        {match.skill && <span className="badge badge-skill">{match.skill}</span>}
        {hasDistance && (
          <span className="match-distance-pill">
            {match.distanceKm.toFixed(1)} km
          </span>
        )}
        <span className={`match-card-mobile-slots ${slotsBadgeClass}`}>
          {slotsBadgeText}
        </span>
      </div>

      {/* MATCH TITLE */}
      <h3 className="match-card-title">{match.title}</h3>

      {/* VENUE / LOCATION */}
      {match.venue && (
        <p className="match-card-venue">
          {match.venue} · {match.location}
        </p>
      )}

      {/* DATE, TIME & SLOTS */}
      <div className="match-card-bottom-row">
        <p className="match-card-datetime">
          <span className="match-card-date">{match.date}</span>
          <span className="match-card-time-sep">·</span>
          <span className="match-card-time">{match.time}</span>
          {typeof match.availableSlots === 'number' && match.status === 'upcoming' && (
            <span className="match-card-desktop-slots">
              <span className="match-card-time-sep"> · </span>
              <span className={match.availableSlots > 0 ? 'match-slots-open' : 'match-slots-full'}>
                {match.availableSlots > 0
                  ? `${match.availableSlots} slot${match.availableSlots === 1 ? '' : 's'} left`
                  : 'Full'}
              </span>
            </span>
          )}
        </p>

        {/* Compact Mobile Primary Action */}
        <button
          type="button"
          className={mobileBtnClass}
          disabled={isActionLoading || (!onToggleJoin && false) || ((isClosed || isFull) && !match.isJoined && !match.isOrganized)}
          onClick={handlePrimaryAction}
          aria-label={`${renderMobileActionLabel()} ${match.title}`}
        >
          {match.isJoined && !match.isOrganized && (
            <CIcon icon={cilCheck} style={{ width: '13px', height: '13px' }} />
          )}
          <span>{onToggleJoin ? renderMobileActionLabel() : 'View'}</span>
        </button>
      </div>

      {/* TRANSPARENT RECOMMENDATION REASONS (DESKTOP) */}
      {reasons.length > 0 && (
        <div className="match-reasons-row">
          {reasons.map((reason) => (
            <span key={reason} className="match-reason-tag">
              {reason}
            </span>
          ))}
        </div>
      )}

      {/* DESKTOP ACTIONS */}
      <div
        className="match-card-desktop-actions"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="btn-card-details-full"
          onClick={() => onSelect(match)}
        >
          Details
        </button>
        {secondaryAction}
      </div>
    </div>
  )
}

export default MatchCard
