import { Link } from 'react-router-dom'
import LandingLogo from './LandingLogo'

const LandingFooter = () => {
  const scrollToSection = (e, id) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <footer className="border-t border-outline bg-surface-container-low">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl py-gutter-2xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-2xl border-b border-outline-variant">
          <div className="md:col-span-5 flex flex-col gap-gutter-md">
            <LandingLogo size={24} to="/" />
            <p className="font-body text-body-sm text-on-surface-variant max-w-sm text-pretty">
              Discover nearby friendly matches, organize games, and connect with local footballers.
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm text-on-surface uppercase tracking-wider mb-1">
              Product
            </h3>
            <a
              href="#features"
              onClick={(e) => scrollToSection(e, 'features')}
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => scrollToSection(e, 'how-it-works')}
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              How It Works
            </a>
          </div>

          <div className="md:col-span-2 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm text-on-surface uppercase tracking-wider mb-1">
              Account
            </h3>
            <Link
              to="/login"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change text-left w-fit no-underline"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change text-left w-fit no-underline"
            >
              Get Started
            </Link>
          </div>

          <div className="md:col-span-2 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm text-on-surface uppercase tracking-wider mb-1">
              Social
            </h3>
            <div className="flex items-center gap-gutter-md">
              <a
                href="#community"
                onClick={(e) => scrollToSection(e, 'community')}
                aria-label="MatchDay on X"
                className="w-9 h-9 rounded bg-surface-container border border-outline flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:border-on-surface-variant transition-colors duration-state-change"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="#community"
                onClick={(e) => scrollToSection(e, 'community')}
                aria-label="MatchDay on Instagram"
                className="w-9 h-9 rounded bg-surface-container border border-outline flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:border-on-surface-variant transition-colors duration-state-change"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-on-surface-variant">© 2026 MatchDay</p>
          <p className="font-label text-label-sm text-on-surface-variant">
            Built for the love of the game
          </p>
        </div>
      </div>
    </footer>
  )
}

export default LandingFooter
