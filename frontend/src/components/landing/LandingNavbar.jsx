import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import LandingLogo from './LandingLogo'

const NAV_ITEMS = [
  { to: '/find-matches', anchorId: null, label: 'Find Matches' },
  { to: '/how-it-works', anchorId: 'how-it-works', label: 'How It Works' },
  { to: '/organize-match', anchorId: null, label: 'Host a Match' },
  { to: '/about', anchorId: 'about', label: 'About' },
]

const LandingNavbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const isLandingHome = location.pathname === '/'

  useEffect(() => {
    if (!mobileMenuOpen) return undefined
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [mobileMenuOpen])

  const handleNavClick = (e, item) => {
    setMobileMenuOpen(false)
    if (isLandingHome && item.anchorId) {
      const el = document.getElementById(item.anchorId)
      if (el) {
        e.preventDefault()
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl h-16 flex items-center justify-between gap-gutter-md">
        <LandingLogo size={28} to="/" />

        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-gutter-xl">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => handleNavClick(e, item)}
                className={`font-label text-label-md transition-colors duration-state-change ease-state-change no-underline ${
                  isActive ? 'text-primary font-semibold' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="hidden md:flex items-center gap-gutter-sm">
          {isAuthenticated ? (
            <Link
              to="/"
              className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary no-underline font-label text-label-md font-semibold"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover hover:border-on-surface-variant transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary no-underline font-label text-label-md"
              >
                Sign In
              </Link>

              <Link
                to="/register"
                className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary no-underline font-label text-label-md font-semibold"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          id="mobile-menu-toggle"
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
        >
          {mobileMenuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-lg"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-gutter-md mb-gutter-lg">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => handleNavClick(e, item)}
                className="font-label text-label-lg text-on-surface-variant hover:text-on-surface py-1 no-underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  navigate('/')
                }}
                className="w-full inline-flex items-center justify-center px-gutter-lg py-3 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change cursor-pointer font-label text-label-lg font-semibold"
              >
                Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    navigate('/login')
                  }}
                  className="w-full inline-flex items-center justify-center px-gutter-lg py-3 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover transition-colors duration-state-change cursor-pointer font-label text-label-lg"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    navigate('/register')
                  }}
                  className="w-full inline-flex items-center justify-center px-gutter-lg py-3 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change cursor-pointer font-label text-label-lg font-semibold"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default LandingNavbar
