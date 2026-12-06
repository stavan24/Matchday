import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilUserPlus, cilWarning, cilArrowRight } from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import '../components/matches/appViews.css'

const CITIES = ['Thane', 'Mumbai', 'Navi Mumbai']
const POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const SKILLS = ['Beginner', 'Intermediate', 'Advanced']

const Register = () => {
  const { register, isAuthenticated, authLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/'

  const [formData, setFormData] = useState({
    name: '',
    tag: '',
    email: '',
    password: '',
    city: 'Thane',
    preferredPosition: 'Midfielder',
    skillLevel: 'Intermediate',
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const validate = () => {
    const errs = {}
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters.'
    }
    if (!formData.tag.trim() || !/^@?[a-zA-Z0-9._-]{2,30}$/.test(formData.tag.trim())) {
      errs.tag = 'Tag must be 2–30 characters (letters, numbers, _, ., -).'
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = 'Please enter a valid email address.'
    }
    if (!formData.password || formData.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    if (!validate()) return

    setIsSubmitting(true)
    try {
      await register({
        name: formData.name.trim(),
        tag: formData.tag.trim(),
        email: formData.email.trim(),
        password: formData.password,
        city: formData.city,
        preferredPosition: formData.preferredPosition,
        skillLevel: formData.skillLevel,
      })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setSubmitError(err.message || 'Registration failed. Please check your details.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
    if (submitError) setSubmitError('')
  }

  return (
    <div className="app-page-container auth-page-container">
      <div className="create-match-card auth-card">
        <div className="auth-card-header">
          <h1 className="page-main-title">Create your account</h1>
          <p className="page-main-subtitle">
            Join local football squads across Thane, Mumbai &amp; Navi Mumbai.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid-2">
            <div className="form-field-group">
              <label htmlFor="reg-name" className="form-label">
                Full Name <span className="form-required">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                className={`form-input ${errors.name ? 'form-input-error' : ''}`}
                placeholder="e.g. Kabir Sharma"
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
              />
              {errors.name && <span className="form-error-text">{errors.name}</span>}
            </div>

            <div className="form-field-group">
              <label htmlFor="reg-tag" className="form-label">
                Player Tag <span className="form-required">*</span>
              </label>
              <input
                id="reg-tag"
                type="text"
                className={`form-input ${errors.tag ? 'form-input-error' : ''}`}
                placeholder="e.g. @kabir_10"
                value={formData.tag}
                onChange={(e) => updateField('tag', e.target.value)}
              />
              {errors.tag && <span className="form-error-text">{errors.tag}</span>}
            </div>
          </div>

          <div className="form-field-group">
            <label htmlFor="reg-email" className="form-label">
              Email Address <span className="form-required">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              className={`form-input ${errors.email ? 'form-input-error' : ''}`}
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => updateField('email', e.target.value)}
            />
            {errors.email && <span className="form-error-text">{errors.email}</span>}
          </div>

          <div className="form-field-group">
            <label htmlFor="reg-password" className="form-label">
              Password <span className="form-required">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              className={`form-input ${errors.password ? 'form-input-error' : ''}`}
              placeholder="Minimum 6 characters"
              value={formData.password}
              onChange={(e) => updateField('password', e.target.value)}
            />
            {errors.password && <span className="form-error-text">{errors.password}</span>}
          </div>

          <div className="form-grid-2">
            <div className="form-field-group">
              <label htmlFor="reg-city" className="form-label">City</label>
              <select
                id="reg-city"
                className="form-select"
                value={formData.city}
                onChange={(e) => updateField('city', e.target.value)}
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field-group">
              <label htmlFor="reg-pos" className="form-label">Position</label>
              <select
                id="reg-pos"
                className="form-select"
                value={formData.preferredPosition}
                onChange={(e) => updateField('preferredPosition', e.target.value)}
              >
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field-group">
            <label htmlFor="reg-skill" className="form-label">Skill Level</label>
            <select
              id="reg-skill"
              className="form-select"
              value={formData.skillLevel}
              onChange={(e) => updateField('skillLevel', e.target.value)}
            >
              {SKILLS.map((sk) => (
                <option key={sk} value={sk}>
                  {sk}
                </option>
              ))}
            </select>
          </div>

          {submitError && (
            <div className="form-error-banner auth-error-box" role="alert">
              <CIcon icon={cilWarning} style={{ width: '15px', height: '15px', flexShrink: 0 }} />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn-submit-match auth-submit-btn"
            disabled={isSubmitting}
          >
            <CIcon icon={cilUserPlus} style={{ width: '15px', height: '15px' }} />
            <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
          </button>
        </form>

        <div className="auth-footer-row">
          <span>Already have an account?</span>
          <Link to="/login" state={location.state} className="auth-switch-link">
            Sign in
            <CIcon icon={cilArrowRight} style={{ width: '13px', height: '13px' }} />
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Register
