import { Link } from 'react-router-dom'
import PublicLayout from '../components/landing/PublicLayout'
import Seo from '../components/seo/Seo'
import {
  ORGANIZATION_SCHEMA,
  PUBLIC_CITY_LIST,
  buildWebPageSchema,
} from '../utils/seoConfig'

const ABOUT_TITLE = 'About MatchDay | Local Amateur Football Community Platform'
const ABOUT_DESCRIPTION =
  'Learn how MatchDay connects amateur football players, helps hosts organize 5v5, 7v7, and 11v11 matches, and builds active local football communities.'

const PILLARS = [
  {
    title: 'Real Squad Transparency',
    detail:
      'Every match displays clear kickoff times, pitch format, skill level, and live available slots so players commit with confidence.',
  },
  {
    title: 'Built for Organizers & Walk-Ons',
    detail:
      'Whether you captain a regular weekly turf group or moved to a new neighborhood looking to play football nearby, MatchDay keeps rosters organized.',
  },
  {
    title: 'Direct Match Coordination',
    detail:
      'Confirmed players communicate inside dedicated match group chats and direct conversations without sharing personal phone numbers publicly.',
  },
]

const About = () => {
  return (
    <PublicLayout>
      <Seo
        title={ABOUT_TITLE}
        description={ABOUT_DESCRIPTION}
        canonicalPath="/about"
        jsonLd={[
          ORGANIZATION_SCHEMA,
          buildWebPageSchema({
            name: ABOUT_TITLE,
            description: ABOUT_DESCRIPTION,
            path: '/about',
            type: 'AboutPage',
            breadcrumbs: [
              { name: 'Home', path: '/' },
              { name: 'About MatchDay', path: '/about' },
            ],
          }),
        ]}
      />

      <section className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl py-section">
        <nav aria-label="Breadcrumb" className="mb-gutter-lg font-label text-label-md text-on-surface-variant">
          <Link to="/" className="text-on-surface-variant hover:text-primary no-underline">
            Home
          </Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span className="text-on-surface">About</span>
        </nav>

        <div className="max-w-3xl flex flex-col gap-gutter-lg mb-gutter-2xl">
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            About MatchDay
          </span>
          <h1 className="font-display text-display-xl-mobile md:text-display-lg text-on-surface text-balance m-0">
            Turning empty pitches into reliable local games.
          </h1>
          <p className="font-body text-body-md md:text-body-lg text-on-surface-variant text-pretty m-0">
            MatchDay is an amateur football community platform designed to help players find local
            football matches, meet nearby teammates, and organize structured pickup games without
            scattered spreadsheets or last-minute dropouts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg mb-gutter-2xl">
          {PILLARS.map((item) => (
            <article
              key={item.title}
              className="p-gutter-lg rounded-lg bg-surface-container border border-outline flex flex-col gap-gutter-sm"
            >
              <h2 className="font-title text-title-md text-on-surface m-0">{item.title}</h2>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty m-0">
                {item.detail}
              </p>
            </article>
          ))}
        </div>

        <section className="p-gutter-xl rounded-xl bg-surface-container-low border border-outline mb-gutter-2xl">
          <h2 className="font-headline text-headline-md text-on-surface mb-gutter-md">
            Where Players Connect
          </h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose mb-gutter-lg">
            Browse local football hubs or check open upcoming sessions across our supported cities.
          </p>
          <div className="flex flex-wrap gap-gutter-sm">
            {PUBLIC_CITY_LIST.map((city) => (
              <Link
                key={city.slug}
                to={`/cities/${city.slug}`}
                className="px-gutter-md py-2 rounded bg-surface-container border border-outline text-on-surface hover:border-primary/60 no-underline font-label text-label-md"
              >
                Football in {city.name}
              </Link>
            ))}
          </div>
        </section>

        <div className="flex flex-col sm:flex-row gap-gutter-md">
          <Link
            to="/find-matches"
            className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover no-underline font-label text-label-lg font-semibold"
          >
            Browse Open Matches
          </Link>
          <Link
            to="/organize-match"
            className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover no-underline font-label text-label-lg"
          >
            Organize a Match
          </Link>
        </div>
      </section>
    </PublicLayout>
  )
}

export default About
