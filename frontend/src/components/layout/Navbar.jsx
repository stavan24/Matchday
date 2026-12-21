import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CNavbar, CContainer, CAvatar } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilSearch,
  cilBell,
  cilChatBubble,
  cilSun,
  cilMoon,
  cilAccountLogout,
  cilUser,
  cilChevronBottom,
  cilMenu,
} from '@coreui/icons'
import { useMatches } from '../../context/useMatches'
import { useTheme } from '../../context/useTheme'
import { useAuth } from '../../context/useAuth'
import { useNotifications } from '../../context/useNotifications'
import { useChat } from '../../context/useChat'

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/find-matches': 'Find Matches',
  '/community': 'Community',
  '/discover-players': 'Player Directory',
  '/create-match': 'Create Match',
  '/my-matches': 'My Matches',
  '/calendar': 'Match Calendar',
  '/messages': 'Messages',
  '/settings': 'Settings',
  '/profile': 'My Profile',
  '/notifications': 'Notifications',
  '/login': 'Sign In',
  '/register': 'Create Account',
}

const Navbar = ({ mobileNavOpen = false, onOpenMobileNav }) => {
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const searchContainerRef = useRef(null)
  const searchInputRef = useRef(null)
  const userMenuRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { setSearchFilter } = useMatches()
  const { resolvedTheme, toggleTheme } = useTheme()
  const { user, isAuthenticated, authLoading, logout } = useAuth()
  const { unreadCount, badgeEnabled } = useNotifications()
  const { summary: chatSummary } = useChat()
  const unreadMessages = isAuthenticated ? chatSummary?.totalUnread || 0 : 0

  const currentTitle = location.pathname.startsWith('/players/')
    ? 'Player Profile'
    : PAGE_TITLES[location.pathname] || 'MatchDay'

  useEffect(() => {
    if (!searchOpen) return
    searchInputRef.current?.focus()

    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target) &&
        !searchQuery.trim()
      ) {
        setSearchOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [searchOpen, searchQuery])

  useEffect(() => {
    if (!userMenuOpen) return
    const handleOutsideOrEsc = (e) => {
      if (e.type === 'keydown' && e.key === 'Escape') {
        setUserMenuOpen(false)
      } else if (
        e.type === 'mousedown' &&
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target)
      ) {
        setUserMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideOrEsc)
    document.addEventListener('keydown', handleOutsideOrEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutsideOrEsc)
      document.removeEventListener('keydown', handleOutsideOrEsc)
    }
  }, [userMenuOpen])

  const handleSearch = () => {
    const query = searchQuery.trim()

    if (!query) {
      setSearchOpen(false)
      return
    }

    setSearchFilter((prev) => ({ ...prev, query }))
    navigate(`/find-matches?q=${encodeURIComponent(query)}`)
  }

  return (
    <CNavbar className="matchday-navbar">
      <CContainer fluid className="navbar-content">
        {/* LEFT: HAMBURGER (MOBILE/TABLET) + PAGE TITLE */}
        <div className="navbar-left-cluster">
          {onOpenMobileNav && (
            <button
              type="button"
              className="navbar-icon-btn navbar-hamburger-btn"
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              onClick={onOpenMobileNav}
            >
              <CIcon icon={cilMenu} />
            </button>
          )}
          <div className="navbar-title">{currentTitle}</div>
        </div>

        {/* RIGHT: INTEGRATED UTILITIES */}
        <div className="navbar-actions">
          {/* SEARCH */}
          <div
            ref={searchContainerRef}
            className={`navbar-search ${searchOpen ? 'open' : ''}`}
          >
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search matches..."
              aria-label="Search matches"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearch()
                } else if (e.key === 'Escape') {
                  setSearchOpen(false)
                }
              }}
            />

            <button
              type="button"
              className="navbar-icon-btn search-btn"
              aria-label="Search matches"
              title="Search matches"
              onClick={() => {
                if (!searchOpen) {
                  setSearchOpen(true)
                  return
                }
                handleSearch()
              }}
            >
              <CIcon icon={cilSearch} />
            </button>
          </div>

          {/* THEME TOGGLE */}
          <button
            type="button"
            className="navbar-icon-btn theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={resolvedTheme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            <CIcon icon={resolvedTheme === 'light' ? cilMoon : cilSun} />
          </button>

          {/* MESSAGES */}
          {isAuthenticated && (
            <button
              type="button"
              className="navbar-icon-btn notification-btn"
              aria-label={
                unreadMessages > 0 ? `Messages (${unreadMessages} unread)` : 'Messages'
              }
              title={unreadMessages > 0 ? `Messages (${unreadMessages} unread)` : 'Messages'}
              onClick={() => navigate('/messages')}
            >
              <CIcon icon={cilChatBubble} />
              {unreadMessages > 0 && (
                <span className="notification-count-badge">
                  {unreadMessages > 99 ? '99+' : unreadMessages}
                </span>
              )}
            </button>
          )}

          {/* NOTIFICATIONS */}
          <button
            type="button"
            className="navbar-icon-btn notification-btn"
            aria-label={
              isAuthenticated && badgeEnabled && unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : 'Notifications'
            }
            title={
              isAuthenticated && badgeEnabled && unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : 'Notifications'
            }
            onClick={() => navigate('/notifications')}
          >
            <CIcon icon={cilBell} />
            {isAuthenticated && badgeEnabled && unreadCount > 0 && (
              <span className="notification-count-badge">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <span className="navbar-divider" aria-hidden="true" />

          {/* AUTH STATUS & USER AVATAR DROPDOWN */}
          {!authLoading &&
            (isAuthenticated ? (
              <div className="navbar-user-menu-wrap" ref={userMenuRef}>
                <button
                  type="button"
                  className="navbar-user-trigger"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  title={user?.tag || user?.email}
                >
                  <span className="navbar-user-name">{user?.name}</span>
                  <CAvatar
                    className="navbar-avatar"
                    src={user?.avatar || '/avatar.svg'}
                    alt={user?.name || 'Player profile'}
                  />
                  <CIcon icon={cilChevronBottom} className="navbar-user-chevron" />
                </button>

                {userMenuOpen && (
                  <div className="navbar-user-dropdown" role="menu">
                    <div className="navbar-dropdown-header">
                      <div className="navbar-dropdown-name">{user?.name}</div>
                      <div className="navbar-dropdown-tag">{user?.tag}</div>
                    </div>

                    <Link
                      to="/profile"
                      role="menuitem"
                      className="navbar-dropdown-item"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <CIcon icon={cilUser} className="navbar-dropdown-icon" />
                      <span>View Profile</span>
                    </Link>

                    <Link
                      to="/notifications"
                      role="menuitem"
                      className="navbar-dropdown-item"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <CIcon icon={cilBell} className="navbar-dropdown-icon" />
                      <span>Notifications</span>
                      {badgeEnabled && unreadCount > 0 && (
                        <span className="navbar-dropdown-badge">{unreadCount}</span>
                      )}
                    </Link>

                    <div className="navbar-dropdown-divider" />

                    <button
                      type="button"
                      role="menuitem"
                      className="navbar-dropdown-item navbar-dropdown-danger"
                      onClick={async () => {
                        setUserMenuOpen(false)
                        await logout()
                        navigate('/login', { replace: true })
                      }}
                    >
                      <CIcon icon={cilAccountLogout} className="navbar-dropdown-icon" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="navbar-auth-group">
                <Link to="/login" className="navbar-auth-link">
                  Sign in
                </Link>
                <CAvatar
                  className="navbar-avatar"
                  src="/avatar.svg"
                  alt="Guest profile"
                />
              </div>
            ))}
        </div>
      </CContainer>
    </CNavbar>
  )
}

export default Navbar
