import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilX, cilWarning, cilReload, cilUserFollow, cilUserUnfollow } from '@coreui/icons'
import {
  getPlayerFollowersRequest,
  getPlayerFollowingRequest,
  followPlayerRequest,
  unfollowPlayerRequest,
} from '../../services/api'
import { useAuth } from '../../context/useAuth'
import { useMatches } from '../../context/useMatches'

const FollowListModal = ({
  userId,
  playerName = 'Player',
  initialTab = 'followers', // 'followers' | 'following'
  onClose,
  onFollowChange,
}) => {
  const { user: authUser, isAuthenticated } = useAuth()
  const { showToast } = useMatches()

  const [activeTab, setActiveTab] = useState(initialTab)
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({ followersCount: 0, followingCount: 0 })
  const [pagination, setPagination] = useState({ page: 1, hasMore: false })
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [pendingUserIds, setPendingUserIds] = useState(() => new Set())

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [onClose])

  const loadList = useCallback(
    async ({ tab, page = 1, append = false, signal } = {}) => {
      if (!userId) return
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
      }
      setError('')

      try {
        const fetcher =
          tab === 'following' ? getPlayerFollowingRequest : getPlayerFollowersRequest
        const payload = await fetcher(userId, { page, limit: 15 }, { signal })
        if (signal?.aborted) return

        const list = Array.isArray(payload?.data) ? payload.data : []
        setItems((prev) => {
          if (!append) return list
          const seen = new Set(prev.map((u) => u.id))
          return [...prev, ...list.filter((u) => !seen.has(u.id))]
        })

        if (payload?.counts) {
          setCounts(payload.counts)
        }
        if (payload?.pagination) {
          setPagination(payload.pagination)
        }
      } catch (err) {
        if (err.name === 'AbortError' || signal?.aborted) return
        setError(err.message || 'Unable to load player list.')
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [userId]
  )

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      loadList({ tab: activeTab, page: 1, append: false, signal: controller.signal })
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [activeTab, loadList])

  const handleToggleFollowItem = async (targetPlayer) => {
    if (!isAuthenticated || !targetPlayer?.id) return
    if (pendingUserIds.has(targetPlayer.id)) return

    setPendingUserIds((prev) => new Set(prev).add(targetPlayer.id))
    const currentlyFollowing = Boolean(targetPlayer.isFollowing)

    try {
      const payload = currentlyFollowing
        ? await unfollowPlayerRequest(targetPlayer.id)
        : await followPlayerRequest(targetPlayer.id)

      const updatedFollowing = Boolean(payload?.data?.isFollowing)
      const updatedFollowersCount = payload?.data?.followersCount

      setItems((prev) =>
        prev.map((item) =>
          item.id === targetPlayer.id
            ? {
                ...item,
                isFollowing: updatedFollowing,
                ...(updatedFollowersCount !== undefined && {
                  followersCount: updatedFollowersCount,
                }),
              }
            : item
        )
      )

      if (onFollowChange) {
        onFollowChange({
          targetUserId: targetPlayer.id,
          isFollowing: updatedFollowing,
          ...(payload?.data || {}),
        })
      }

      showToast(
        updatedFollowing
          ? `Following ${targetPlayer.name}`
          : `Unfollowed ${targetPlayer.name}`,
        updatedFollowing ? 'success' : 'info'
      )
    } catch (err) {
      showToast(err.message || 'Unable to update follow status.', 'error')
    } finally {
      setPendingUserIds((prev) => {
        const next = new Set(prev)
        next.delete(targetPlayer.id)
        return next
      })
    }
  }

  return (
    <div className="match-modal-backdrop" onClick={onClose}>
      <div
        className="match-modal-container"
        style={{ maxWidth: '560px' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${playerName} connections`}
      >
        <div className="match-modal-header">
          <div className="my-matches-tabs-bar" style={{ margin: 0 }}>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'followers' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('followers')}
            >
              Followers
              <span className="tab-count-pill">{counts.followersCount}</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'following' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('following')}
            >
              Following
              <span className="tab-count-pill">{counts.followingCount}</span>
            </button>
          </div>

          <button
            type="button"
            className="match-modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CIcon icon={cilX} />
          </button>
        </div>

        <div className="match-modal-body" style={{ minHeight: '220px' }}>
          {loading ? (
            <div className="modal-status-state" role="status">
              <div className="discovery-spinner" aria-hidden="true" />
              <p className="empty-state-description">Loading {activeTab}...</p>
            </div>
          ) : error ? (
            <div className="modal-status-state" role="alert">
              <div className="error-state-icon-box">
                <CIcon icon={cilWarning} />
              </div>
              <p className="empty-state-description">{error}</p>
              <button
                type="button"
                className="dashboard-btn find-btn"
                onClick={() => loadList({ tab: activeTab, page: 1, append: false })}
              >
                <CIcon icon={cilReload} style={{ width: '14px', height: '14px' }} />
                <span>Retry</span>
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="profile-activity-empty" style={{ margin: '12px 0' }}>
              <p>
                {activeTab === 'followers'
                  ? `${playerName} doesn't have any followers yet.`
                  : `${playerName} is not following anyone yet.`}
              </p>
            </div>
          ) : (
            <div className="follow-list-stack">
              {items.map((person) => {
                const isSelf = Boolean(authUser?.id && String(authUser.id) === String(person.id))
                const isBusy = pendingUserIds.has(person.id)

                return (
                  <div key={person.id} className="follow-list-row">
                    <Link
                      to={`/players/${person.id}`}
                      onClick={onClose}
                      className="follow-list-person-link"
                    >
                      <img
                        src={person.avatar || '/avatar.svg'}
                        alt={person.name}
                        className="follow-list-avatar"
                        onError={(e) => {
                          if (!e.currentTarget.src.endsWith('/avatar.svg')) {
                            e.currentTarget.src = '/avatar.svg'
                          }
                        }}
                      />
                      <div className="follow-list-meta">
                        <div className="follow-list-name">{person.name}</div>
                        <div className="follow-list-sub">
                          {person.tag} · {person.preferredPosition} ·{' '}
                          {person.city || 'Location private'}
                        </div>
                      </div>
                    </Link>

                    {isAuthenticated && !isSelf && (
                      <button
                        type="button"
                        disabled={isBusy}
                        className={
                          person.isFollowing ? 'btn-follow-active' : 'btn-follow-primary'
                        }
                        onClick={() => handleToggleFollowItem(person)}
                      >
                        <CIcon
                          icon={person.isFollowing ? cilUserUnfollow : cilUserFollow}
                          style={{ width: '13px', height: '13px' }}
                        />
                        <span>
                          {isBusy ? 'Updating...' : person.isFollowing ? 'Following' : 'Follow'}
                        </span>
                      </button>
                    )}
                  </div>
                )
              })}

              {pagination?.hasMore && (
                <div className="notif-load-more-row">
                  <button
                    type="button"
                    className="btn-modal-cancel"
                    disabled={loadingMore}
                    onClick={() =>
                      loadList({
                        tab: activeTab,
                        page: (pagination.page || 1) + 1,
                        append: true,
                      })
                    }
                  >
                    {loadingMore ? 'Loading more...' : 'Load More'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default FollowListModal
