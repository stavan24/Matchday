import { Link } from 'react-router-dom'
import LandingLogo from './LandingLogo'

const LandingFooter = () => {
  return (
    <footer className="border-t border-outline bg-surface-container-low">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl py-gutter-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-gutter-xl pb-gutter-2xl border-b border-outline-variant">
          <div className="md:col-span-4 flex flex-col gap-gutter-md">
            <LandingLogo size={24} to="/" />
            <p className="font-body text-body-sm text-on-surface-variant max-w-sm text-pretty m-0">
              Find football matches near you, organize friendly 5v5, 7v7, and 11v11 games, and
              connect with a growing amateur football community.
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm text-on-surface uppercase tracking-wider mb-1">
              Explore
            </h3>
            <Link
              to="/find-matches"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              Find Football Matches
            </Link>
            <Link
              to="/organize-match"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              Organize a Match
            </Link>
            <Link
              to="/how-it-works"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              How MatchDay Works
            </Link>
            <Link
              to="/about"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              About MatchDay
            </Link>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm text-on-surface uppercase tracking-wider mb-1">
              Cities
            </h3>
            <Link
              to="/cities/thane"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              Football Matches in Thane
            </Link>
            <Link
              to="/cities/mumbai"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              Football Matches in Mumbai
            </Link>
            <Link
              to="/cities/navi-mumbai"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              Football Matches in Navi Mumbai
            </Link>
            <Link
              to="/cities/pune"
              className="font-body text-body-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change w-fit no-underline"
            >
              Football Community in Pune
            </Link>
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
        </div>

        <div className="pt-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-on-surface-variant m-0">© 2026 MatchDay</p>
          <p className="font-label text-label-sm text-on-surface-variant m-0">
            Built for the love of the game
          </p>
        </div>
      </div>
    </footer>
  )
}

export default LandingFooter
