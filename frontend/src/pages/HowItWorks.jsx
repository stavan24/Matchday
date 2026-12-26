import { Link } from 'react-router-dom'
import PublicLayout from '../components/landing/PublicLayout'
import Seo from '../components/seo/Seo'
import { buildCanonicalUrl, buildWebPageSchema } from '../utils/seoConfig'

const HOW_TITLE = 'How MatchDay Works | Find, Join & Organize Local Football Matches'
const HOW_DESCRIPTION =
  'Step-by-step guide to creating your MatchDay player profile, finding nearby 5v5, 7v7, or 11v11 football matches, hosting games, and chatting with teammates.'

const WALKTHROUGH_STEPS = [
  {
    step: '01',
    heading: 'Set Up Your Football Profile',
    body: 'Sign up with email or Google in seconds. Choose your preferred playing position, skill level, and home city so MatchDay highlights matches that fit your style.',
  },
  {
    step: '02',
    heading: 'Discover Nearby Matches with Real Filters',
    body: 'Filter upcoming 5v5, 7v7, and 11v11 games by city, kickoff window, open slots, skill tier, and positions needed—or enable optional location permission to sort nearby pitches by distance.',
  },
  {
    step: '03',
    heading: 'Join with One Tap & Track Your Roster',
    body: 'Reserve your slot safely with live capacity locking. Every joined player receives an automatic jersey number and appears in the match squad list.',
  },
  {
    step: '04',
    heading: 'Coordinate in Built-In Match Chats',
    body: 'Once registered, jump into the match group chat to align kickoff arrival, footwear rules, and pitch updates—or follow teammates and message players directly.',
  },
]

const FAQS = [
  {
    question: 'Do I need a full team to play on MatchDay?',
    answer:
      'No. Solo players can browse open matches, see how many slots remain, and join an existing pickup squad individually.',
  },
  {
    question: 'Which football formats are supported?',
    answer:
      'MatchDay supports 5v5 mini turf games, 7v7 medium turf sessions, and 11v11 full-pitch matches, with custom capacity options when hosting.',
  },
  {
    question: 'Can anyone organize a football match?',
    answer:
      'Yes. Any registered player can host a match by setting the venue, city, kickoff time, format, skill level, and optional guidelines.',
  },
]

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  url: buildCanonicalUrl('/how-it-works'),
  mainEntity: FAQS.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
}

const HowItWorks = () => {
  return (
    <PublicLayout>
      <Seo
        title={HOW_TITLE}
        description={HOW_DESCRIPTION}
        canonicalPath="/how-it-works"
        jsonLd={[
          buildWebPageSchema({
            name: HOW_TITLE,
            description: HOW_DESCRIPTION,
            path: '/how-it-works',
            breadcrumbs: [
              { name: 'Home', path: '/' },
              { name: 'How It Works', path: '/how-it-works' },
            ],
          }),
          FAQ_SCHEMA,
        ]}
      />

      <section className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl py-section">
        <nav aria-label="Breadcrumb" className="mb-gutter-lg font-label text-label-md text-on-surface-variant">
          <Link to="/" className="text-on-surface-variant hover:text-primary no-underline">
            Home
          </Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span className="text-on-surface">How It Works</span>
        </nav>

        <div className="max-w-3xl flex flex-col gap-gutter-lg mb-gutter-2xl">
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Player &amp; Host Guide
          </span>
          <h1 className="font-display text-display-xl-mobile md:text-display-lg text-on-surface text-balance m-0">
            How MatchDay gets you from signup to kickoff.
          </h1>
          <p className="font-body text-body-md md:text-body-lg text-on-surface-variant text-pretty m-0">
            Finding football matches near you or organizing a weekly local game shouldn’t depend
            on endless chat threads. Here is how players use MatchDay every week.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg mb-gutter-2xl">
          {WALKTHROUGH_STEPS.map((item) => (
            <article
              key={item.step}
              className="p-gutter-lg rounded-lg bg-surface-container border border-outline flex flex-col gap-gutter-sm"
            >
              <span className="font-mono text-mono-lg text-primary">{item.step}</span>
              <h2 className="font-headline text-headline-md text-on-surface m-0">{item.heading}</h2>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty m-0">
                {item.body}
              </p>
            </article>
          ))}
        </div>

        <section className="p-gutter-xl rounded-xl bg-surface-container-low border border-outline mb-gutter-2xl">
          <h2 className="font-headline text-headline-md text-on-surface mb-gutter-lg">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {FAQS.map((faq) => (
              <div key={faq.question} className="flex flex-col gap-gutter-sm">
                <h3 className="font-title text-title-md text-on-surface m-0">{faq.question}</h3>
                <p className="font-body text-body-sm text-on-surface-variant m-0">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col sm:flex-row gap-gutter-md">
          <Link
            to="/find-matches"
            className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover no-underline font-label text-label-lg font-semibold"
          >
            Explore Upcoming Matches
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center justify-center px-gutter-lg py-3.5 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover no-underline font-label text-label-lg"
          >
            Create Free Account
          </Link>
        </div>
      </section>
    </PublicLayout>
  )
}

export default HowItWorks
