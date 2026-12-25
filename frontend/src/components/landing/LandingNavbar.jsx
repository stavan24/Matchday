import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LandingLogo from './LandingLogo'

const NAV_ITEMS = [
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#features', label: 'Features' },
  { href: '#community', label: 'Community' },
  { href: '#about', label: 'About' },
]

const LandingNavbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!mobileMenuOpen) return undefined
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [mobileMenuOpen])

  const handleAnchorClick = (e, href) => {
    e.preventDefault()
    setMobileMenuOpen(false)
    const id = href.replace(/^#/, '')
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-outline">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl h-16 flex items-center justify-between gap-gutter-md">
        <LandingLogo size={28} to="/" />

        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-gutter-xl">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchorClick(e, item.href)}
              className="font-label text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-state-change ease-state-change no-underline"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-gutter-sm">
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
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleAnchorClick(e, item.href)}
                className="font-label text-label-lg text-on-surface-variant hover:text-on-surface py-1 no-underline"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline">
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
          </div>
        </div>
      )}
    </header>
  )
}

export default LandingNavbar
