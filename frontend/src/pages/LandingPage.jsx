import { Link } from 'react-router-dom'
import PublicLayout from '../components/landing/PublicLayout'
import Seo from '../components/seo/Seo'
import {
  ORGANIZATION_SCHEMA,
  PUBLIC_CITY_LIST,
  WEBSITE_SCHEMA,
  buildWebPageSchema,
} from '../utils/seoConfig'

import heroPitchImg from '../assets/landing/image_1.webp'
import findMatchesImg from '../assets/landing/image_2.webp'
import hostGameImg from '../assets/landing/image_3.webp'
import meetPlayersImg from '../assets/landing/image_4.webp'
import matchChatsImg from '../assets/landing/image_5.webp'
import communityPitchImg from '../assets/landing/image_6.webp'

const FeatureLocationIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
)

const FeatureCalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="17" rx="2" />
    <path d="M8 2v4M16 2v4M3 10h18M12 14h4M14 12v4" />
  </svg>
)

const FeatureGroupIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
)

const FeatureForumIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
)

const StepAccountIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <path d="M20 8v6M23 11h-6" />
  </svg>
)

const StepSoccerIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" />
    <polygon points="12,7.5 16,10.4 14.5,15 9.5,15 8,10.4" />
    <path d="M12 7.5V2.8M16 10.4l4.2-1.4M14.5 15l2.7 3.8M9.5 15l-2.7 3.8M8 10.4L3.8 9" />
  </svg>
)

const StepPitchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="12" y1="5" x2="12" y2="19" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
)

const FEATURES = [
  {
    title: 'Find Matches',
    description:
      'Find football matches near you across 5v5, 7v7, and 11v11 pitches and join local games with open slots.',
    image: findMatchesImg,
    alt: 'Aerial view of a floodlit artificial turf football pitch at night',
    to: '/find-matches',
    linkLabel: 'Browse open matches',
    Icon: FeatureLocationIcon,
  },
  {
    title: 'Host a Game',
    description:
      'Organize football matches with clear kickoff times, skill tiers, and automatic squad capacity.',
    image: hostGameImg,
    alt: 'Football captain organizing match details on the pitch sideline',
    to: '/organize-match',
    linkLabel: 'Learn how hosting works',
    Icon: FeatureCalendarIcon,
  },
  {
    title: 'Meet Players',
    description:
      'Find football players nearby, follow teammates, and build a reliable amateur football community.',
    image: meetPlayersImg,
    alt: 'Teammates gathering and talking on a turf football pitch before kickoff',
    to: '/about',
    linkLabel: 'About our community',
    Icon: FeatureGroupIcon,
  },
  {
    title: 'Match Chats',
    description:
      'Coordinate pre-kickoff logistics directly with your squad in built-in match group chats.',
    image: matchChatsImg,
    alt: 'Football team in a focused pre-match huddle under night floodlights',
    to: '/how-it-works',
    linkLabel: 'See how coordination works',
    Icon: FeatureForumIcon,
  },
]

const STEPS = [
  {
    number: '01',
    title: 'Create Your Player Profile',
    description:
      'Join the amateur football community with your preferred position, skill level, and home city.',
    Icon: StepAccountIcon,
  },
  {
    number: '02',
    title: 'Find or Organize a Match',
    description:
      'Play football near you by joining an open local fixture or hosting your own 5v5, 7v7, or 11v11 session.',
    Icon: StepSoccerIcon,
  },
  {
    number: '03',
    title: 'Show Up and Play Together',
    description:
      'Confirm attendance in your squad chat, arrive on pitch, and turn every evening kickoff into a proper game.',
    Icon: StepPitchIcon,
  },
]

const HOME_TITLE = 'MatchDay | Find Local Football Matches Near You & Organize Games'
const HOME_DESCRIPTION =
  'Find football matches near you, connect with players nearby, and organize friendly 5v5, 7v7, and 11v11 games in Thane, Mumbai, and Navi Mumbai on MatchDay.'

