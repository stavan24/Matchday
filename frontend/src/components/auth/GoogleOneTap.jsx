import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import {
  resolveGoogleClientId,
  scheduleGoogleOneTap,
  setOneTapCooldown,
  cancelScheduledOneTap,
} from '../../utils/googleIdentity'

/**
 * Non-intrusive Google One Tap orchestrator for unauthenticated visitors.
 * Respects browser FedCM/privacy controls, dismissal cooldowns, and session restoration state.
 */
const GoogleOneTap = () => {
  const { isAuthenticated, authLoading, googleLogin } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (authLoading || isAuthenticated) {
      cancelScheduledOneTap()
      return undefined
    }

    // Never prompt One Tap during account deletion/linking or if explicit account-linking guidance is active
    if (
      location.pathname === '/settings' ||
      location.state?.googleErrorCode === 'AccountLinkingRequired'
    ) {
      return undefined
    }

    let cleanupPrompt = null
    let cancelled = false

    const initPrompt = async () => {
      const clientId = await resolveGoogleClientId()
      if (cancelled || !clientId) return

      const intent = location.pathname === '/register' ? 'signup' : 'auto'

      cleanupPrompt = scheduleGoogleOneTap({
        clientId,
        delayMs: 700,
        onCredential: async (credential) => {
          try {
            await googleLogin(credential, { intent })
            if (location.pathname === '/login' || location.pathname === '/register') {
              const target = location.state?.from?.pathname || '/'
              navigate(target, { replace: true })
            }
          } catch (err) {
            setOneTapCooldown()
            if (err?.code === 'AccountLinkingRequired') {
              navigate('/login', {
                replace: location.pathname === '/login',
                state: {
                  ...(location.state?.from ? { from: location.state.from } : {}),
                  googleErrorCode: 'AccountLinkingRequired',
                  googleMessage:
                    err.message ||
                    'An account already exists with this email. Sign in using your email and password, then connect Google from Settings → Security.',
                },
              })
            } else if (err?.code === 'AccountExists') {
              navigate('/register', {
                replace: location.pathname === '/register',
                state: {
                  ...(location.state?.from ? { from: location.state.from } : {}),
                  googleErrorCode: 'AccountExists',
                  googleMessage:
                    err.message ||
                    'An account with this email already exists. Please sign in instead.',
                },
              })
            } else {
              navigate('/login', {
                replace: location.pathname === '/login',
                state: {
                  ...(location.state?.from ? { from: location.state.from } : {}),
                  googleErrorCode: err?.code || 'GoogleAuthError',
                  googleMessage:
                    err?.message || 'Google authentication failed. Please try signing in again.',
                },
              })
            }
          }
        },
      })
    }

    initPrompt()

    return () => {
      cancelled = true
      cleanupPrompt?.()
    }
  }, [
    authLoading,
    isAuthenticated,
    location.pathname,
    location.state,
    googleLogin,
    navigate,
  ])

  return null
}

export default GoogleOneTap
