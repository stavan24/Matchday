import { useState, useEffect, useCallback } from 'react'
import { ThemeContext } from './themeContextInstance'
import { useAuth } from './useAuth'

const VALID_THEMES = ['light', 'dark', 'system']

const getSystemPrefersDark = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export const ThemeProvider = ({ children }) => {
  const { user, isAuthenticated, updatePreferences } = useAuth()

  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('matchday-theme')
      return VALID_THEMES.includes(saved) ? saved : 'light'
    } catch {
      return 'light'
    }
  })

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

  const userThemePref = user?.preferences?.appearance?.theme

  useEffect(() => {
    if (!isAuthenticated || !VALID_THEMES.includes(userThemePref)) return undefined
    const timer = setTimeout(() => {
      setThemeState(userThemePref)
    }, 0)
    return () => clearTimeout(timer)
  }, [isAuthenticated, userThemePref])

  const resolvedTheme =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme)
    document.documentElement.style.colorScheme = resolvedTheme
    try {
      localStorage.setItem('matchday-theme', theme)
    } catch {
      // localStorage unavailable
    }
  }, [theme, resolvedTheme])

  const setTheme = useCallback(
    (nextTheme, { persist = false } = {}) => {
      const validNext = VALID_THEMES.includes(nextTheme) ? nextTheme : 'light'
      setThemeState(validNext)
      if (persist && isAuthenticated) {
        updatePreferences({ appearance: { theme: validNext } }).catch(() => {})
      }
    },
    [isAuthenticated, updatePreferences]
  )

  const toggleTheme = useCallback(() => {
    const next = resolvedTheme === 'light' ? 'dark' : 'light'
    setTheme(next, { persist: true })
  }, [resolvedTheme, setTheme])

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
