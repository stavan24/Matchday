import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilWarning, cilReload, cilArrowLeft, cilPencil } from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { getPublicUserProfile } from '../services/api'
import PlayerProfileCard from '../components/profile/PlayerProfileCard'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const PublicPlayerProfile = () => {
  const { id } = useParams()
  const { user: authUser } = useAuth()

  const [state, setState] = useState({
    id: '',
    player: null,
    loading: true,
    error: null,
    errorStatus: null,
  })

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
  }, [id, fetchProfile])

  const isCurrentRequest = state.id === id
  const loading = isCurrentRequest ? state.loading : true
  const error = isCurrentRequest ? state.error : null
  const errorStatus = isCurrentRequest ? state.errorStatus : null
  const player = isCurrentRequest ? state.player : null

  const isOwnProfile = Boolean(authUser?.id && id && String(authUser.id) === String(id))

  return (
    <div className="app-page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Player Profile</h1>
          <p className="page-main-subtitle">
            Public footballer card, preferred position, and match activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/find-matches" className="btn-modal-cancel profile-action-link">
            <CIcon icon={cilArrowLeft} style={{ width: '14px', height: '14px' }} />
            <span>Back to Matches</span>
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
            <Link to="/find-matches" className="dashboard-btn create-btn">
              Discover Matches
            </Link>
          </div>
        </div>
      ) : (
        <PlayerProfileCard
          player={player}
          actions={
            isOwnProfile ? (
              <Link to="/profile" className="dashboard-btn find-btn">
                <CIcon icon={cilPencil} style={{ width: '14px', height: '14px' }} />
                <span>Manage Profile</span>
              </Link>
            ) : null
          }
        />
      )}
    </div>
  )
}

export default PublicPlayerProfile
