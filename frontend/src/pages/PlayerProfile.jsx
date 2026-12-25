import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilPencil,
  cilCheck,
  cilWarning,
  cilExternalLink,
  cilLocationPin,
  cilCalendar,
  cilFootball,
  cilStar,
  cilX,
  cilChart,
  cilUser,
  cilSettings,
} from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { useMatches } from '../context/useMatches'
import { getFollowStatusRequest } from '../services/api'
import FollowListModal from '../components/profile/FollowListModal'
import AvailabilityEditor from '../components/profile/AvailabilityEditor'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const LOCATIONS = ['Thane', 'Mumbai', 'Navi Mumbai']
const FEET = ['Unspecified', 'Right', 'Left', 'Both']
const TAG_REGEX = /^@?[a-z0-9._-]+$/i
const AVATAR_URL_REGEX = /^(\/(?!\/)|https?:\/\/)[^\s"'<>]+$/

const VISIBILITY_LABELS = {
  public: 'Public (Anyone)',
  players: 'MatchDay Players Only',
  private: 'Private (Only You)',
}

const isPastMatch = (match) => {
  if (!match) return false
  if (match.status === 'past' || match.status === 'completed' || match.status === 'cancelled') {
    return true
  }
  return Boolean(match.kickoffAt && new Date(match.kickoffAt) <= new Date())
}

const formatMemberSince = (isoDate) => {
  if (!isoDate) return 'Recently joined'
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return 'Recently joined'
  return parsed.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

const PlayerProfile = () => {
  const navigate = useNavigate()
  const { user, updateProfile } = useAuth()
  const { myMatches, myMatchesLoading, fetchMyMatches } = useMatches()

  const [activityTab, setActivityTab] = useState('organized') // 'organized' | 'upcoming' | 'previous'
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [formState, setFormState] = useState({
    name: '',
    tag: '',
    avatar: '',
    preferredPosition: 'Midfielder',
    skillLevel: 'Intermediate',
    preferredFoot: 'Unspecified',
    city: 'Thane',
    bio: '',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [followCounts, setFollowCounts] = useState({ followersCount: 0, followingCount: 0 })
  const [followModalTab, setFollowModalTab] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMyMatches()
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchMyMatches])

  useEffect(() => {
    if (!user?.id) return undefined
    const controller = new AbortController()
    getFollowStatusRequest(user.id, { signal: controller.signal })
      .then((payload) => {
        if (!controller.signal.aborted && payload?.data) {
          setFollowCounts({
            followersCount: payload.data.followersCount ?? 0,
            followingCount: payload.data.followingCount ?? 0,
          })
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [user?.id])

  useEffect(() => {
    if (!editModalOpen) return undefined
    const onEsc = (e) => {
      if (e.key === 'Escape' && !isSaving) setEditModalOpen(false)
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [editModalOpen, isSaving])

  const organizedMatches = useMemo(
    () => myMatches.filter((m) => m.isOrganized && !isPastMatch(m)),
    [myMatches]
  )

  const upcomingMatches = useMemo(
    () => myMatches.filter((m) => m.isJoined && !m.isOrganized && !isPastMatch(m)),
    [myMatches]
  )

  const previousMatches = useMemo(
    () => myMatches.filter((m) => isPastMatch(m)),
    [myMatches]
  )

  const activeActivityList =
    activityTab === 'organized'
      ? organizedMatches
      : activityTab === 'upcoming'
        ? upcomingMatches
        : previousMatches

  const handleOpenEdit = () => {
    setSaveError('')
    setFormState({
      name: user?.name || '',
      tag: user?.tag || '',
      avatar: user?.avatar || '/avatar.svg',
      preferredPosition: user?.preferredPosition || 'Midfielder',
      skillLevel: user?.skillLevel || 'Intermediate',
      preferredFoot: user?.preferredFoot || 'Unspecified',
      city: user?.city || 'Thane',
      bio: user?.bio || '',
    })
    setEditModalOpen(true)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (isSaving) return

    setSaveError('')
    setSaveSuccess('')

    const trimmedName = formState.name.trim()
    const trimmedTag = formState.tag.trim().toLowerCase()
    const trimmedAvatar = formState.avatar.trim()
    const trimmedBio = formState.bio.trim()

    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 80) {
      setSaveError('Name must be between 2 and 80 characters.')
      return
    }

    if (
      !trimmedTag ||
      trimmedTag.length < 2 ||
      trimmedTag.length > 30 ||
      !TAG_REGEX.test(trimmedTag)
    ) {
      setSaveError(
        'Username tag must be 2-30 characters using letters, numbers, underscores, dots, hyphens, and optional @.'
      )
      return
    }

    if (
      trimmedAvatar &&
      (trimmedAvatar.length > 300 || !AVATAR_URL_REGEX.test(trimmedAvatar))
    ) {
      setSaveError('Avatar must be a relative path (e.g. /avatar.svg) or valid http/https URL.')
      return
    }

    if (trimmedBio.length > 500) {
      setSaveError('Bio cannot exceed 500 characters.')
      return
    }

    setIsSaving(true)
    try {
      await updateProfile({
        name: trimmedName,
        tag: trimmedTag,
        avatar: trimmedAvatar || '/avatar.svg',
        preferredPosition: formState.preferredPosition,
        skillLevel: formState.skillLevel,
        preferredFoot: formState.preferredFoot,
        city: formState.city,
        bio: trimmedBio,
      })

      setEditModalOpen(false)
      setSaveSuccess('Profile updated across your MatchDay account.')
      setTimeout(() => setSaveSuccess(''), 3200)
    } catch (err) {
      setSaveError(err.message || 'Unable to save profile changes.')
    } finally {
      setIsSaving(false)
    }
  }

  const visibilityKey = user?.preferences?.privacy?.profileVisibility || 'public'

  return (
    <div className="app-page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">My Player Profile</h1>
          <p className="page-main-subtitle">
            Your official MatchDay footballer identity, real match statistics, and pitch activity.
          </p>
        </div>

        <div className="notif-header-actions">
          <Link to="/settings" className="btn-modal-cancel profile-action-link">
            <CIcon icon={cilSettings} style={{ width: '14px', height: '14px' }} />
            <span>Settings</span>
          </Link>
          {user?.id && (
            <Link to={`/players/${user.id}`} className="btn-modal-cancel profile-action-link">
              <CIcon icon={cilExternalLink} style={{ width: '14px', height: '14px' }} />
              <span>Public Profile</span>
            </Link>
          )}
        </div>
      </div>

      {saveSuccess && (
        <div className="save-success-banner" role="status">
          <CIcon icon={cilCheck} style={{ width: '18px', height: '18px' }} />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* PROFILE HEADER */}
      <section className="profile-hero-card">
        <div className="profile-hero-left">
          <div className="profile-hero-avatar-wrap">
            <img
              src={user?.avatar || '/avatar.svg'}
              alt={`${user?.name || 'Player'} avatar`}
              className="profile-hero-avatar"
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/avatar.svg')) {
                  e.currentTarget.src = '/avatar.svg'
                }
              }}
            />
          </div>

          <div className="profile-hero-info">
            <h2 className="profile-hero-name">{user?.name || 'MatchDay Player'}</h2>
            <p className="profile-hero-tag">{user?.tag || '@player'}</p>

            <div className="player-profile-badges">
              <span className="badge badge-format">{user?.preferredPosition || 'Midfielder'}</span>
              <span className="badge badge-skill">{user?.skillLevel || 'Intermediate'}</span>
            </div>

            <div className="player-profile-meta-row">
              <span className="player-profile-meta-item">
                <CIcon icon={cilLocationPin} className="settings-pin-icon" />
                <span>{user?.city || 'Thane'}, India</span>
              </span>
              <span className="player-profile-meta-item">
                <CIcon icon={cilCalendar} className="settings-pin-icon" />
                <span>Member since {formatMemberSince(user?.createdAt)}</span>
              </span>
            </div>

            <div className="profile-follow-counts-row">
              <button
                type="button"
                className="profile-follow-count-btn"
                onClick={() => setFollowModalTab('followers')}
              >
                <strong>{followCounts.followersCount}</strong> Followers
              </button>
              <span className="stat-separator">•</span>
              <button
                type="button"
                className="profile-follow-count-btn"
                onClick={() => setFollowModalTab('following')}
              >
                <strong>{followCounts.followingCount}</strong> Following
              </button>
            </div>
          </div>
        </div>

        <div className="profile-hero-actions">
          <button type="button" className="dashboard-btn find-btn" onClick={handleOpenEdit}>
            <CIcon icon={cilPencil} style={{ width: '14px', height: '14px' }} />
            <span>Edit Profile</span>
          </button>
          <Link to="/settings" className="dashboard-btn create-btn profile-mobile-settings-btn">
            <CIcon icon={cilSettings} style={{ width: '14px', height: '14px' }} />
            <span>Settings</span>
          </Link>
        </div>
      </section>

      {/* FOOTBALL STATISTICS */}
      <section className="profile-stats-grid">
        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilFootball} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">{user?.matchesPlayed ?? 0}</span>
            <span className="metric-card-title">Matches Played</span>
          </div>
        </div>

        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilStar} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">{user?.matchesOrganized ?? 0}</span>
            <span className="metric-card-title">Matches Organized</span>
          </div>
        </div>

        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilUser} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number" style={{ fontSize: '18px' }}>
              {user?.preferredPosition || 'Midfielder'}
            </span>
            <span className="metric-card-title">Preferred Position</span>
          </div>
        </div>

        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilChart} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number" style={{ fontSize: '18px' }}>
              {user?.skillLevel || 'Intermediate'}
            </span>
            <span className="metric-card-title">Skill Level</span>
          </div>
        </div>
      </section>

      {/* PLAYER INFORMATION + FOOTBALL ACTIVITY */}
      <div className="profile-body-grid">
        <section className="settings-form-card">
          <h3 className="create-section-title">Player Information</h3>

          <div className="player-profile-bio-box" style={{ marginBottom: '16px' }}>
            <span className="player-profile-section-label">Bio</span>
            <p className="player-profile-bio-text">
              {user?.bio && user.bio.trim() ? user.bio : 'No player bio added yet.'}
            </p>
          </div>

          <div className="profile-info-list">
            <div className="profile-info-row">
              <span className="profile-info-label">Preferred Position</span>
              <span className="profile-info-value">{user?.preferredPosition || 'Midfielder'}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Skill Level</span>
              <span className="profile-info-value">{user?.skillLevel || 'Intermediate'}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Preferred City</span>
              <span className="profile-info-value">{user?.city || 'Thane'}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Preferred Foot</span>
              <span className="profile-info-value">{user?.preferredFoot || 'Unspecified'}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Availability</span>
              <span className="profile-info-value">
                {(user?.availability?.status || 'available') === 'available'
                  ? 'Looking for matches'
                  : 'Not currently available'}
              </span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Profile Visibility</span>
              <span className="profile-info-value">
                {VISIBILITY_LABELS[visibilityKey] || 'Public (Anyone)'}
              </span>
            </div>
          </div>
        </section>

        <section className="settings-form-card">
          <div className="profile-activity-header">
            <h3 className="create-section-title" style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>
              Football Activity
            </h3>
            <Link to="/my-matches" className="auth-switch-link" style={{ fontSize: '12.5px' }}>
              Open My Matches
            </Link>
          </div>

          <div className="my-matches-tabs-bar" style={{ marginTop: '14px', marginBottom: '16px' }}>
            <button
              type="button"
              className={`tab-btn ${activityTab === 'organized' ? 'tab-active' : ''}`}
              onClick={() => setActivityTab('organized')}
            >
              Organized
              <span className="tab-count-pill">{organizedMatches.length}</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${activityTab === 'upcoming' ? 'tab-active' : ''}`}
              onClick={() => setActivityTab('upcoming')}
            >
              Upcoming
              <span className="tab-count-pill">{upcomingMatches.length}</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${activityTab === 'previous' ? 'tab-active' : ''}`}
              onClick={() => setActivityTab('previous')}
            >
              Previous
              <span className="tab-count-pill">{previousMatches.length}</span>
            </button>
          </div>

          {myMatchesLoading ? (
            <div className="discovery-loading-state" style={{ padding: '28px 12px' }}>
              <div className="loading-spinner" />
              <p>Loading your match activity...</p>
            </div>
          ) : activeActivityList.length === 0 ? (
            <div className="profile-activity-empty">
              <p>
                {activityTab === 'organized'
                  ? 'No upcoming matches organized yet.'
                  : activityTab === 'upcoming'
                    ? 'No upcoming joined matches yet.'
                    : 'No previous or cancelled matches recorded yet.'}
              </p>
              <Link
                to={activityTab === 'organized' ? '/create-match' : '/find-matches'}
                className="btn-modal-cancel"
              >
                {activityTab === 'organized' ? '+ Host a Match' : 'Discover Matches'}
              </Link>
            </div>
          ) : (
            <div className="profile-activity-list">
              {activeActivityList.map((match) => (
                <button
                  key={match.id}
                  type="button"
                  className="profile-activity-item"
                  onClick={() => navigate(`/find-matches?matchId=${encodeURIComponent(match.id)}`)}
                >
                  <div>
                    <div className="profile-activity-title">{match.title}</div>
                    <div className="profile-activity-meta">
                      {match.format} · {match.date} · {match.time} · {match.venue}
                    </div>
                  </div>
                  <span className="badge badge-format" style={{ flexShrink: 0 }}>
                    {match.status === 'cancelled'
                      ? 'Cancelled'
                      : match.status === 'past'
                        ? 'Completed'
                        : `${match.registeredPlayers}/${match.totalCapacity}`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* PLAYER AVAILABILITY EDITOR (PERSISTED IN MONGODB) */}
      <div style={{ marginTop: '20px' }}>
        <AvailabilityEditor key={user?.availability?.updatedAt || user?.id || 'avail'} />
      </div>

      {/* EDIT PROFILE MODAL */}
      {editModalOpen && (
        <div
          className="match-modal-backdrop"
          onClick={() => {
            if (!isSaving) setEditModalOpen(false)
          }}
        >
          <div className="match-modal-container" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="match-modal-header">
              <span className="badge badge-format">Edit Profile</span>
              <button
                type="button"
                className="match-modal-close-btn"
                onClick={() => setEditModalOpen(false)}
                disabled={isSaving}
                aria-label="Close edit profile modal"
              >
                <CIcon icon={cilX} />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="match-modal-body">
              {saveError && (
                <div className="form-error-banner auth-error-box" role="alert">
                  <CIcon icon={cilWarning} style={{ width: '16px', height: '16px', flexShrink: 0 }} />
                  <span>{saveError}</span>
                </div>
              )}

              <div className="form-grid-2">
                <div className="form-field-group">
                  <label className="form-label" htmlFor="edit-profile-name">
                    Full / Display Name
                  </label>
                  <input
                    id="edit-profile-name"
                    type="text"
                    className="form-input"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    maxLength={80}
                    required
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-label" htmlFor="edit-profile-tag">
                    Username / Tag
                  </label>
                  <input
                    id="edit-profile-tag"
                    type="text"
                    className="form-input"
                    value={formState.tag}
                    onChange={(e) => setFormState({ ...formState, tag: e.target.value })}
                    maxLength={30}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field-group">
                  <label className="form-label" htmlFor="edit-profile-position">
                    Preferred Position
                  </label>
                  <select
                    id="edit-profile-position"
                    className="form-select"
                    value={formState.preferredPosition}
                    onChange={(e) =>
                      setFormState({ ...formState, preferredPosition: e.target.value })
                    }
                  >
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field-group">
                  <label className="form-label" htmlFor="edit-profile-skill">
                    Skill Level
                  </label>
                  <select
                    id="edit-profile-skill"
                    className="form-select"
                    value={formState.skillLevel}
                    onChange={(e) => setFormState({ ...formState, skillLevel: e.target.value })}
                  >
                    {SKILLS.map((sk) => (
                      <option key={sk} value={sk}>
                        {sk}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                  <div className="form-field-group">
                    <label className="form-label" htmlFor="edit-profile-city">
                      City / Location
                    </label>
                    <select
                      id="edit-profile-city"
                      className="form-select"
                      value={formState.city}
                      onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    >
                      {LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label className="form-label" htmlFor="edit-profile-foot">
                      Preferred Foot
                    </label>
                    <select
                      id="edit-profile-foot"
                      className="form-select"
                      value={formState.preferredFoot}
                      onChange={(e) => setFormState({ ...formState, preferredFoot: e.target.value })}
                    >
                      {FEET.map((ft) => (
                        <option key={ft} value={ft}>
                          {ft}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="form-label" htmlFor="edit-profile-avatar">
                    Avatar URL / Path
                  </label>
                  <div className="profile-avatar-input-row">
                    <input
                      id="edit-profile-avatar"
                      type="text"
                      className="form-input"
                      value={formState.avatar}
                      onChange={(e) => setFormState({ ...formState, avatar: e.target.value })}
                      placeholder="/avatar.svg or https://..."
                      maxLength={300}
                    />
                    <button
                      type="button"
                      className="btn-modal-cancel"
                      onClick={() => setFormState({ ...formState, avatar: '/avatar.svg' })}
                    >
                      Default
                    </button>
                  </div>
                </div>

              <div className="form-field-group">
                <label className="form-label" htmlFor="edit-profile-bio">
                  Bio ({formState.bio.length}/500)
                </label>
                <textarea
                  id="edit-profile-bio"
                  className="form-textarea"
                  value={formState.bio}
                  onChange={(e) => setFormState({ ...formState, bio: e.target.value })}
                  placeholder="Share your play style, preferred foot, and turf availability..."
                  rows="3"
                  maxLength={500}
                />
              </div>

              <div className="match-modal-footer" style={{ padding: '12px 0 0', borderTop: '1px solid var(--md-border)' }}>
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setEditModalOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-join" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {followModalTab && user?.id && (
        <FollowListModal
          userId={user.id}
          playerName={user.name}
          initialTab={followModalTab}
          onClose={() => setFollowModalTab(null)}
          onFollowChange={() => {
            getFollowStatusRequest(user.id)
              .then((payload) => {
                if (payload?.data) {
                  setFollowCounts({
                    followersCount: payload.data.followersCount ?? 0,
                    followingCount: payload.data.followingCount ?? 0,
                  })
                }
              })
              .catch(() => {})
          }}
        />
      )}
    </div>
  )
}

export default PlayerProfile
