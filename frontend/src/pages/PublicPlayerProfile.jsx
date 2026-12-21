import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilWarning,
  cilReload,
  cilArrowLeft,
  cilPencil,
  cilUserFollow,
  cilUserUnfollow,
  cilChatBubble,
  cilFlagAlt,
  cilCalendar,
} from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { useMatches } from '../context/useMatches'
import {
  getPublicUserProfile,
  getPublicUserMatchesRequest,
  followPlayerRequest,
  unfollowPlayerRequest,
  submitSafetyReportRequest,
} from '../services/api'
import PlayerProfileCard from '../components/profile/PlayerProfileCard'
import FollowListModal from '../components/profile/FollowListModal'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const REPORT_CATEGORIES = [
  { value: 'harassment', label: 'Harassment or unsporting behavior' },
  { value: 'spam', label: 'Spam or fake activity' },
  { value: 'inappropriate', label: 'Inappropriate profile content' },
  { value: 'impersonation', label: 'Impersonation' },
  { value: 'other', label: 'Other safety concern' },
]

const formatShortKickoff = (isoDate) => {
  if (!isoDate) return 'Schedule TBD'
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return 'Schedule TBD'
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

const PublicPlayerProfile = () => {
  const { id } = useParams()
  const { user: authUser, isAuthenticated } = useAuth()
  const { showToast } = useMatches()

  const [state, setState] = useState({
    id: '',
    player: null,
    loading: true,
    error: null,
    errorStatus: null,
  })
  const [activity, setActivity] = useState({
    loading: false,
    statsHidden: false,
    hostedMatches: [],
    upcomingMatches: [],
  })
  const [activityTab, setActivityTab] = useState('hosted')
  const [followBusy, setFollowBusy] = useState(false)
  const [followModalTab, setFollowModalTab] = useState(null)

  const [reportModalOpen, setReportModalOpen] = useState(false)
  const [reportCategory, setReportCategory] = useState('harassment')
  const [reportReason, setReportReason] = useState('')
  const [submittingReport, setSubmittingReport] = useState(false)

  const fetchProfile = useCallback((playerId, signal) => {
    if (!playerId) return
    Promise.resolve()
      .then(() => {
        if (signal?.aborted) return null
        setState({
          id: playerId,
          player: null,
          loading: true,
          error: null,
          errorStatus: null,
        })
        return getPublicUserProfile(playerId, { signal })
      })
      .then((payload) => {
        if (!payload || signal?.aborted) return
        setState({
          id: playerId,
          player: payload.data || null,
          loading: false,
          error: null,
          errorStatus: null,
        })
      })
      .catch((err) => {
        if (err.name === 'AbortError' || signal?.aborted) return
        setState({
          id: playerId,
          player: null,
          loading: false,
          error: err.message || 'Unable to load player profile.',
          errorStatus: err.status || null,
        })
      })
  }, [])

  useEffect(() => {
    if (!id) return undefined
    const controller = new AbortController()
    fetchProfile(id, controller.signal)
    return () => controller.abort()
  }, [id, isAuthenticated, fetchProfile])

  useEffect(() => {
    if (!state.player?.id || state.id !== id) return undefined
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setActivity((prev) => ({ ...prev, loading: true }))
      getPublicUserMatchesRequest(id, { signal: controller.signal })
        .then((payload) => {
          if (controller.signal.aborted) return
          setActivity({
            loading: false,
            statsHidden: Boolean(payload?.statsHidden),
            hostedMatches: Array.isArray(payload?.data?.hostedMatches)
              ? payload.data.hostedMatches
              : [],
            upcomingMatches: Array.isArray(payload?.data?.upcomingMatches)
              ? payload.data.upcomingMatches
              : [],
          })
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setActivity((prev) => ({ ...prev, loading: false }))
          }
        })
    }, 0)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [id, state.id, state.player?.id])

  const isCurrentRequest = state.id === id
  const loading = isCurrentRequest ? state.loading : true
  const error = isCurrentRequest ? state.error : null
  const errorStatus = isCurrentRequest ? state.errorStatus : null
  const player = isCurrentRequest ? state.player : null

  const isOwnProfile = Boolean(authUser?.id && id && String(authUser.id) === String(id))

  const handleToggleFollow = async () => {
    if (!isAuthenticated || isOwnProfile || !player?.id || followBusy) return
    setFollowBusy(true)

    try {
      const payload = player.isFollowing
        ? await unfollowPlayerRequest(player.id)
        : await followPlayerRequest(player.id)

      const updatedData = payload?.data || {}
      setState((prev) =>
        prev.player && prev.player.id === player.id
          ? {
              ...prev,
              player: {
                ...prev.player,
                isFollowing: Boolean(updatedData.isFollowing),
                followersCount:
                  updatedData.followersCount ?? prev.player.followersCount ?? 0,
                followingCount:
                  updatedData.followingCount ?? prev.player.followingCount ?? 0,
              },
            }
          : prev
      )

      showToast(
        updatedData.isFollowing
          ? `Now following ${player.name}`
          : `Unfollowed ${player.name}`,
        updatedData.isFollowing ? 'success' : 'info'
      )
    } catch (err) {
      showToast(err.message || 'Unable to update follow status.', 'error')
    } finally {
      setFollowBusy(false)
    }
  }

  const handleReportSubmit = async (e) => {
    e.preventDefault()
    if (!player?.id || submittingReport) return
    setSubmittingReport(true)
    try {
      await submitSafetyReportRequest({
        reportedUserId: player.id,
        category: reportCategory,
        reason: reportReason,
      })
      showToast('Report submitted confidentially.', 'success')
      setReportModalOpen(false)
      setReportReason('')
    } catch (err) {
      showToast(err?.message || 'Unable to submit report.', 'error')
    } finally {
      setSubmittingReport(false)
    }
  }

  const visibleMatches =
    activityTab === 'hosted' ? activity.hostedMatches : activity.upcomingMatches

  return (
    <div className="app-page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Player Profile</h1>
          <p className="page-main-subtitle">
            Public footballer card, availability, followers, and real match activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/discover-players" className="btn-modal-cancel profile-action-link">
            <CIcon icon={cilArrowLeft} style={{ width: '14px', height: '14px' }} />
            <span>Player Directory</span>
          </Link>
          {isOwnProfile && (
            <Link to="/profile" className="dashboard-btn find-btn">
              <CIcon icon={cilPencil} style={{ width: '14px', height: '14px' }} />
              <span>Edit My Profile</span>
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="discovery-loading-state">
          <div className="loading-spinner" />
          <p>Loading player profile...</p>
        </div>
      ) : error ? (
        <div className="discovery-error-state">
          <CIcon icon={cilWarning} style={{ width: '28px', height: '28px' }} />
          <h3>
            {errorStatus === 404
              ? 'Player Not Found'
              : errorStatus === 400
                ? 'Invalid Player Profile Link'
                : errorStatus === 403
                  ? 'Private Player Profile'
                  : 'Unable to Load Player Profile'}
          </h3>
          <p>{error}</p>
          <div className="empty-state-actions">
            {errorStatus !== 400 && errorStatus !== 403 && errorStatus !== 404 && (
              <button
                type="button"
                className="dashboard-btn find-btn"
                onClick={() => fetchProfile(id)}
              >
                <CIcon icon={cilReload} style={{ width: '14px', height: '14px' }} />
                <span>Retry</span>
              </button>
            )}
            <Link to="/discover-players" className="dashboard-btn create-btn">
              Browse Directory
            </Link>
          </div>
        </div>
      ) : (
        <>
          <PlayerProfileCard
            player={player}
            onOpenFollowList={(tab) => setFollowModalTab(tab)}
            actions={
              isOwnProfile ? (
                <Link to="/profile" className="dashboard-btn find-btn">
                  <CIcon icon={cilPencil} style={{ width: '14px', height: '14px' }} />
                  <span>Manage Profile</span>
                </Link>
              ) : isAuthenticated ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    to={`/messages?user=${player?.id}`}
                    className="btn-modal-cancel profile-action-link"
                  >
                    <CIcon icon={cilChatBubble} style={{ width: '13px', height: '13px' }} />
                    <span>Message</span>
                  </Link>
                  <button
                    type="button"
                    disabled={followBusy}
                    onClick={handleToggleFollow}
                    className={player?.isFollowing ? 'btn-follow-active' : 'btn-follow-primary'}
                  >
                    <CIcon
                      icon={player?.isFollowing ? cilUserUnfollow : cilUserFollow}
                      style={{ width: '14px', height: '14px' }}
                    />
                    <span>
                      {followBusy
                        ? 'Updating...'
                        : player?.isFollowing
                          ? 'Following'
                          : 'Follow'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-modal-cancel profile-action-link"
                    onClick={() => setReportModalOpen(true)}
                  >
                    <CIcon icon={cilFlagAlt} style={{ width: '13px', height: '13px' }} />
                    <span>Report</span>
                  </button>
                </div>
              ) : (
                <Link to="/login" className="dashboard-btn find-btn">
                  Sign in to Follow
                </Link>
              )
            }
          />

          {/* PUBLIC PLAYER HOSTED & UPCOMING MATCHES */}
          <section className="settings-form-card" style={{ marginTop: '20px' }}>
            <div className="profile-activity-header">
              <h3
                className="create-section-title"
                style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}
              >
                <CIcon icon={cilCalendar} style={{ width: '16px', height: '16px' }} />
                <span>Match Activity</span>
              </h3>
            </div>

            {activity.statsHidden ? (
              <div className="discovery-inline-note" style={{ marginTop: '14px' }}>
                This player has hidden their match statistics and match schedule.
              </div>
            ) : (
              <>
                <div className="my-matches-tabs-bar" style={{ marginTop: '14px', marginBottom: '16px' }}>
                  <button
                    type="button"
                    className={`tab-btn ${activityTab === 'hosted' ? 'tab-active' : ''}`}
                    onClick={() => setActivityTab('hosted')}
                  >
                    Hosted Matches
                    <span className="tab-count-pill">{activity.hostedMatches.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${activityTab === 'upcoming' ? 'tab-active' : ''}`}
                    onClick={() => setActivityTab('upcoming')}
                  >
                    Upcoming Joined
                    <span className="tab-count-pill">{activity.upcomingMatches.length}</span>
                  </button>
                </div>

                {activity.loading ? (
                  <p className="results-count-text">Loading match activity...</p>
                ) : visibleMatches.length === 0 ? (
                  <div className="discovery-inline-note">
                    {activityTab === 'hosted'
                      ? 'No hosted matches found for this player.'
                      : 'No upcoming joined matches found for this player.'}
                  </div>
                ) : (
                  <div className="profile-activity-list">
                    {visibleMatches.map((m) => (
                      <Link
                        key={m.id}
                        to={`/find-matches?matchId=${encodeURIComponent(m.id)}`}
                        className="profile-activity-row"
                      >
                        <div>
                          <div className="profile-activity-title">{m.title}</div>
                          <div className="profile-activity-sub">
                            {m.venue} · {m.location} · {formatShortKickoff(m.kickoffAt)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="badge badge-format">{m.format}</span>
                          <span className="badge badge-skill">{m.status}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}

      {followModalTab && player?.id && (
        <FollowListModal
          userId={player.id}
          playerName={player.name}
          initialTab={followModalTab}
          onClose={() => setFollowModalTab(null)}
        />
      )}

      {reportModalOpen && player?.id && (
        <div
          className="safety-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Report player"
        >
          <form className="safety-modal-card" onSubmit={handleReportSubmit}>
            <div className="safety-modal-header">
              <h3>Report {player.name}</h3>
              <button
                type="button"
                className="btn-modal-close-text"
                onClick={() => setReportModalOpen(false)}
              >
                Cancel
              </button>
            </div>
            <p className="safety-modal-hint">
              Reports are confidential. The reported player cannot see who filed the report.
            </p>
            <label className="safety-field-label" htmlFor="profile-report-category">
              Category
            </label>
            <select
              id="profile-report-category"
              className="safety-field-input"
              value={reportCategory}
              onChange={(e) => setReportCategory(e.target.value)}
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <label className="safety-field-label" htmlFor="profile-report-reason">
              Details (optional)
            </label>
            <textarea
              id="profile-report-reason"
              className="safety-field-input"
              rows={3}
              maxLength={500}
              placeholder="Provide brief context..."
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            />

            <div className="safety-modal-footer">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => setReportModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary-action" disabled={submittingReport}>
                {submittingReport ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default PublicPlayerProfile
