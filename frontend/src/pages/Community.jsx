import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilPeople,
  cilWarning,
  cilReload,
  cilCompass,
  cilCheckCircle,
  cilUserFollow,
} from '@coreui/icons'
import {
  getCommunityOverviewRequest,
  followPlayerRequest,
  unfollowPlayerRequest,
} from '../services/api'
import { useAuth } from '../context/useAuth'
import { useMatches } from '../context/useMatches'
import PlayerCard from '../components/profile/PlayerCard'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const PlayerSkeletonRow = ({ count = 3 }) => (
  <div className="discover-players-grid" aria-busy="true">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="discover-player-card match-card-skeleton">
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-pill" />
        <div className="skeleton-line skeleton-sub" />
        <div className="skeleton-btn" />
      </div>
    ))}
  </div>
)

const Community = () => {
  const { user, isAuthenticated, expireSession } = useAuth()
  const { showToast } = useMatches()

  const [community, setCommunity] = useState({
    stats: {
      totalDiscoverablePlayers: 0,
      lookingForMatchesCount: 0,
      followingCount: 0,
    },
    featuredPlayers: [],
    availablePlayers: [],
    recentPlayers: [],
    followingPlayers: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pendingIds, setPendingIds] = useState(() => new Set())

  const loadCommunity = useCallback(
    async (signal) => {
      if (!isAuthenticated) {
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')

      try {
        const payload = await getCommunityOverviewRequest({ signal })
        if (signal?.aborted) return
        if (payload?.data) {
          setCommunity({
            stats: payload.data.stats || {
              totalDiscoverablePlayers: 0,
              lookingForMatchesCount: 0,
              followingCount: 0,
            },
            featuredPlayers: Array.isArray(payload.data.featuredPlayers)
              ? payload.data.featuredPlayers
              : [],
            availablePlayers: Array.isArray(payload.data.availablePlayers)
              ? payload.data.availablePlayers
              : [],
            recentPlayers: Array.isArray(payload.data.recentPlayers)
              ? payload.data.recentPlayers
              : [],
            followingPlayers: Array.isArray(payload.data.followingPlayers)
              ? payload.data.followingPlayers
              : [],
          })
        }
      } catch (err) {
        if (err.name === 'AbortError' || signal?.aborted) return
        if (err.status === 401) {
          expireSession(err.message || 'Your session expired. Please sign in again.')
        }
        setError(err?.message || 'Unable to load the MatchDay community.')
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [isAuthenticated, expireSession]
  )

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      loadCommunity(controller.signal)
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [loadCommunity])

  const handleToggleFollow = async (targetPlayer) => {
    if (!targetPlayer?.id || pendingIds.has(targetPlayer.id)) return

    setPendingIds((prev) => new Set(prev).add(targetPlayer.id))
    try {
      const payload = targetPlayer.isFollowing
        ? await unfollowPlayerRequest(targetPlayer.id)
        : await followPlayerRequest(targetPlayer.id)

      const result = payload?.data || {}
      const nextFollowing = Boolean(result.isFollowing)

      const patchList = (list) =>
        list.map((p) =>
          p.id === targetPlayer.id
            ? {
                ...p,
                isFollowing: nextFollowing,
                followersCount: result.followersCount ?? p.followersCount ?? 0,
                followingCount: result.followingCount ?? p.followingCount ?? 0,
              }
            : p
        )

      setCommunity((prev) => {
        const patchedTarget = {
          ...targetPlayer,
          isFollowing: nextFollowing,
          followersCount: result.followersCount ?? targetPlayer.followersCount ?? 0,
          followingCount: result.followingCount ?? targetPlayer.followingCount ?? 0,
        }
        const nextFollowingList = nextFollowing
          ? prev.followingPlayers.some((p) => p.id === targetPlayer.id)
            ? patchList(prev.followingPlayers)
            : [patchedTarget, ...prev.followingPlayers]
          : prev.followingPlayers.filter((p) => p.id !== targetPlayer.id)

        return {
          ...prev,
          stats: {
            ...prev.stats,
            followingCount: nextFollowingList.length,
          },
          featuredPlayers: patchList(prev.featuredPlayers),
          availablePlayers: patchList(prev.availablePlayers),
          recentPlayers: patchList(prev.recentPlayers),
          followingPlayers: nextFollowingList,
        }
      })

      showToast(
        nextFollowing ? `Following ${targetPlayer.name}` : `Unfollowed ${targetPlayer.name}`,
        nextFollowing ? 'success' : 'info'
      )
    } catch (err) {
      if (err.status === 401) {
        expireSession(err.message || 'Your session expired. Please sign in again.')
      }
      showToast(err?.message || 'Unable to update follow status.', 'error')
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev)
        next.delete(targetPlayer.id)
        return next
      })
    }
  }

  return (
    <div className="app-page-container">
      {/* HEADER */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Football Community</h1>
          <p className="page-main-subtitle">
            Connect with local players, track squad availability, and grow your football circle.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link to="/discover-players" className="dashboard-btn find-btn">
            <CIcon icon={cilCompass} style={{ width: '14px', height: '14px' }} />
            <span>Full Player Directory</span>
          </Link>
          <Link to="/profile" className="btn-modal-cancel profile-action-link">
            My Availability
          </Link>
        </div>
      </div>

      {/* FACTUAL COMMUNITY METRICS */}
      <section className="my-matches-metrics-row" aria-label="Community statistics">
        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilPeople} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">
              {community.stats.totalDiscoverablePlayers}
            </span>
            <span className="metric-card-title">Discoverable Players</span>
          </div>
        </div>

        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilCheckCircle} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">
              {community.stats.lookingForMatchesCount}
            </span>
            <span className="metric-card-title">Looking for Matches</span>
          </div>
        </div>

        <div className="metric-summary-card">
          <div className="metric-card-icon">
            <CIcon icon={cilUserFollow} />
          </div>
          <div className="metric-card-content">
            <span className="metric-card-number">{community.stats.followingCount}</span>
            <span className="metric-card-title">Players You Follow</span>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="community-sections-stack">
          <PlayerSkeletonRow count={3} />
          <PlayerSkeletonRow count={3} />
        </div>
      ) : error ? (
        <div className="discovery-error-state" role="alert">
          <CIcon icon={cilWarning} style={{ width: '28px', height: '28px' }} />
          <h3>Unable to Load Community</h3>
          <p>{error}</p>
          <button
            type="button"
            className="dashboard-btn find-btn"
            onClick={() => loadCommunity()}
          >
            <CIcon icon={cilReload} style={{ width: '14px', height: '14px' }} />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <div className="community-sections-stack">
          {/* 1. PLAYERS YOU FOLLOW */}
          <section className="community-section-block">
            <div className="discovery-section-head">
              <div>
                <h2 className="discovery-section-title">Players You Follow</h2>
                <p className="discovery-section-sub">
                  Quick access to teammates and organizers in your network.
                </p>
              </div>
              <Link to="/discover-players" className="btn-inline-action">
                Find More Players
              </Link>
            </div>

            {community.followingPlayers.length === 0 ? (
              <div className="discovery-inline-note">
                You are not following any players yet. Follow active players below or browse the{' '}
                <Link to="/discover-players">Player Directory</Link>.
              </div>
            ) : (
              <div className="discover-players-grid">
                {community.followingPlayers.map((player) => (
                  <PlayerCard
                    key={`fol-${player.id}`}
                    player={player}
                    followBusy={pendingIds.has(player.id)}
                    onToggleFollow={handleToggleFollow}
                    isCurrentUser={user?.id === player.id}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 2. FEATURED ACTIVE PLAYERS (BY REAL STATS) */}
          <section className="community-section-block">
            <div className="discovery-section-head">
              <div>
                <h2 className="discovery-section-title">Featured Players</h2>
                <p className="discovery-section-sub">
                  Most active footballers based on verified matches played and hosted on MatchDay.
                </p>
              </div>
            </div>

            {community.featuredPlayers.length === 0 ? (
              <div className="discovery-inline-note">
                No public featured players found yet.
              </div>
            ) : (
              <div className="discover-players-grid">
                {community.featuredPlayers.map((player) => (
                  <PlayerCard
                    key={`feat-${player.id}`}
                    player={player}
                    followBusy={pendingIds.has(player.id)}
                    onToggleFollow={handleToggleFollow}
                    isCurrentUser={user?.id === player.id}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 3. LOOKING FOR MATCHES */}
          <section className="community-section-block">
            <div className="discovery-section-head">
              <div>
                <h2 className="discovery-section-title">Looking for Matches</h2>
                <p className="discovery-section-sub">
                  Players currently available to join upcoming games.
                </p>
              </div>
              <Link
                to="/discover-players?availability=available"
                className="btn-inline-action"
              >
                Filter Available Players
              </Link>
            </div>

            {community.availablePlayers.length === 0 ? (
              <div className="discovery-inline-note">
                No players are currently marked as looking for matches.
              </div>
            ) : (
              <div className="discover-players-grid">
                {community.availablePlayers.map((player) => (
                  <PlayerCard
                    key={`avail-${player.id}`}
                    player={player}
                    followBusy={pendingIds.has(player.id)}
                    onToggleFollow={handleToggleFollow}
                    isCurrentUser={user?.id === player.id}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 4. RECENTLY JOINED PLAYERS */}
          <section className="community-section-block">
            <div className="discovery-section-head">
              <div>
                <h2 className="discovery-section-title">Recently Joined</h2>
                <p className="discovery-section-sub">
                  New footballers who recently created a MatchDay account.
                </p>
              </div>
              <Link to="/discover-players?sort=recent" className="btn-inline-action">
                See All Newcomers
              </Link>
            </div>

            {community.recentPlayers.length === 0 ? (
              <div className="discovery-inline-note">
                No recently joined public players yet.
              </div>
            ) : (
              <div className="discover-players-grid">
                {community.recentPlayers.map((player) => (
                  <PlayerCard
                    key={`recp-${player.id}`}
                    player={player}
                    followBusy={pendingIds.has(player.id)}
                    onToggleFollow={handleToggleFollow}
                    isCurrentUser={user?.id === player.id}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default Community