const LandingPage = () => {
  const scrollToFeatures = (e) => {
    e.preventDefault()
    const el = document.getElementById('features')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <PublicLayout>
      <Seo
        title={HOME_TITLE}
        description={HOME_DESCRIPTION}
        canonicalPath="/"
        jsonLd={[
          WEBSITE_SCHEMA,
          ORGANIZATION_SCHEMA,
          buildWebPageSchema({
            name: HOME_TITLE,
            description: HOME_DESCRIPTION,
            path: '/',
          }),
        ]}
      />

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl pt-gutter-2xl pb-section lg:py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl lg:gap-gutter-2xl items-center">
          <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
            <span
              role="status"
              className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded-full bg-surface-container border border-outline text-primary"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm uppercase tracking-wider">
                BUILT FOR THE LOVE OF THE GAME
              </span>
            </span>

            <h1 className="font-display text-display-xl-mobile md:text-display-lg lg:text-display-xl text-on-surface text-balance m-0">
              YOUR GAME.
              <br />
              YOUR PEOPLE.
              <br />
              <span className="text-primary">YOUR MATCH.</span>
            </h1>

            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant max-w-prose text-pretty m-0">
              Find football matches near you, connect with footballers nearby, and organize friendly
              games. Whether you want to join existing local sessions or host your own squad,
              MatchDay helps you turn an empty pitch into a game worth playing.
            </p>

            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-xs">
              <Link
                to="/find-matches"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary no-underline font-label text-label-lg font-semibold"
              >
                Find Your Next Match
              </Link>

              <a
                href="#features"
                onClick={scrollToFeatures}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover hover:border-on-surface-variant transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary no-underline font-label text-label-lg"
              >
                Explore MatchDay
              </a>
            </div>

            <p className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest pt-gutter-xs m-0">
              FIND PLAYERS · ORGANIZE GAMES · BUILD LOCAL FOOTBALL COMMUNITIES
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-xl overflow-hidden border border-outline bg-surface-container">
              <img
                src={heroPitchImg}
                width={1080}
                height={806}
                fetchPriority="high"
                decoding="sync"
                alt="Amateur football players competing on a floodlit artificial turf pitch at night"
                className="w-full h-80 sm:h-96 lg:h-[520px] object-cover object-center block"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/85 via-transparent to-background/20 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-background/40 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      {/* Platform Features Section */}
      <section id="features" className="border-t border-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl">
          <div className="max-w-2xl mb-gutter-2xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-display-lg-mobile lg:text-display-lg text-on-surface text-balance mb-gutter-md">
              Everything you need to play football near you.
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant text-pretty m-0">
              From finding local football games with open spots to organizing your own 5v5 or 7v7
              fixture, MatchDay keeps every kickoff structured and social.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {FEATURES.map(({ title, description, image, alt, to, linkLabel, Icon }) => (
              <article
                key={title}
                className="group h-full flex flex-col justify-between bg-surface-container border border-outline rounded-lg overflow-hidden hover:border-on-surface-variant hover:-translate-y-1 transition-all duration-card-hover ease-card-hover"
              >
                <div className="p-gutter-lg flex flex-col gap-gutter-md">
                  <header className="flex items-center gap-gutter-md">
                    <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center shrink-0">
                      <Icon />
                    </div>
                    <h3 className="font-title text-title-md text-on-surface m-0">{title}</h3>
                  </header>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty m-0">
                    {description}
                  </p>
                  <Link
                    to={to}
                    className="font-label text-label-md text-primary hover:text-primary-hover no-underline w-fit"
                  >
                    {linkLabel} &rarr;
                  </Link>
                </div>
                <div className="px-gutter-lg pb-gutter-lg">
                  <div className="relative rounded-md overflow-hidden border border-outline-variant bg-surface-container-low">
                    <img
                      src={image}
                      width={760}
                      height={424}
                      loading="lazy"
                      decoding="async"
                      alt={alt}
                      className="w-full h-44 object-cover block"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/50 via-transparent to-transparent pointer-events-none" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="border-t border-outline-variant bg-surface-container-low py-section"
      >
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-2xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-display-lg-mobile lg:text-display-lg text-on-surface text-balance m-0">
              Three steps. One beautiful game.
            </h2>
            <Link
              to="/how-it-works"
              className="font-label text-label-md text-primary hover:text-primary-hover no-underline w-fit"
            >
              Read full walkthrough &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
            {STEPS.map(({ number, title, description, Icon }) => (
              <div key={number} className="flex flex-col gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <span className="font-mono text-mono-lg text-primary tabular-nums">
                    {number}
                  </span>
                  <div className="h-px flex-1 bg-outline" aria-hidden="true" />
                  <span className="text-on-surface-variant inline-flex items-center">
                    <Icon />
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-on-surface m-0">{title}</h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty m-0">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Local City Football Hubs Section */}
      <section id="cities" className="border-t border-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl">
          <div className="max-w-2xl mb-gutter-xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-display-lg-mobile lg:text-display-lg text-on-surface text-balance mb-gutter-md">
              Local amateur football communities
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant text-pretty m-0">
              Join local football games with active communities for football matches in Thane,
              football matches in Mumbai, and Navi Mumbai, or start organizing your first pitch
              session in Pune.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {PUBLIC_CITY_LIST.map((city) => (
              <Link
                key={city.slug}
                to={`/cities/${city.slug}`}
                className="flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-lg bg-surface-container border border-outline hover:border-primary/60 transition-colors no-underline"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase tracking-wider text-primary">
                    {city.hasLiveDirectorySupport ? 'Active City Hub' : 'Organizer Expansion'}
                  </span>
                  <h3 className="font-title text-title-md text-on-surface m-0">
                    Football in {city.name}
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty m-0">
                    {city.heroSubtitle}
                  </p>
                </div>
                <span className="font-label text-label-md text-primary">
                  Explore {city.name} &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Community Section */}
      <section id="community" className="border-t border-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl">
          <div className="relative rounded-xl overflow-hidden border border-outline bg-surface-container min-h-[420px] flex items-end md:items-center">
            <img
              src={communityPitchImg}
              width={1280}
              height={714}
              loading="lazy"
              decoding="async"
              alt="Amateur football team walking together across a floodlit pitch at night"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/30 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-background/30 pointer-events-none" />

            <div className="relative z-10 p-gutter-xl md:p-gutter-2xl max-w-xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile md:text-display-lg-mobile lg:text-display-lg text-on-surface text-balance m-0">
                Football is better together.
              </h2>
              <p className="font-body text-body-md md:text-body-lg text-on-surface-variant text-pretty m-0">
                Meet new players, build your team, organize football matches, and make every
                match count.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section id="about" className="border-t border-outline-variant py-section">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl">
          <div className="relative rounded-xl border border-outline bg-surface-container overflow-hidden p-gutter-lg md:p-gutter-2xl lg:py-20 flex flex-col items-center text-center gap-gutter-lg">
            <div className="w-16 h-1 rounded-full bg-primary" aria-hidden="true" />

            <h2 className="font-display text-display-xl-mobile md:text-display-lg lg:text-display-xl text-on-surface text-balance m-0">
              THE PITCH IS WAITING.
            </h2>

            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant max-w-prose text-pretty m-0">
              Your next match is closer than you think. Join MatchDay to find football matches near
              you or host a friendly session with players in your area.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md">
              <Link
                to="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg sm:px-gutter-xl py-4 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary no-underline font-label text-label-lg font-semibold"
              >
                <span>Join MatchDay — It&apos;s Free</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                  <path d="M5 12h14M13 5l7 7-7 7" />
                </svg>
              </Link>
              <Link
                to="/organize-match"
                className="w-full sm:w-auto inline-flex items-center justify-center px-gutter-lg py-4 rounded bg-surface-container-high border border-outline text-on-surface hover:bg-surface-hover transition-colors no-underline font-label text-label-lg"
              >
                Organize a Match
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

export default LandingPage
