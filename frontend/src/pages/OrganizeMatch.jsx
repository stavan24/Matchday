import { Link } from 'react-router-dom'
import PublicLayout from '../components/landing/PublicLayout'
import Seo from '../components/seo/Seo'
import { PUBLIC_CITY_LIST, buildWebPageSchema } from '../utils/seoConfig'

const ORGANIZE_TITLE = 'Organize Football Matches | Host 5v5, 7v7 & 11v11 Games — MatchDay'
const ORGANIZE_DESCRIPTION =
  'Organize friendly 5v5, 7v7, or 11v11 football matches on MatchDay. Manage player limits automatically, track rosters, and coordinate squads in match chat.'

const HOST_FEATURES = [
  {
    title: 'Flexible Match Formats',
    detail:
      'Pick 5v5, 7v7, or 11v11 presets—or set a custom capacity up to 30 players depending on your turf booking.',
  },
  {
    title: 'Conflict-Safe Slot Locking',
    detail:
      'MatchDay enforces player caps atomically so the final available spot is never double-booked.',
  },
  {
    title: 'Target Specific Positions',
    detail:
      'Need a goalkeeper or defenders to balance teams? Tag open positions so matching local players spot your game.',
  },
  {
    title: 'Built-In Squad Chat & Alerts',
    detail:
      'Get notified when players join or leave, and coordinate arrival or kit colors inside your match group chat.',
  },
]

const OrganizeMatch = () => {
  return (
    <PublicLayout>
      <Seo
        title={ORGANIZE_TITLE}
        description={ORGANIZE_DESCRIPTION}
        canonicalPath="/organize-match"
        jsonLd={buildWebPageSchema({
          name: ORGANIZE_TITLE,
          description: ORGANIZE_DESCRIPTION,
          path: '/organize-match',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Organize a Match', path: '/organize-match' },
          ],
        })}
      />

      <section className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl py-section">
        <nav aria-label="Breadcrumb" className="mb-gutter-lg font-label text-label-md text-on-surface-variant">
          <Link to="/" className="text-on-surface-variant hover:text-primary no-underline">
            Home
          </Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span className="text-on-surface">Organize a Match</span>
        </nav>

        <div className="max-w-3xl flex flex-col gap-gutter-lg mb-gutter-2xl">
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            For Match Hosts &amp; Captains
          </span>
          <h1 className="font-display text-display-xl-mobile md:text-display-lg text-on-surface text-balance m-0">
            Organize football matches without chasing RSVPs.
          </h1>
          <p className="font-body text-body-md md:text-body-lg text-on-surface-variant text-pretty m-0">
            Booked a turf and short on numbers? Publish your match details on MatchDay, choose your
            format and skill level, and let local players reserve open spots cleanly.
          </p>

          <div className="flex flex-col sm:flex-row gap-gutter-md pt-gutter-xs">
            <Link
              to="/create-match"
              className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover no-underline font-label text-label-lg font-semibold"
            >
              Host a Match Now
            </Link>
            <Link
              to="/find-matches"
              className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover no-underline font-label text-label-lg"
            >
              Browse Existing Matches
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg mb-gutter-2xl">
          {HOST_FEATURES.map((feat) => (
            <article
              key={feat.title}
              className="p-gutter-lg rounded-lg bg-surface-container border border-outline flex flex-col gap-gutter-sm"
            >
              <h2 className="font-title text-title-md text-on-surface m-0">{feat.title}</h2>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty m-0">
                {feat.detail}
              </p>
            </article>
          ))}
        </div>

        <section className="p-gutter-xl rounded-xl bg-surface-container-low border border-outline">
          <h2 className="font-headline text-headline-md text-on-surface mb-gutter-sm">
            Launch or Join Games by City
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mb-gutter-md">
            See local football pages to check active match formats or start hosting in your area.
          </p>
          <div className="flex flex-wrap gap-gutter-sm">
            {PUBLIC_CITY_LIST.map((city) => (
              <Link
                key={city.slug}
                to={`/cities/${city.slug}`}
                className="px-gutter-md py-2 rounded bg-surface-container border border-outline text-on-surface hover:border-primary/60 no-underline font-label text-label-md"
              >
                {city.name}
              </Link>
            ))}
          </div>
        </section>
      </section>
    </PublicLayout>
  )
}

export default OrganizeMatch
