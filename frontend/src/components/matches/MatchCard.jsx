const MatchCard = ({
  match,
  onSelect,
  secondaryAction = null,
  showReasons = false,
}) => {
  const hasDistance =
    typeof match.distanceKm === 'number' && Number.isFinite(match.distanceKm)
  const reasons =
    showReasons && Array.isArray(match.recommendationReasons)
      ? match.recommendationReasons
      : []

  return (
    <div className="match-card" onClick={() => onSelect(match)}>
      {/* FORMAT & STATUS/DISTANCE BADGES */}
      <div className="match-card-badge-row">
        <span className="badge badge-format">{match.format}</span>
        {match.skill && <span className="badge badge-skill">{match.skill}</span>}
        {hasDistance && (
          <span className="match-distance-pill">
            {match.distanceKm.toFixed(1)} km away
          </span>
        )}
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
      <p className="match-card-datetime">
        <span className="match-card-date">{match.date}</span>
        <span className="match-card-time-sep">·</span>
        <span className="match-card-time">{match.time}</span>
        {typeof match.availableSlots === 'number' && match.status === 'upcoming' && (
          <>
            <span className="match-card-time-sep">·</span>
            <span
              className={
                match.availableSlots > 0 ? 'match-slots-open' : 'match-slots-full'
              }
            >
              {match.availableSlots > 0
                ? `${match.availableSlots} slot${match.availableSlots === 1 ? '' : 's'} left`
                : 'Full'}
            </span>
          </>
        )}
      </p>

      {/* TRANSPARENT RECOMMENDATION REASONS (ONLY WHEN PRESENT & REQUESTED) */}
      {reasons.length > 0 && (
        <div className="match-reasons-row">
          {reasons.map((reason) => (
            <span key={reason} className="match-reason-tag">
              {reason}
            </span>
          ))}
        </div>
      )}

      {/* ACTIONS */}
      <div
        className="flex items-center gap-2"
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
