import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../context/useTheme'
import {
  resolveGoogleClientId,
  ensureGoogleIdentityInitialized,
  setGoogleButtonHandler,
  clearGoogleButtonHandler,
} from '../../utils/googleIdentity'

const GoogleAuthButton = ({
  mode = 'signin', // 'signin' | 'signup' | 'link'
  onCredential,
  onError,
  disabled = false,
}) => {
  const { resolvedTheme } = useTheme()
  const buttonContainerRef = useRef(null)
  const onCredentialRef = useRef(onCredential)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onCredentialRef.current = onCredential
    onErrorRef.current = onError
  }, [onCredential, onError])

  const envClientId = (import.meta.env?.VITE_GOOGLE_CLIENT_ID || '').trim()
  const [clientId, setClientId] = useState(envClientId)
  const [sdkState, setSdkState] = useState('loading') // 'loading' | 'ready' | 'unconfigured' | 'error'
  const [sdkMessage, setSdkMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (envClientId) return undefined

    let cancelled = false
    resolveGoogleClientId()
      .then((resolvedId) => {
        if (cancelled) return
        if (resolvedId) {
          setClientId(resolvedId)
        } else {
          setSdkState('unconfigured')
          setSdkMessage('Google Sign-In is not configured for this environment yet.')
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSdkState('unconfigured')
          setSdkMessage('Google Sign-In provider status could not be loaded.')
        }
      })

    return () => {
      cancelled = true
    }
  }, [envClientId])

  useEffect(() => {
    if (!clientId) return undefined
    let cancelled = false

    const handleCredential = async (credential) => {
      if (!credential) {
        onErrorRef.current?.('Google did not return a valid credential.')
        return
      }
      setSubmitting(true)
      try {
        await onCredentialRef.current?.(credential)
      } finally {
        if (!cancelled) setSubmitting(false)
      }
    }

    const mountGisButton = async () => {
      try {
        const googleObj = await ensureGoogleIdentityInitialized(clientId, {
          autoSelect: mode !== 'link',
        })
        if (cancelled || !buttonContainerRef.current || !googleObj?.accounts?.id) return

        setGoogleButtonHandler(handleCredential)

        const containerWidth = Math.max(
          240,
          Math.min(400, Math.floor(buttonContainerRef.current.offsetWidth || 360))
        )

        buttonContainerRef.current.innerHTML = ''
        googleObj.accounts.id.renderButton(buttonContainerRef.current, {
          type: 'standard',
          theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: containerWidth,
          text:
            mode === 'signup'
              ? 'signup_with'
              : mode === 'link'
                ? 'continue_with'
                : 'signin_with',
        })

        setSdkState('ready')
        setSdkMessage('')
      } catch (err) {
        if (!cancelled) {
          setSdkState('error')
          setSdkMessage(err?.message || 'Google Sign-In is currently unavailable.')
        }
      }
    }

    mountGisButton()
    return () => {
      cancelled = true
      clearGoogleButtonHandler(handleCredential)
    }
  }, [clientId, resolvedTheme, mode])

  const label =
    mode === 'signup'
      ? 'Continue with Google'
      : mode === 'link'
        ? 'Link Google Account'
        : 'Sign in with Google'

  return (
    <div className={`google-auth-wrap ${disabled || submitting ? 'is-disabled' : ''}`}>
      {sdkState === 'ready' || sdkState === 'loading' ? (
        <>
          <div
            ref={buttonContainerRef}
            className="google-gis-slot"
            aria-label={label}
          />
          {sdkState === 'loading' && (
            <button type="button" className="btn-google-fallback" disabled>
              <span className="google-g-mark" aria-hidden="true">
                G
              </span>
              <span>Loading {label}...</span>
            </button>
          )}
          {submitting && (
            <p className="google-auth-status" role="status">
              Verifying Google credentials...
            </p>
          )}
        </>
      ) : (
        <div className="google-auth-fallback-box">
          <button
            type="button"
            className="btn-google-fallback"
            disabled
            aria-label={label}
          >
            <span className="google-g-mark" aria-hidden="true">
              G
            </span>
            <span>{label}</span>
          </button>
          {sdkMessage && <p className="google-auth-hint">{sdkMessage}</p>}
        </div>
      )}
    </div>
  )
}

export default GoogleAuthButton
