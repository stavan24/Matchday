export const SITE_URL = 'https://matchday-six-self.vercel.app'
export const SITE_NAME = 'MatchDay'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`
export const DEFAULT_OG_ALT = 'MatchDay — Find & Organize Local Football Matches'

export const buildCanonicalUrl = (pathname = '/') => {
  if (!pathname || pathname === '/') return `${SITE_URL}/`
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`
  return `${SITE_URL}${cleanPath.replace(/\/+$/, '')}`
}

export const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/icon-512.png`,
  description:
    'MatchDay is a football community platform helping players find local football matches, connect with nearby footballers, and organize friendly 5v5, 7v7, and 11v11 games.',
}

export const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  description:
    'Find football matches near me, connect with local players, and organize 5v5, 7v7, and 11v11 games with MatchDay.',
  inLanguage: 'en-IN',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/find-matches?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
}

export const buildBreadcrumbSchema = (items = []) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: item.name,
    item: buildCanonicalUrl(item.path),
  })),
})

export const buildWebPageSchema = ({
  name,
  description,
  path = '/',
  type = 'WebPage',
  breadcrumbs = null,
}) => {
  const url = buildCanonicalUrl(path)
  const schema = {
    '@context': 'https://schema.org',
    '@type': type,
    name,
    description,
    url,
    inLanguage: 'en-IN',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${SITE_URL}/`,
    },
  }
  if (Array.isArray(breadcrumbs) && breadcrumbs.length > 0) {
    schema.breadcrumb = buildBreadcrumbSchema(breadcrumbs)
  }
  return schema
}

