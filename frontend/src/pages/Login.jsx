import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilWarning, cilArrowRight } from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import GoogleAuthButton from '../components/auth/GoogleAuthButton'
import Seo from '../components/seo/Seo'
import '../components/matches/appViews.css'

const ACCOUNT_LINKING_MESSAGE =
  'An account already exists with this email. Sign in using your email and password, then connect Google from Settings → Security.'

const Login = () => {
  const { login, googleLogin, isAuthenticated, authLoading, authError, clearAuthError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState(() =>
    location.state?.googleMessage || ''
  )
  const [errorCode, setErrorCode] = useState(() =>
    location.state?.googleErrorCode || ''
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const preservedState = location.state?.from ? { from: location.state.from } : undefined

  if (authLoading) {
    return (
      <div className="app-page-container auth-page-container">
        <div className="discovery-status-state" role="status" aria-live="polite">
          <div className="discovery-spinner" aria-hidden="true" />
          <h2 className="empty-state-title">Restoring Session</h2>
          <p className="empty-state-description">Checking your existing MatchDay session...</p>
        </div>
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setErrorCode('')
    clearAuthError()

    if (!email.trim() || !password) {
      setFormError('Please enter both your email and password.')
      return
    }

    setIsSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setErrorCode(err?.code || '')
      setFormError(err.message || 'Sign in failed. Please check your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGoogleCredential = async (credential) => {
    setFormError('')
    setErrorCode('')
    clearAuthError()
    setIsSubmitting(true)
    try {
      await googleLogin(credential, { intent: 'signin' })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setErrorCode(err?.code || '')
      if (err?.code === 'AccountLinkingRequired') {
        setFormError(ACCOUNT_LINKING_MESSAGE)
      } else {
        setFormError(err?.message || 'Google sign in failed. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const effectiveCode = errorCode
  const displayedError = formError || authError

  return (
    <div className="app-page-container auth-page-container">
      <Seo
        title="Sign In | MatchDay"
        description="Sign in to MatchDay to join local football matches and message teammates."
        canonicalPath={null}
        noindex
      />
      <div className="create-match-card auth-card">
        <div className="auth-card-header">
          <h1 className="page-main-title">Sign in to MatchDay</h1>
          <p className="page-main-subtitle">
            Access your player profile, hosted matches, and upcoming squad sessions.
          </p>
        </div>

        <GoogleAuthButton
          mode="signin"
          disabled={isSubmitting}
          onCredential={handleGoogleCredential}
          onError={(msg) => {
            setErrorCode('')
            setFormError(msg)
          }}
        />

        <div className="auth-or-divider" role="separator">
          <span>OR</span>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field-group">
            <label htmlFor="login-email" className="form-label">
              Email Address <span className="form-required">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (displayedError && effectiveCode !== 'AccountLinkingRequired') {
                  setFormError('')
                  setErrorCode('')
                  clearAuthError()
                }
              }}
              required
            />
          </div>

          <div className="form-field-group">
            <label htmlFor="login-password" className="form-label">
              Password <span className="form-required">*</span>
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (displayedError && effectiveCode !== 'AccountLinkingRequired') {
                  setFormError('')
                  setErrorCode('')
                  clearAuthError()
                }
              }}
              required
            />
          </div>

          {displayedError && (
            <div className="form-error-banner auth-error-box" role="alert">
              <CIcon icon={cilWarning} style={{ width: '15px', height: '15px', flexShrink: 0 }} />
              <span>{displayedError}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn-submit-match auth-submit-btn"
            disabled={isSubmitting}
          >
            <CIcon icon={cilLockLocked} style={{ width: '15px', height: '15px' }} />
            <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="auth-footer-row">
          <span>New to MatchDay?</span>
          <Link to="/register" state={preservedState} className="auth-switch-link">
            Create an account
            <CIcon icon={cilArrowRight} style={{ width: '13px', height: '13px' }} />
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Login
