import { createContext, useContext, useEffect } from 'react'
import {
  DEFAULT_OG_ALT,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  buildCanonicalUrl,
} from '../../utils/seoConfig'

export const SeoCollectorContext = createContext(null)

const upsertMetaTag = (attrName, attrValue, content) => {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!content) {
    if (el) el.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

const upsertCanonicalLink = (href) => {
  if (typeof document === 'undefined') return
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!href) {
    if (link) link.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

const syncJsonLdScripts = (jsonLd) => {
  if (typeof document === 'undefined') return
  document.head
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach((node) => node.remove())

  if (!jsonLd) return
  const entries = Array.isArray(jsonLd) ? jsonLd : [jsonLd]
  entries.filter(Boolean).forEach((entry) => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute('data-seo-managed', 'true')
    script.textContent = JSON.stringify(entry)
    document.head.appendChild(script)
  })
}

const Seo = ({
  title,
  description,
  canonicalPath,
  noindex = false,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  ogImageAlt = DEFAULT_OG_ALT,
  twitterCard = 'summary_large_image',
  jsonLd = null,
}) => {
  const collector = useContext(SeoCollectorContext)

  const resolvedTitle = title || `${SITE_NAME} | Find & Organize Local Football Matches`
  const resolvedDescription =
    description ||
    'Find local football matches, connect with players nearby, and organize friendly 5v5, 7v7, and 11v11 games with MatchDay.'
  const canonicalUrl = canonicalPath !== null ? buildCanonicalUrl(canonicalPath || '/') : ''
  const robotsValue = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

  if (collector && typeof collector.collect === 'function') {
    collector.collect({
      title: resolvedTitle,
      description: resolvedDescription,
      canonicalUrl,
      robots: robotsValue,
      noindex,
      ogType,
      ogImage,
      ogImageAlt,
      twitterCard,
      jsonLd,
    })
  }

  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    document.title = resolvedTitle
    upsertMetaTag('name', 'description', resolvedDescription)
    upsertMetaTag('name', 'robots', robotsValue)

    if (!noindex && canonicalUrl) {
      upsertCanonicalLink(canonicalUrl)
      upsertMetaTag('property', 'og:url', canonicalUrl)
    } else {
      upsertCanonicalLink('')
      upsertMetaTag('property', 'og:url', '')
    }

    upsertMetaTag('property', 'og:type', ogType)
    upsertMetaTag('property', 'og:site_name', SITE_NAME)
    upsertMetaTag('property', 'og:title', resolvedTitle)
    upsertMetaTag('property', 'og:description', resolvedDescription)
    upsertMetaTag('property', 'og:locale', 'en_IN')
    upsertMetaTag('property', 'og:image', ogImage)
    upsertMetaTag('property', 'og:image:width', '1200')
    upsertMetaTag('property', 'og:image:height', '630')
    upsertMetaTag('property', 'og:image:alt', ogImageAlt)

    upsertMetaTag('name', 'twitter:card', twitterCard)
    upsertMetaTag('name', 'twitter:title', resolvedTitle)
    upsertMetaTag('name', 'twitter:description', resolvedDescription)
    upsertMetaTag('name', 'twitter:image', ogImage)
    upsertMetaTag('name', 'twitter:image:alt', ogImageAlt)

    syncJsonLdScripts(serializedJsonLd ? JSON.parse(serializedJsonLd) : null)
  }, [
    resolvedTitle,
    resolvedDescription,
    robotsValue,
    noindex,
    canonicalUrl,
    ogType,
    ogImage,
    ogImageAlt,
    twitterCard,
    serializedJsonLd,
  ])

  return null
}

export default Seo
