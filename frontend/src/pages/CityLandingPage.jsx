import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PublicLayout from '../components/landing/PublicLayout'
import Seo from '../components/seo/Seo'
import NotFound from './NotFound'
import { getMatches } from '../services/api'
import { mapMatchFromApi } from '../utils/matchMapper'
import {
  PUBLIC_CITIES,
  PUBLIC_CITY_LIST,
  buildWebPageSchema,
} from '../utils/seoConfig'

const CityLandingPage = ({ citySlugOverride = null }) => {
  const { citySlug: paramSlug } = useParams()
  const resolvedSlug = (citySlugOverride || paramSlug || '').toLowerCase()
  const city = PUBLIC_CITIES[resolvedSlug] || null

  const [cityMatches, setCityMatches] = useState([])
  const [matchesState, setMatchesState] = useState('idle') // 'idle' | 'loading' | 'ready' | 'error'

  useEffect(() => {
    if (!city || !city.hasLiveDirectorySupport) return undefined
    const controller = new AbortController()
    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return null
        setMatchesState('loading')
        return getMatches(
          { location: city.queryLocation, status: 'upcoming', sort: 'soonest', limit: 3 },
          { signal: controller.signal }
        )
      })
      .then((res) => {
        if (!res || controller.signal.aborted) return
        const items = Array.isArray(res.data) ? res.data.map(mapMatchFromApi) : []
        setCityMatches(items)
        setMatchesState('ready')
      })
      .catch((err) => {
        if (err.name === 'AbortError' || controller.signal.aborted) return
        setCityMatches([])
        setMatchesState('error')
      })

    return () => controller.abort()
  }, [city])

  if (!city) {
    return <NotFound />
  }

  const pagePath = `/cities/${city.slug}`

  return (
    <PublicLayout>
      <Seo
        title={city.title}
        description={city.description}
        canonicalPath={pagePath}
        jsonLd={buildWebPageSchema({
          name: city.title,
          description: city.description,
          path: pagePath,
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Find Matches', path: '/find-matches' },
            { name: city.name, path: pagePath },
          ],
        })}
      />

      <section className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl py-section">
        <nav aria-label="Breadcrumb" className="mb-gutter-lg font-label text-label-md text-on-surface-variant">
          <Link to="/" className="text-on-surface-variant hover:text-primary no-underline">
            Home
          </Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <Link to="/find-matches" className="text-on-surface-variant hover:text-primary no-underline">
            Find Matches
          </Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span className="text-on-surface">{city.name}</span>
        </nav>

        <div className="max-w-3xl flex flex-col gap-gutter-lg mb-gutter-2xl">
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            {city.heroKicker}
          </span>
          <h1 className="font-display text-display-xl-mobile md:text-display-lg text-on-surface text-balance m-0">
            {city.h1}
          </h1>
          <p className="font-body text-body-md md:text-body-lg text-on-surface-variant text-pretty m-0">
            {city.heroSubtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-gutter-md">
            <Link
              to={city.hasLiveDirectorySupport ? `/find-matches?location=${encodeURIComponent(city.queryLocation)}` : '/find-matches'}
              className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover no-underline font-label text-label-lg font-semibold"
            >
              {city.hasLiveDirectorySupport ? `Browse ${city.name} Matches` : 'Browse Active Matches'}
            </Link>
            <Link
              to="/organize-match"
              className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover no-underline font-label text-label-lg"
            >
              Organize a {city.name} Game
            </Link>
          </div>
        </div>

        {/* Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg mb-gutter-2xl">
          {city.highlights.map((item) => (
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

        {/* Real Live Upcoming Matches Section (only when genuinely returned by backend) */}
        {city.hasLiveDirectorySupport && (
          <section className="p-gutter-xl rounded-xl bg-surface-container-low border border-outline mb-gutter-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md mb-gutter-lg">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface m-0">
                  Upcoming Sessions in {city.name}
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant mt-1 mb-0">
                  Live upcoming fixtures currently open for registration.
                </p>
              </div>
              <Link
                to={`/find-matches?location=${encodeURIComponent(city.queryLocation)}`}
                className="font-label text-label-md text-primary hover:text-primary-hover no-underline w-fit"
              >
                View all in {city.name} &rarr;
              </Link>
            </div>

            {matchesState === 'loading' && (
              <p className="font-body text-body-sm text-on-surface-variant m-0">
                Loading upcoming {city.name} sessions...
              </p>
            )}

            {matchesState === 'ready' && cityMatches.length === 0 && (
              <p className="font-body text-body-sm text-on-surface-variant m-0">
                No upcoming open matches are listed in {city.name} right now. Sign in to host the
                next session or explore games across neighboring cities.
              </p>
            )}

            {matchesState === 'error' && (
              <p className="font-body text-body-sm text-on-surface-variant m-0">
                Open the live <Link to={`/find-matches?location=${encodeURIComponent(city.queryLocation)}`} className="text-primary no-underline">Find Matches directory</Link> to view current {city.name} availability.
              </p>
            )}

            {cityMatches.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                {cityMatches.map((m) => (
                  <Link
                    key={m.id}
                    to={`/find-matches?matchId=${encodeURIComponent(m.id)}`}
                    className="p-gutter-md rounded-lg bg-surface-container border border-outline hover:border-primary/60 no-underline flex flex-col gap-2"
                  >
                    <span className="font-label text-label-sm text-primary uppercase">
                      {m.format} · {m.skill}
                    </span>
                    <h3 className="font-title text-title-md text-on-surface m-0">{m.title}</h3>
                    <p className="font-body text-body-sm text-on-surface-variant m-0">
                      {m.venue} · {m.date} · {m.time}
                    </p>
                    <span className="font-label text-label-sm text-on-surface">
                      {m.availableSlots > 0 ? `${m.availableSlots} slots open` : 'Squad full'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Editorial Guide */}
        <article className="p-gutter-xl rounded-xl bg-surface-container border border-outline mb-gutter-2xl">
          <h2 className="font-headline text-headline-md text-on-surface mb-gutter-md">
            {city.overviewHeading}
          </h2>
          <div className="flex flex-col gap-gutter-md max-w-prose">
            {city.overviewParagraphs.map((para) => (
              <p key={para} className="font-body text-body-md text-on-surface-variant text-pretty m-0">
                {para}
              </p>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-gutter-lg">
            {city.formats.map((fmt) => (
              <span
                key={fmt}
                className="px-3 py-1 rounded-full bg-surface-container-low border border-outline font-label text-label-sm text-on-surface-variant"
              >
                {fmt}
              </span>
            ))}
          </div>
        </article>

        {/* Cross-linking other cities */}
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider mr-2">
            Other Cities:
          </span>
          {PUBLIC_CITY_LIST.filter((other) => other.slug !== city.slug).map((other) => (
            <Link
              key={other.slug}
              to={`/cities/${other.slug}`}
              className="px-gutter-md py-2 rounded bg-surface-container border border-outline text-on-surface hover:border-primary/60 no-underline font-label text-label-md"
            >
              {other.name}
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout>
  )
}

export default CityLandingPage
