import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilBell,
  cilCheck,
  cilTrash,
  cilWarning,
  cilReload,
  cilClock,
} from '@coreui/icons'
import { useNotifications } from '../context/useNotifications'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const TYPE_LABELS = {
  MATCH_JOINED: 'Player Joined',
  MATCH_LEFT: 'Player Left',
  MATCH_UPDATED: 'Match Updated',
  MATCH_CANCELLED: 'Match Cancelled',
  JOIN_SUCCESS: 'Slot Reserved',
  NEW_FOLLOWER: 'New Follower',
  NEW_MESSAGE_REQUEST: 'Message Request',
  MESSAGE_REQUEST_ACCEPTED: 'Request Accepted',
  NEW_MESSAGE: 'New Message',
}

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''

  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diffSeconds < 60) return 'Just now'
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const Notifications = () => {
  const navigate = useNavigate()
  const {
    notifications,
    unreadCount,
    loading,
    loadingMore,
    error,
    pagination,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
  } = useNotifications()

  const [busyAction, setBusyAction] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotifications({ page: 1, limit: 15, append: false })
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchNotifications])

  const handleOpenNotification = async (notification) => {
    if (!notification) return

    if (!notification.isRead) {
      markAsRead(notification.id).catch(() => {})
    }

    if (notification.conversationId) {
      if (notification.type === 'NEW_MESSAGE_REQUEST') {
        navigate(`/messages?dm=${encodeURIComponent(notification.conversationId)}&tab=requests`)
      } else if (notification.conversationType === 'group' && notification.match?.id) {
        navigate(`/messages?group=${encodeURIComponent(notification.match.id)}`)
      } else {
        navigate(`/messages?dm=${encodeURIComponent(notification.conversationId)}`)
      }
    } else if (notification.match?.id) {
      navigate(`/find-matches?matchId=${encodeURIComponent(notification.match.id)}`)
    } else if (notification.actor?.id) {
      navigate(`/players/${encodeURIComponent(notification.actor.id)}`)
    }
  }

  const handleMarkAllRead = async () => {
    if (busyAction || unreadCount === 0) return
    setActionError('')
    setBusyAction('read-all')
    try {
      await markAllAsRead()
    } catch (err) {
      setActionError(err.message || 'Unable to mark notifications as read.')
    } finally {
      setBusyAction('')
    }
  }

  const handleDeleteOne = async (e, id) => {
    e.stopPropagation()
    if (!id || deletingId || busyAction) return
    setActionError('')
    setDeletingId(id)
    try {
      await deleteNotification(id)
    } catch (err) {
      setActionError(err.message || 'Unable to delete notification.')
    } finally {
      setDeletingId('')
    }
  }

  const handleClearAll = async () => {
    if (busyAction || notifications.length === 0) return
    if (!window.confirm('Clear all notifications? This action cannot be undone.')) {
      return
    }
    setActionError('')
    setBusyAction('clear-all')
    try {
      await clearAllNotifications()
    } catch (err) {
      setActionError(err.message || 'Unable to clear notifications.')
    } finally {
      setBusyAction('')
    }
  }

  const handleLoadMore = () => {
    if (loadingMore || !pagination?.hasMore) return
    const nextPage = (pagination.page || 1) + 1
    fetchNotifications({ page: nextPage, limit: pagination.limit || 15, append: true })
  }

  return (
    <div className="app-page-container">
      {/* HEADER */}
      <div className="page-header-row">
        <div>
          <div className="notif-title-row">
            <h1 className="page-main-title">Notification Center</h1>
            {unreadCount > 0 && (
              <span className="notif-unread-pill">{unreadCount} unread</span>
            )}
          </div>
          <p className="page-main-subtitle">
            Stay updated when players join or leave your matches, or when hosts update schedules.
          </p>
        </div>

        <div className="notif-header-actions">
          <button
            type="button"
            className="btn-modal-cancel profile-action-link"
            onClick={handleMarkAllRead}
            disabled={loading || unreadCount === 0 || Boolean(busyAction)}
          >
            <CIcon icon={cilCheck} style={{ width: '14px', height: '14px' }} />
            <span>{busyAction === 'read-all' ? 'Marking...' : 'Mark All Read'}</span>
          </button>

          <button
            type="button"
            className="btn-modal-delete-match profile-action-link"
            onClick={handleClearAll}
            disabled={loading || notifications.length === 0 || Boolean(busyAction)}
          >
            <CIcon icon={cilTrash} style={{ width: '14px', height: '14px' }} />
            <span>{busyAction === 'clear-all' ? 'Clearing...' : 'Clear All'}</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="form-error-banner auth-error-box" role="alert">
          <CIcon icon={cilWarning} style={{ width: '16px', height: '16px', flexShrink: 0 }} />
          <span>{actionError}</span>
        </div>
      )}

      {/* LIST / LOADING / ERROR / EMPTY */}
      {loading ? (
        <div className="discovery-loading-state">
          <div className="loading-spinner" />
          <p>Loading your notifications...</p>
        </div>
      ) : error ? (
        <div className="discovery-error-state">
          <CIcon icon={cilWarning} style={{ width: '28px', height: '28px' }} />
          <h3>Unable to Load Notifications</h3>
          <p>{error}</p>
          <button
            type="button"
            className="dashboard-btn find-btn"
            onClick={() => fetchNotifications({ page: 1, limit: 15, append: false })}
          >
            <CIcon icon={cilReload} style={{ width: '14px', height: '14px' }} />
            <span>Retry</span>
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="discovery-empty-state">
          <div className="empty-state-icon-box">
            <CIcon icon={cilBell} style={{ width: '26px', height: '26px' }} />
          </div>
          <h3 className="empty-state-title">You&apos;re All Caught Up</h3>
          <p className="empty-state-description">
            Notifications about match joins, leaves, host updates, and cancellations will appear here.
          </p>
          <div className="empty-state-actions">
            <Link to="/find-matches" className="dashboard-btn find-btn">
              Discover Matches
            </Link>
            <Link to="/my-matches" className="btn-modal-cancel">
              My Matches
            </Link>
          </div>
        </div>
      ) : (
        <div className="notif-list">
          {notifications.map((item) => {
            const typeLabel = TYPE_LABELS[item.type] || 'Notification'
            const isDangerType = item.type === 'MATCH_CANCELLED' || item.type === 'MATCH_LEFT'

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenNotification(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleOpenNotification(item)
                  }
                }}
                className={`notif-item ${item.isRead ? 'notif-item-read' : 'notif-item-unread'}`}
              >
                <div className="notif-avatar-wrap">
                  <img
                    src={item.actor?.avatar || '/avatar.svg'}
                    alt={item.actor?.name || 'Player avatar'}
                    className="notif-avatar-img"
                    onError={(e) => {
                      if (!e.currentTarget.src.endsWith('/avatar.svg')) {
                        e.currentTarget.src = '/avatar.svg'
                      }
                    }}
                  />
                  {!item.isRead && <span className="notif-unread-indicator" aria-label="Unread" />}
                </div>

                <div className="notif-content">
                  <div className="notif-top-meta">
                    <span
                      className={`notif-type-badge ${
                        isDangerType ? 'notif-type-warn' : 'notif-type-accent'
                      }`}
                    >
                      {typeLabel}
                    </span>

                    <span className="notif-time-label">
                      <CIcon icon={cilClock} style={{ width: '12px', height: '12px' }} />
                      <span>{formatRelativeTime(item.createdAt)}</span>
                    </span>
                  </div>

                  <h3 className="notif-item-title">{item.title}</h3>
                  <p className="notif-item-message">{item.message}</p>

                  {(item.match || item.actor) && (
                    <div className="notif-links-row">
                      {item.match?.title && (
                        <span className="notif-match-chip">
                          {item.match.format ? `${item.match.format} · ` : ''}
                          {item.match.title}
                        </span>
                      )}
                      {item.actor?.id && (
                        <Link
                          to={`/players/${item.actor.id}`}
                          className="notif-actor-link"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (!item.isRead) {
                              markAsRead(item.id).catch(() => {})
                            }
                          }}
                        >
                          {item.actor.name} ({item.actor.tag})
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                <div className="notif-item-actions">
                  <button
                    type="button"
                    className="notif-delete-btn"
                    onClick={(e) => handleDeleteOne(e, item.id)}
                    disabled={deletingId === item.id || Boolean(busyAction)}
                    aria-label="Delete notification"
                    title="Delete notification"
                  >
                    <CIcon icon={cilTrash} style={{ width: '15px', height: '15px' }} />
                  </button>
                </div>
              </div>
            )
          })}

          {pagination?.hasMore && (
            <div className="notif-load-more-row">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading more...' : 'Load More Notifications'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Notifications
