import { Link } from 'react-router-dom'

const LandingLogo = ({ size = 28, to = '/' }) => (
  <Link
    to={to}
    className="inline-flex items-center gap-gutter-sm text-on-surface no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm"
  >
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="1.5"
        width="25"
        height="25"
        rx="6"
        stroke="#29332B"
        strokeWidth="1.5"
        fill="#151B16"
      />
      <line x1="14" y1="2" x2="14" y2="26" stroke="#29332B" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="4.5" stroke="#A3E635" strokeWidth="1.75" />
      <circle cx="14" cy="14" r="1.5" fill="#A3E635" />
    </svg>
    <span className="font-headline text-title-md text-on-surface tracking-tight">
      MatchDay
    </span>
  </Link>
)

export default LandingLogo
