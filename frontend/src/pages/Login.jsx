import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilWarning, cilArrowRight } from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import '../components/matches/appViews.css'

const Login = () => {
  const { login, isAuthenticated, authLoading, authError, clearAuthError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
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
      setFormError(err.message || 'Sign in failed. Please check your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const displayedError = formError || authError

  return (
    <div className="app-page-container auth-page-container">
      <div className="create-match-card auth-card">
        <div className="auth-card-header">
          <h1 className="page-main-title">Sign in to MatchDay</h1>
          <p className="page-main-subtitle">
            Access your player profile, hosted matches, and upcoming squad sessions.
          </p>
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
                if (displayedError) {
                  setFormError('')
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
                if (displayedError) {
                  setFormError('')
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
          <Link to="/register" state={location.state} className="auth-switch-link">
            Create an account
            <CIcon icon={cilArrowRight} style={{ width: '13px', height: '13px' }} />
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Login
