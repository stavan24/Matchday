import { getAuthProviders } from '../services/authService'

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const ONE_TAP_COOLDOWN_KEY = 'matchday_onetap_cooldown_until'
const ONE_TAP_COOLDOWN_MS = 30 * 60 * 1000 // 30 minutes after dismissal/skip

let gisLoadPromise = null
let cachedClientId = null
let initializedClientId = null
let buttonCredentialHandler = null
let oneTapCredentialHandler = null
let pendingPromptTimer = null

export const loadGoogleIdentityScript = () => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in browser contexts.'))
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google)
  }
  if (gisLoadPromise) return gisLoadPromise

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google))
      existing.addEventListener('error', () => {
        gisLoadPromise = null
        reject(new Error('Unable to load Google Identity Services.'))
      })
      return
    }

    const script = document.createElement('script')
    script.src = GIS_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google)
      } else {
        gisLoadPromise = null
        reject(new Error('Google Sign-In SDK initialized unexpectedly.'))
      }
    }
    script.onerror = () => {
      gisLoadPromise = null
      reject(new Error('Unable to connect to Google Sign-In. Check network or browser blockers.'))
    }
    document.head.appendChild(script)
  })

  return gisLoadPromise
}

export const resolveGoogleClientId = async () => {
  const envClientId = (import.meta.env?.VITE_GOOGLE_CLIENT_ID || '').trim()
  if (envClientId) {
    cachedClientId = envClientId
    return envClientId
  }
  if (cachedClientId) return cachedClientId

  try {
    const res = await getAuthProviders()
    const resolved = res?.google?.enabled && res?.google?.clientId ? res.google.clientId : ''
    if (resolved) {
      cachedClientId = resolved
    }
    return resolved
  } catch {
    return ''
  }
}

export const setGoogleButtonHandler = (handler) => {
  buttonCredentialHandler = typeof handler === 'function' ? handler : null
}

export const clearGoogleButtonHandler = (handler) => {
  if (!handler || buttonCredentialHandler === handler) {
    buttonCredentialHandler = null
  }
}

export const setGoogleOneTapHandler = (handler) => {
  oneTapCredentialHandler = typeof handler === 'function' ? handler : null
}

export const clearGoogleOneTapHandler = (handler) => {
  if (!handler || oneTapCredentialHandler === handler) {
    oneTapCredentialHandler = null
  }
}

export const ensureGoogleIdentityInitialized = async (
  clientId,
  { autoSelect = true } = {}
) => {
  const googleObj = await loadGoogleIdentityScript()
  if (!clientId || !googleObj?.accounts?.id) return null

  if (initializedClientId !== clientId) {
    googleObj.accounts.id.initialize({
      client_id: clientId,
      callback: async (response) => {
        if (!response?.credential) return
        const targetHandler = buttonCredentialHandler || oneTapCredentialHandler
        if (typeof targetHandler !== 'function') return
        await targetHandler(response.credential)
      },
      auto_select: autoSelect,
      cancel_on_tap_outside: true,
      ux_mode: 'popup',
      use_fedcm_for_prompt: true,
      itp_support: true,
    })
    initializedClientId = clientId
  }

  return googleObj
}

export const isOneTapInCooldown = () => {
  try {
    if (typeof sessionStorage === 'undefined') return false
    const until = Number(sessionStorage.getItem(ONE_TAP_COOLDOWN_KEY) || 0)
    return until > Date.now()
  } catch {
    return false
  }
}

export const setOneTapCooldown = (durationMs = ONE_TAP_COOLDOWN_MS) => {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.setItem(ONE_TAP_COOLDOWN_KEY, String(Date.now() + durationMs))
  } catch {
    // sessionStorage unavailable
  }
}

export const clearOneTapCooldown = () => {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.removeItem(ONE_TAP_COOLDOWN_KEY)
  } catch {
    // sessionStorage unavailable
  }
}

export const disableGoogleAutoSelect = () => {
  try {
    window.google?.accounts?.id?.disableAutoSelect?.()
    window.google?.accounts?.id?.cancel?.()
  } catch {
    // GIS not initialized yet
  }
}

export const cancelScheduledOneTap = () => {
  if (pendingPromptTimer) {
    clearTimeout(pendingPromptTimer)
    pendingPromptTimer = null
  }
  try {
    window.google?.accounts?.id?.cancel?.()
  } catch {
    // ignore
  }
}

export const scheduleGoogleOneTap = ({
  clientId,
  onCredential,
  delayMs = 500,
}) => {
  if (!clientId || isOneTapInCooldown()) return () => {}

  let cancelled = false
  cancelScheduledOneTap()

  pendingPromptTimer = setTimeout(async () => {
    if (cancelled || isOneTapInCooldown()) return
    try {
      const googleObj = await ensureGoogleIdentityInitialized(clientId, { autoSelect: true })
      if (cancelled || !googleObj?.accounts?.id) return

      setGoogleOneTapHandler(onCredential)

      googleObj.accounts.id.prompt((notification) => {
        if (cancelled) return
        if (
          notification?.isDismissedMoment?.() ||
          notification?.isSkippedMoment?.() ||
          notification?.isNotDisplayed?.()
        ) {
          setOneTapCooldown()
        }
      })
    } catch {
      // Gracefully degrade when One Tap / GIS is unavailable or blocked
    }
  }, delayMs)

  return () => {
    cancelled = true
    cancelScheduledOneTap()
    clearGoogleOneTapHandler(onCredential)
  }
}
