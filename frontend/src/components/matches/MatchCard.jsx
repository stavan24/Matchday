const MatchCard = ({ match, onSelect }) => {
  return (
    <div className="match-card" onClick={() => onSelect(match)}>
      {/* FORMAT BADGE */}
      <div className="match-card-badge-row">
        <span className="badge badge-format">{match.format}</span>
      </div>

      {/* MATCH TITLE */}
      <h3 className="match-card-title">{match.title}</h3>

      {/* DATE & TIME */}
      <p className="match-card-datetime">
        <span className="match-card-date">{match.date}</span>
        <span className="match-card-time-sep">·</span>
        <span className="match-card-time">{match.time}</span>
      </p>

      {/* FULL-WIDTH DETAILS BUTTON */}
      <button
        type="button"
        className="btn-card-details-full"
        onClick={(e) => {
          e.stopPropagation()
          onSelect(match)
        }}
      >
        Details
      </button>
    </div>
  )
}

export default MatchCard
