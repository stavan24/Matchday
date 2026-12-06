import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CNavbar, CContainer, CAvatar } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilSearch, cilBell, cilSun, cilMoon, cilAccountLogout } from '@coreui/icons'
import { useMatches } from '../../context/useMatches'
import { useTheme } from '../../context/useTheme'
import { useAuth } from '../../context/useAuth'

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/find-matches': 'Find Matches',
  '/create-match': 'Create Match',
  '/my-matches': 'My Matches',
  '/calendar': 'Match Calendar',
  '/settings': 'Settings',
  '/login': 'Sign In',
  '/register': 'Create Account',
}

const Navbar = () => {
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const searchContainerRef = useRef(null)
  const searchInputRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { setSearchFilter } = useMatches()
  const { theme, toggleTheme } = useTheme()
  const { user, isAuthenticated, authLoading, logout } = useAuth()

  const currentTitle = PAGE_TITLES[location.pathname] || 'MatchDay'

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
        {/* LEFT: PAGE TITLE */}
        <div className="navbar-title">{currentTitle}</div>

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
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            <CIcon icon={theme === 'light' ? cilMoon : cilSun} />
          </button>

          {/* NOTIFICATIONS */}
          <button
            type="button"
            className="navbar-icon-btn notification-btn"
            aria-label="Notifications"
            title="Notifications"
          >
            <CIcon icon={cilBell} />
            <span className="notification-dot" />
          </button>

          <span className="navbar-divider" aria-hidden="true" />

          {/* AUTH STATUS & PROFILE */}
          {!authLoading && (
            isAuthenticated ? (
              <div className="navbar-auth-group">
                <span className="navbar-user-name" title={user?.tag || user?.email}>
                  {user?.name}
                </span>
                <button
                  type="button"
                  className="navbar-icon-btn"
                  onClick={logout}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <CIcon icon={cilAccountLogout} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="navbar-auth-link">
                Sign in
              </Link>
            )
          )}

          {/* PROFILE AVATAR */}
          <CAvatar
            className="navbar-avatar"
            src={user?.avatar || '/avatar.svg'}
            alt={user?.name || 'Player profile'}
          />
        </div>
      </CContainer>
    </CNavbar>
  )
}

export default Navbar
