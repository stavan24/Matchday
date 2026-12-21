import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilLocationPin,
  cilUserFollow,
  cilUserUnfollow,
  cilChatBubble,
} from '@coreui/icons'

const PlayerCard = ({
  player,
  onToggleFollow,
  followBusy = false,
  isCurrentUser = false,
}) => {
  if (!player) return null

  const locationHidden = Boolean(player.privacyApplied?.locationAndBioHidden)
  const statsHidden = Boolean(player.privacyApplied?.statsHidden)
  const isAvailable = (player.availability?.status || 'available') === 'available'

  return (
    <article className="discover-player-card">
      <Link to={`/players/${player.id}`} className="discover-player-header">
        <img
          src={player.avatar || '/avatar.svg'}
          alt={player.name}
          className="discover-player-avatar"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith('/avatar.svg')) {
              e.currentTarget.src = '/avatar.svg'
            }
          }}
        />
        <div className="discover-player-identity">
          <div className="player-card-name-row">
            <h3 className="discover-player-name">{player.name}</h3>
            <span
              className={`availability-status-pill ${isAvailable ? 'available' : 'unavailable'}`}
              title={isAvailable ? 'Looking for matches' : 'Not currently available'}
            >
              {isAvailable ? 'Looking for matches' : 'Unavailable'}
            </span>
          </div>
          <p className="discover-player-tag">{player.tag}</p>
        </div>
      </Link>

      <div className="discover-player-badges">
        <span className="badge badge-format">{player.preferredPosition || 'Midfielder'}</span>
        <span className="badge badge-skill">{player.skillLevel || 'Intermediate'}</span>
        {player.preferredFormat && (
          <span className="badge badge-format-soft">{player.preferredFormat}</span>
        )}
      </div>

      <div className="discover-player-meta">
        <span className="player-profile-meta-item">
          <CIcon icon={cilLocationPin} className="settings-pin-icon" />
          <span>{locationHidden || !player.city ? 'Location private' : player.city}</span>
        </span>
      </div>

      <div className="discover-player-counts">
        <span>
          <strong>{statsHidden ? 'Hidden' : (player.matchesPlayed ?? 0)}</strong> Played
        </span>
        <span className="stat-separator">•</span>
        <span>
          <strong>{statsHidden ? 'Hidden' : (player.matchesOrganized ?? 0)}</strong> Hosted
        </span>
        <span className="stat-separator">•</span>
        <span>
          <strong>{player.followersCount ?? 0}</strong> Followers
        </span>
      </div>

      <div className="discover-player-actions">
        <div className="flex items-center gap-2">
          <Link
            to={`/players/${player.id}`}
            className="btn-modal-cancel profile-action-link"
          >
            Profile
          </Link>
          {!isCurrentUser && (
            <Link
              to={`/messages?user=${player.id}`}
              className="btn-modal-cancel profile-action-link"
            >
              <CIcon icon={cilChatBubble} style={{ width: '12px', height: '12px' }} />
              <span>Message</span>
            </Link>
          )}
        </div>

        {!isCurrentUser && onToggleFollow && (
          <button
            type="button"
            disabled={followBusy}
            onClick={() => onToggleFollow(player)}
            className={player.isFollowing ? 'btn-follow-active' : 'btn-follow-primary'}
          >
            <CIcon
              icon={player.isFollowing ? cilUserUnfollow : cilUserFollow}
              style={{ width: '13px', height: '13px' }}
            />
            <span>
              {followBusy
                ? 'Updating...'
                : player.isFollowing
                  ? 'Following'
                  : 'Follow'}
            </span>
          </button>
        )}
      </div>
    </article>
  )
}

export default PlayerCard
