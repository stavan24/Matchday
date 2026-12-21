import CIcon from '@coreui/icons-react'
import { cilLocationPin, cilCalendar, cilFootball, cilStar } from '@coreui/icons'

const formatMemberSince = (createdAt) => {
  if (!createdAt) return null
  const parsed = new Date(createdAt)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  })
}

const PlayerProfileCard = ({ player, actions = null, onOpenFollowList = null }) => {
  if (!player) return null

  const memberSince = formatMemberSince(player.createdAt)
  const locationHidden = Boolean(player.privacyApplied?.locationAndBioHidden)
  const statsHidden = Boolean(player.privacyApplied?.statsHidden)
  const isAvailable = (player.availability?.status || 'available') === 'available'
  const availDays = Array.isArray(player.availability?.preferredDays)
    ? player.availability.preferredDays
    : []

  return (
    <div className="player-profile-card">
      <div className="player-profile-top">
        <div className="player-profile-identity">
          <div className="player-profile-avatar-wrap">
            <img
              src={player.avatar || '/avatar.svg'}
              alt={`${player.name || 'Player'} avatar`}
              className="player-profile-avatar"
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/avatar.svg')) {
                  e.currentTarget.src = '/avatar.svg'
                }
              }}
            />
          </div>

          <div className="player-profile-headings">
            <h2 className="player-profile-name">{player.name || 'MatchDay Player'}</h2>
            <p className="player-profile-tag">{player.tag || '@player'}</p>

            <div className="player-profile-badges">
              <span className="badge badge-format">
                {player.preferredPosition || 'Midfielder'}
              </span>
              <span className="badge badge-skill">
                {player.skillLevel || 'Intermediate'}
              </span>
              {player.preferredFormat && (
                <span className="badge badge-format-soft">{player.preferredFormat}</span>
              )}
              {player.preferredFoot && player.preferredFoot !== 'Unspecified' && (
                <span className="badge badge-format-soft">{player.preferredFoot} Foot</span>
              )}
              <span
                className={`availability-status-pill ${isAvailable ? 'available' : 'unavailable'}`}
              >
                {isAvailable ? 'Looking for matches' : 'Not currently available'}
              </span>
            </div>

            {availDays.length > 0 && (
              <div className="player-profile-meta-row" style={{ marginTop: '6px' }}>
                <span className="player-profile-meta-item">
                  <span>Preferred days: {availDays.join(', ')}</span>
                </span>
              </div>
            )}

            <div className="player-profile-meta-row">
              {!locationHidden && player.city && (
                <span className="player-profile-meta-item">
                  <CIcon icon={cilLocationPin} className="settings-pin-icon" />
                  <span>{player.city}, India</span>
                </span>
              )}
              {memberSince && (
                <span className="player-profile-meta-item">
                  <CIcon icon={cilCalendar} className="settings-pin-icon" />
                  <span>Member since {memberSince}</span>
                </span>
              )}
            </div>

            {player.followersCount !== undefined && (
              <div className="profile-follow-counts-row">
                <button
                  type="button"
                  className="profile-follow-count-btn"
                  onClick={() => onOpenFollowList && onOpenFollowList('followers')}
                >
                  <strong>{player.followersCount}</strong> Followers
                </button>
                <span className="stat-separator">•</span>
                <button
                  type="button"
                  className="profile-follow-count-btn"
                  onClick={() => onOpenFollowList && onOpenFollowList('following')}
                >
                  <strong>{player.followingCount ?? 0}</strong> Following
                </button>
              </div>
            )}
          </div>
        </div>

        {actions && <div className="player-profile-actions">{actions}</div>}
      </div>

      <div className="player-profile-bio-box">
        <span className="player-profile-section-label">About Player</span>
        <p className="player-profile-bio-text">
          {locationHidden
            ? 'Bio and location are hidden by this player.'
            : player.bio && player.bio.trim()
              ? player.bio
              : 'No player bio added yet.'}
        </p>
      </div>

      <div className="player-profile-stats-row">
        <div className="player-profile-stat-tile">
          <div className="player-profile-stat-icon">
            <CIcon icon={cilFootball} />
          </div>
          <div>
            <div className="player-profile-stat-num">
              {statsHidden ? 'Hidden' : (player.matchesPlayed ?? 0)}
            </div>
            <div className="player-profile-stat-label">Matches Played</div>
          </div>
        </div>

        <div className="player-profile-stat-tile">
          <div className="player-profile-stat-icon">
            <CIcon icon={cilStar} />
          </div>
          <div>
            <div className="player-profile-stat-num">
              {statsHidden ? 'Hidden' : (player.matchesOrganized ?? 0)}
            </div>
            <div className="player-profile-stat-label">Matches Organized</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PlayerProfileCard
