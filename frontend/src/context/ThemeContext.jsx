import { useState, useEffect, useCallback } from 'react'
import { ThemeContext } from './themeContextInstance'
import { useAuth } from './useAuth'

const VALID_THEMES = ['light', 'dark', 'system']
const VALID_ACCENTS = ['forest', 'emerald', 'slate', 'pitch']

const getSystemPrefersDark = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const getStoredValue = (key, fallback) => {
  try {
    return localStorage.getItem(key) || fallback
  } catch {
    return fallback
  }
}

export const ThemeProvider = ({ children }) => {
  const { user, isAuthenticated, updatePreferences } = useAuth()

  const [theme, setThemeState] = useState(() => {
    const isExplicit = getStoredValue('matchday-theme-v2-explicit', 'false') === 'true'
    if (!isExplicit) return 'dark'
    const saved = getStoredValue('matchday-theme', 'dark')
    return VALID_THEMES.includes(saved) ? saved : 'dark'
  })

  const [accentColor, setAccentColorState] = useState(() => {
    const saved = getStoredValue('matchday-accent', 'forest')
    return VALID_ACCENTS.includes(saved) ? saved : 'forest'
  })

  const [reducedMotion, setReducedMotionState] = useState(
    () => getStoredValue('matchday-reduced-motion', 'false') === 'true'
  )

  const [strongFocusRings, setStrongFocusRingsState] = useState(
    () => getStoredValue('matchday-strong-focus', 'false') === 'true'
  )

  const [systemPrefersDark, setSystemPrefersDark] = useState(getSystemPrefersDark)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e) => {
      setSystemPrefersDark(Boolean(e.matches))
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const userAppearance = user?.preferences?.appearance
  const userAccessibility = user?.preferences?.accessibility

  useEffect(() => {
    if (!isAuthenticated || !userAppearance) return undefined
    const timer = setTimeout(() => {
      const explicitThemeChoice = getStoredValue('matchday-theme-v2-explicit', 'false') === 'true'
      if (VALID_THEMES.includes(userAppearance.theme) && (explicitThemeChoice || userAppearance.theme === 'dark')) {
        setThemeState(userAppearance.theme)
      }
      if (VALID_ACCENTS.includes(userAppearance.accentColor)) {
        setAccentColorState(userAppearance.accentColor)
      }
      if (userAppearance.reducedMotion !== undefined) {
        setReducedMotionState(Boolean(userAppearance.reducedMotion))
      } else if (userAccessibility?.reducedMotion !== undefined) {
        setReducedMotionState(Boolean(userAccessibility.reducedMotion))
      }
      if (userAccessibility?.strongFocusRings !== undefined) {
        setStrongFocusRingsState(Boolean(userAccessibility.strongFocusRings))
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [isAuthenticated, userAppearance, userAccessibility])

  const resolvedTheme =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', resolvedTheme)
    root.setAttribute('data-accent', accentColor)
    root.setAttribute('data-reduced-motion', String(reducedMotion))
    root.setAttribute('data-strong-focus', String(strongFocusRings))
    root.style.colorScheme = resolvedTheme

    try {
      localStorage.setItem('matchday-theme', theme)
      localStorage.setItem('matchday-accent', accentColor)
      localStorage.setItem('matchday-reduced-motion', String(reducedMotion))
      localStorage.setItem('matchday-strong-focus', String(strongFocusRings))
    } catch {
      // localStorage unavailable
    }
  }, [theme, resolvedTheme, accentColor, reducedMotion, strongFocusRings])

  const setTheme = useCallback(
    (nextTheme, { persist = false } = {}) => {
      const validNext = VALID_THEMES.includes(nextTheme) ? nextTheme : 'dark'
      try {
        localStorage.setItem('matchday-theme-v2-explicit', 'true')
      } catch {
        // ignore
      }
      setThemeState(validNext)
      if (persist && isAuthenticated) {
        updatePreferences({ appearance: { theme: validNext } }).catch(() => {})
      }
    },
    [isAuthenticated, updatePreferences]
  )

  const setAccentColor = useCallback(
    (nextAccent, { persist = false } = {}) => {
      const validNext = VALID_ACCENTS.includes(nextAccent) ? nextAccent : 'forest'
      setAccentColorState(validNext)
      if (persist && isAuthenticated) {
        updatePreferences({ appearance: { accentColor: validNext } }).catch(() => {})
      }
    },
    [isAuthenticated, updatePreferences]
  )

  const setReducedMotion = useCallback(
    (enabled, { persist = false } = {}) => {
      const val = Boolean(enabled)
      setReducedMotionState(val)
      if (persist && isAuthenticated) {
        updatePreferences({
          appearance: { reducedMotion: val },
          accessibility: { reducedMotion: val },
        }).catch(() => {})
      }
    },
    [isAuthenticated, updatePreferences]
  )

  const setStrongFocusRings = useCallback(
    (enabled, { persist = false } = {}) => {
      const val = Boolean(enabled)
      setStrongFocusRingsState(val)
      if (persist && isAuthenticated) {
        updatePreferences({
          accessibility: { strongFocusRings: val },
        }).catch(() => {})
      }
    },
    [isAuthenticated, updatePreferences]
  )

  const toggleTheme = useCallback(() => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark'
    setTheme(next, { persist: true })
  }, [resolvedTheme, setTheme])

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        accentColor,
        reducedMotion,
        strongFocusRings,
        setTheme,
        setAccentColor,
        setReducedMotion,
        setStrongFocusRings,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}