export const PUBLIC_CITIES = {
  thane: {
    slug: 'thane',
    name: 'Thane',
    queryLocation: 'Thane',
    hasLiveDirectorySupport: true,
    title: 'Football Matches in Thane | Play 5v5 & 7v7 Turf Games — MatchDay',
    description:
      'Find local football matches in Thane, connect with amateur footballers nearby, and join or organize friendly 5v5, 7v7, and 11v11 turf games on MatchDay.',
    h1: 'Football Matches in Thane',
    heroKicker: 'Local Football Community · Thane',
    heroSubtitle:
      'Discover friendly football matches across Thane, join open turf squads, or host your own 5v5 and 7v7 evening kickoff with players nearby.',
    overviewHeading: 'Play football in Thane without waiting on group chats',
    overviewParagraphs: [
      'Thane has an active evening and weekend turf football scene across 5v5, 7v7, and 11v11 formats. MatchDay makes it easy to browse upcoming open sessions, check remaining squad spots, and join a game that matches your skill level.',
      'Whether you prefer fast-paced 5v5 turf games after work or organized weekend 7v7 sessions, hosts can publish clear kickoff details, player caps, and match coordination chats in minutes.',
    ],
    formats: ['5v5 Turf', '7v7 Medium Turf', '11v11 Full Pitch'],
    highlights: [
      {
        title: 'Open Upcoming Sessions',
        detail: 'Browse real upcoming games in Thane sorted by kickoff time and open player slots.',
      },
      {
        title: 'Skill & Position Clarity',
        detail: 'Filter by Beginner, Intermediate, or Advanced levels and see positions needed before joining.',
      },
      {
        title: 'Host Your Thane Squad',
        detail: 'Create a match, manage player limits automatically, and coordinate pre-kickoff in team chat.',
      },
    ],
  },
  mumbai: {
    slug: 'mumbai',
    name: 'Mumbai',
    queryLocation: 'Mumbai',
    hasLiveDirectorySupport: true,
    title: 'Football Matches in Mumbai | Join & Host Local Games — MatchDay',
    description:
      'Find football matches in Mumbai, meet local players nearby, and join or organize friendly 5v5, 7v7, and 11v11 football sessions on MatchDay.',
    h1: 'Football Matches in Mumbai',
    heroKicker: 'Local Football Community · Mumbai',
    heroSubtitle:
      'Connect with Mumbai footballers, explore open upcoming matches across formats, and step onto the pitch for regular friendly competition.',
    overviewHeading: 'Organize and join local football games across Mumbai',
    overviewParagraphs: [
      'From weekday night turfs to early weekend kickoffs, organizing reliable numbers in a busy city like Mumbai starts with transparent player rosters and clear schedules.',
      'MatchDay brings amateur football players together in one place—browse available slots in real time, join with a single tap, or host your own pickup game when your group needs extra players.',
    ],
    formats: ['5v5 Turf', '7v7 Medium Turf', '11v11 Full Pitch'],
    highlights: [
      {
        title: 'Real-Time Slot Tracking',
        detail: 'See remaining player capacity before committing so matches kick off with full squads.',
      },
      {
        title: 'Format & Time Filters',
        detail: 'Narrow down morning, evening, or night games across 5v5, 7v7, and 11v11 pitches.',
      },
      {
        title: 'Integrated Match Chats',
        detail: 'Every registered squad shares a match chat to align arrivals, bibs, and pitch rules.',
      },
    ],
  },
  'navi-mumbai': {
    slug: 'navi-mumbai',
    name: 'Navi Mumbai',
    queryLocation: 'Navi Mumbai',
    hasLiveDirectorySupport: true,
    title: 'Football Matches in Navi Mumbai | Pickup Games & Turfs — MatchDay',
    description:
      'Discover friendly football matches in Navi Mumbai, connect with nearby footballers, and organize 5v5, 7v7, or 11v11 games on MatchDay.',
    h1: 'Football Matches in Navi Mumbai',
    heroKicker: 'Local Football Community · Navi Mumbai',
    heroSubtitle:
      'Browse upcoming amateur football games in Navi Mumbai, find reliable teammates, and fill open squad spots effortlessly.',
    overviewHeading: 'Connecting Navi Mumbai footballers on local pitches',
    overviewParagraphs: [
      'Players across Navi Mumbai regularly look for balanced casual games where organizers and teammates show up on time. MatchDay gives every session a dedicated roster, kickoff schedule, and squad chat.',
      'Explore live upcoming games listed by local hosts or publish your own match to invite nearby players who match your preferred format and skill tier.',
    ],
    formats: ['5v5 Turf', '7v7 Medium Turf', '11v11 Full Pitch'],
    highlights: [
      {
        title: 'Quick Match Discovery',
        detail: 'Filter Navi Mumbai games by date, time range, format, and available player slots.',
      },
      {
        title: 'Host & Manage Rosters',
        detail: 'Set total player capacity once and let MatchDay keep open slot counts accurate.',
      },
      {
        title: 'Build Local Connections',
        detail: 'Follow fellow footballers in the community and stay in sync ahead of weekend sessions.',
      },
    ],
  },
  pune: {
    slug: 'pune',
    name: 'Pune',
    queryLocation: 'Pune',
    hasLiveDirectorySupport: false,
    title: 'Football Community in Pune | Organize Local Matches — MatchDay',
    description:
      'Bring local amateur football matches to Pune with MatchDay. Create friendly 5v5, 7v7, and 11v11 sessions and invite nearby footballers to your squad.',
    h1: 'Football Matches & Hosting in Pune',
    heroKicker: 'Growing Football Hub · Pune',
    heroSubtitle:
      'MatchDay is opening up for Pune organizers and squads. Start hosting friendly 5v5, 7v7, and 11v11 sessions or browse active games in nearby cities.',
    overviewHeading: 'Start organizing friendly football games in Pune',
    overviewParagraphs: [
      'Pune has a thriving college, weekend, and evening turf culture. MatchDay gives Pune captains and local organizers a structured home to publish pickup matches, track player RSVPs, and message their squad before kickoff.',
      'Right now, our primary active match schedules are concentrated in Thane, Mumbai, and Navi Mumbai—sign in to host Pune’s opening community games or explore live games nearby.',
    ],
    formats: ['5v5 Turf', '7v7 Medium Turf', '11v11 Full Pitch'],
    highlights: [
      {
        title: 'Launch Local Sessions',
        detail: 'Create a structured Pune match listing with format, pitch guidelines, and capacity limits.',
      },
      {
        title: 'Clear Player Coordination',
        detail: 'Automatic roster tracking and dedicated match group chats keep kickoffs hassle-free.',
      },
      {
        title: 'Zero Fake Schedules',
        detail: 'MatchDay displays only genuine host-created games—host a game to kick off Pune listings.',
      },
    ],
  },
}

export const PUBLIC_CITY_LIST = Object.values(PUBLIC_CITIES)
