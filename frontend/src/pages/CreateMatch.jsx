import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilFootball,
  cilLocationPin,
  cilCalendar,
  cilInfo,
  cilCheck,
  cilArrowLeft,
  cilWarning,
} from '@coreui/icons'
import { useMatches } from '../context/useMatches'
import { buildKickoffAtFromForm } from '../utils/matchMapper'
import MatchCard from '../components/matches/MatchCard'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const LOCATIONS = ['Thane', 'Mumbai', 'Navi Mumbai']
const FORMATS = [
  { value: '5v5', label: '5v5 (Mini Turf)', defaultCapacity: 10 },
  { value: '7v7', label: '7v7 (Medium Turf)', defaultCapacity: 14 },
  { value: '11v11', label: '11v11 (Full Ground)', defaultCapacity: 22 },
]
const SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const DATES = ['Today', 'Tomorrow', 'This Weekend']
const DURATIONS = ['60 mins', '90 mins', '120 mins']
const ALL_AMENITIES = [
  'Floodlights',
  'Bibs Provided',
  'Drinking Water',
  'Changing Rooms',
  'Parking',
  'First Aid',
  'Showers',
  'Match Ball',
]

const CreateMatch = () => {
  const navigate = useNavigate()
  const { createMatch, user } = useMatches()

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    venue: '',
    address: '',
    location: 'Thane',
    date: 'Today',
    time: '8:00 PM - 9:30 PM',
    duration: '90 mins',
    format: '5v5',
    skill: 'Intermediate',
    totalCapacity: 10,
    fee: '250',
    description: '',
    rules: 'Astro turf shoes only. Arrive 15 minutes prior to kickoff.',
    instructions: '',
    amenities: ['Bibs Provided', 'Match Ball', 'Drinking Water'],
    openPositions: [],
    lat: '',
    lng: '',
  })

  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successToast, setSuccessToast] = useState(false)
  const [mobileStep, setMobileStep] = useState(1) // 1 | 2 | 3 (Mobile guided wizard)
  const redirectTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  // Handle Format change with capacity auto-adjustment
  const handleFormatChange = (newFormat) => {
    const formatConfig = FORMATS.find((f) => f.value === newFormat)
    setFormData((prev) => ({
      ...prev,
      format: newFormat,
      totalCapacity: formatConfig ? formatConfig.defaultCapacity : prev.totalCapacity,
    }))
  }

  // Handle Open Positions toggle (optional squad preference)
  const toggleOpenPosition = (pos) => {
    setFormData((prev) => {
      const exists = prev.openPositions.includes(pos)
      return {
        ...prev,
        openPositions: exists
          ? prev.openPositions.filter((p) => p !== pos)
          : [...prev.openPositions, pos],
      }
    })
  }

  // Handle Amenities toggle
  const toggleAmenity = (amenity) => {
    setFormData((prev) => {
      const exists = prev.amenities.includes(amenity)
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity],
      }
    })
  }

  const validateStep = (stepNumber) => {
    const errs = {}
    if (stepNumber === 1) {
      if (!formData.title.trim()) errs.title = 'Match title is required'
      else if (formData.title.trim().length < 5) errs.title = 'Title must be at least 5 characters'

      const capacityNum = Number(formData.totalCapacity)
      if (!Number.isInteger(capacityNum) || capacityNum < 4) {
        errs.totalCapacity = 'Capacity must be a whole number of at least 4 players'
      } else if (capacityNum > 30) {
        errs.totalCapacity = 'Maximum capacity is 30 players'
      }

      if (!formData.fee.trim()) {
        errs.fee = 'Match fee is required (enter 0 or Free if casual)'
      } else if (formData.fee.trim().startsWith('-')) {
        errs.fee = 'Match fee cannot be negative'
      }
    } else if (stepNumber === 2) {
      if (!formData.venue.trim()) errs.venue = 'Venue / Turf name is required'
      if (!formData.address.trim()) errs.address = 'Venue address is required'
      if (!formData.time.trim()) {
        errs.time = 'Match starting time is required'
      } else {
        const { error: kickoffError } = buildKickoffAtFromForm(formData.date, formData.time)
        if (kickoffError) errs.time = kickoffError
      }
    }
    setErrors((prev) => ({ ...prev, ...errs }))
    return Object.keys(errs).length === 0
  }

  const handleMobileNextStep = () => {
    if (!validateStep(mobileStep)) return
    setMobileStep((s) => Math.min(3, s + 1))
  }

  // Form Validation
  const validateForm = () => {
    const errs = {}
    if (!formData.title.trim()) errs.title = 'Match title is required'
    else if (formData.title.trim().length < 5) errs.title = 'Title must be at least 5 characters'

    if (!formData.venue.trim()) errs.venue = 'Venue / Turf name is required'
    if (!formData.address.trim()) errs.address = 'Venue address is required'
    if (!formData.time.trim()) {
      errs.time = 'Match starting time is required'
    } else {
      const { error: kickoffError } = buildKickoffAtFromForm(formData.date, formData.time)
      if (kickoffError) {
        errs.time = kickoffError
      }
    }

    const capacityNum = Number(formData.totalCapacity)
    if (!Number.isInteger(capacityNum) || capacityNum < 4) {
      errs.totalCapacity = 'Capacity must be a whole number of at least 4 players'
    } else if (capacityNum > 30) {
      errs.totalCapacity = 'Maximum capacity is 30 players'
    }

    if (!formData.fee.trim()) {
      errs.fee = 'Match fee is required (enter 0 or Free if casual)'
    } else if (formData.fee.trim().startsWith('-')) {
      errs.fee = 'Match fee cannot be negative'
    }

    if (!formData.description.trim()) {
      errs.description = 'Please provide a short description for players'
    }

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return

    setSubmitError('')
    setSuccessToast(false)

    if (!validateForm()) return

    const { kickoffAt, error: kickoffError } = buildKickoffAtFromForm(
      formData.date,
      formData.time
    )
    if (kickoffError || !kickoffAt) {
      setErrors((prev) => ({ ...prev, time: kickoffError || 'Invalid kickoff time.' }))
      return
    }

    setIsSubmitting(true)

    try {
      await createMatch({
        title: formData.title.trim(),
        venue: formData.venue.trim(),
        address: formData.address.trim(),
        location: formData.location,
        kickoffAt: kickoffAt.toISOString(),
        time: formData.time.trim(),
        duration: formData.duration,
        format: formData.format,
        skill: formData.skill,
        totalCapacity: parseInt(formData.totalCapacity, 10),
        fee: formData.fee.trim(),
        description: formData.description.trim(),
        rules: formData.rules.trim(),
        instructions: formData.instructions.trim(),
        amenities: formData.amenities,
        openPositions: formData.openPositions,
        ...(formData.lat !== '' &&
          formData.lng !== '' && {
            coordinates: {
              lat: Number(formData.lat),
              lng: Number(formData.lng),
            },
          }),
      })

      setSuccessToast(true)

      redirectTimerRef.current = setTimeout(() => {
        navigate('/find-matches')
      }, 900)
    } catch (err) {
      setSubmitError(err.message || 'Unable to create match. Please try again.')
      setIsSubmitting(false)
    }
  }

  // Mock object for the Live Card Preview
  const previewMatch = {
    id: 'preview_temp',
    title: formData.title || 'Untitled Friendly Match',
    venue: formData.venue || 'Enter Venue / Turf Name',
    location: formData.location,
    date: formData.date,
    time: formData.time || 'Time TBD',
    format: formData.format,
    skill: formData.skill,
    totalCapacity: parseInt(formData.totalCapacity, 10) || 10,
    registeredPlayers: 0,
    availableSlots: parseInt(formData.totalCapacity, 10) || 10,
    fee: formData.fee
      ? formData.fee.toLowerCase().includes('free')
        ? 'Free'
        : `₹${formData.fee} / player`
      : '₹0 / player',
    isOrganized: true,
    isJoined: false,
    organizer: {
      name: `${user.name} (You)`,
      avatar: '/avatar.svg',
      rating: 5.0,
      matchesHosted: user.matchesOrganized + 1,
      role: 'Host',
    },
  }

  return (
    <div className="app-page-container">
      {/* HEADER SECTION */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Host a Football Match</h1>
          <p className="page-main-subtitle">
            Organize a casual turf session, set rules, and invite ballers from Thane, Mumbai &
            Navi Mumbai.
          </p>
        </div>

        <Link to="/find-matches" className="btn-modal-cancel" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <CIcon icon={cilArrowLeft} style={{ width: '14px', height: '14px' }} />
          Back to Matches
        </Link>
      </div>

      {/* SUCCESS TOAST BANNER */}
      {successToast && (
        <div className="save-success-banner">
          <CIcon icon={cilCheck} style={{ width: '18px', height: '18px' }} />
          <span>Match created successfully! Redirecting to match discovery...</span>
        </div>
      )}

      {/* FORM & PREVIEW SPLIT GRID */}
      <div className="create-match-grid">
        {/* LEFT: MATCH CREATION FORM */}
        <form onSubmit={handleSubmit} className="create-match-card" noValidate>
          {/* MOBILE STEP PROGRESS INDICATOR (Hidden on Desktop) */}
          <div className="mobile-wizard-stepper" aria-label="Match creation progress">
            {[
              { id: 1, label: '1. Basics' },
              { id: 2, label: '2. Venue & Time' },
              { id: 3, label: '3. Publish' },
            ].map((step) => (
              <button
                key={step.id}
                type="button"
                className={`mobile-wizard-step-pill ${
                  mobileStep === step.id ? 'is-current' : mobileStep > step.id ? 'is-done' : ''
                }`}
                onClick={() => {
                  if (step.id < mobileStep || validateStep(mobileStep)) {
                    setMobileStep(step.id)
                  }
                }}
              >
                {step.label}
              </button>
            ))}
          </div>

          {/* SECTION 1: MATCH BASICS */}
          <div className={`create-form-section create-step-panel ${mobileStep === 1 ? 'is-step-active' : ''}`}>
            <h3 className="create-section-title">
              <CIcon icon={cilFootball} style={{ width: '16px', height: '16px' }} />
              1. Match Details
            </h3>

            <div className="form-field-group">
              <label className="form-label">
                Match Title <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className={`form-input ${errors.title ? 'form-input-error' : ''}`}
                placeholder="e.g. Sunday Sunset 7v7 Derby"
                value={formData.title}
                onChange={(e) => {
                  setFormData({ ...formData, title: e.target.value })
                  if (errors.title) setErrors({ ...errors, title: null })
                }}
              />
              {errors.title && <span className="form-error-text">{errors.title}</span>}
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label">
                  Match Format <span className="form-required">*</span>
                </label>
                <select
                  className="form-select"
                  value={formData.format}
                  onChange={(e) => handleFormatChange(e.target.value)}
                >
                  {FORMATS.map((fmt) => (
                    <option key={fmt.value} value={fmt.value}>
                      {fmt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-label">
                  Skill Level <span className="form-required">*</span>
                </label>
                <select
                  className="form-select"
                  value={formData.skill}
                  onChange={(e) => setFormData({ ...formData, skill: e.target.value })}
                >
                  {SKILLS.map((sk) => (
                    <option key={sk} value={sk}>
                      {sk}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label">
                  Player Capacity <span className="form-required">*</span>
                </label>
                <input
                  type="number"
                  min="4"
                  max="30"
                  className={`form-input ${errors.totalCapacity ? 'form-input-error' : ''}`}
                  value={formData.totalCapacity}
                  onChange={(e) => {
                    setFormData({ ...formData, totalCapacity: e.target.value })
                    if (errors.totalCapacity) setErrors({ ...errors, totalCapacity: null })
                  }}
                />
                {errors.totalCapacity && (
                  <span className="form-error-text">{errors.totalCapacity}</span>
                )}
                <span className="form-hint">Total players required for match</span>
              </div>

              <div className="form-field-group">
                <label className="form-label">
                  Match Fee per Player (₹) <span className="form-required">*</span>
                </label>
                <input
                  type="text"
                  className={`form-input ${errors.fee ? 'form-input-error' : ''}`}
                  placeholder="e.g. 250 or Free"
                  value={formData.fee}
                  onChange={(e) => {
                    setFormData({ ...formData, fee: e.target.value })
                    if (errors.fee) setErrors({ ...errors, fee: null })
                  }}
                />
                {errors.fee && <span className="form-error-text">{errors.fee}</span>}
                <span className="form-hint">Share of turf booking cost</span>
              </div>
            </div>
          </div>

          {/* SECTION 2: VENUE & SCHEDULE */}
          <div className={`create-form-section create-step-panel ${mobileStep === 2 ? 'is-step-active' : ''}`}>
            <h3 className="create-section-title">
              <CIcon icon={cilLocationPin} style={{ width: '16px', height: '16px' }} />
              2. Venue & Timing
            </h3>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label">
                  Location (City) <span className="form-required">*</span>
                </label>
                <select
                  className="form-select"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-label">
                  Match Date <span className="form-required">*</span>
                </label>
                <select
                  className="form-select"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                >
                  {DATES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field-group">
              <label className="form-label">
                Venue / Turf Name <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className={`form-input ${errors.venue ? 'form-input-error' : ''}`}
                placeholder="e.g. Kick Off Sports Arena"
                value={formData.venue}
                onChange={(e) => {
                  setFormData({ ...formData, venue: e.target.value })
                  if (errors.venue) setErrors({ ...errors, venue: null })
                }}
              />
              {errors.venue && <span className="form-error-text">{errors.venue}</span>}
            </div>

            <div className="form-field-group">
              <label className="form-label">
                Venue Full Address <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className={`form-input ${errors.address ? 'form-input-error' : ''}`}
                placeholder="e.g. Hiranandani Estate, Behind TCS Olympus, Thane West"
                value={formData.address}
                onChange={(e) => {
                  setFormData({ ...formData, address: e.target.value })
                  if (errors.address) setErrors({ ...errors, address: null })
                }}
              />
              {errors.address && <span className="form-error-text">{errors.address}</span>}
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label">
                  Time Slot <span className="form-required">*</span>
                </label>
                <input
                  type="text"
                  className={`form-input ${errors.time ? 'form-input-error' : ''}`}
                  placeholder="e.g. 8:00 PM - 9:30 PM"
                  value={formData.time}
                  onChange={(e) => {
                    setFormData({ ...formData, time: e.target.value })
                    if (errors.time) setErrors({ ...errors, time: null })
                  }}
                />
                {errors.time && <span className="form-error-text">{errors.time}</span>}
              </div>

              <div className="form-field-group">
                <label className="form-label">Duration</label>
                <select
                  className="form-select"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                >
                  {DURATIONS.map((dur) => (
                    <option key={dur} value={dur}>
                      {dur}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 3: RULES & AMENITIES */}
          <div className={`create-form-section create-step-panel ${mobileStep === 3 ? 'is-step-active' : ''}`}>
            <h3 className="create-section-title">
              <CIcon icon={cilCalendar} style={{ width: '16px', height: '16px' }} />
              3. Guidelines & Amenities
            </h3>

            <div className="form-field-group">
              <label className="form-label">
                Match Description <span className="form-required">*</span>
              </label>
              <textarea
                className={`form-textarea ${errors.description ? 'form-input-error' : ''}`}
                placeholder="Describe your session: tempo, rotation rules, vibe, post-match plans..."
                value={formData.description}
                onChange={(e) => {
                  setFormData({ ...formData, description: e.target.value })
                  if (errors.description) setErrors({ ...errors, description: null })
                }}
              />
              {errors.description && (
                <span className="form-error-text">{errors.description}</span>
              )}
            </div>

            <div className="form-field-group">
              <label className="form-label">Match Rules (Optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Astro turf footwear only, no slide tackles"
                value={formData.rules}
                onChange={(e) => setFormData({ ...formData, rules: e.target.value })}
              />
            </div>

            <div className="form-field-group">
              <label className="form-label">Positions Needed (Optional — leave unchecked for all positions)</label>
              <div className="amenities-checkbox-grid">
                {['Forward', 'Midfielder', 'Defender', 'Goalkeeper'].map((pos) => (
                  <label key={pos} className="amenity-checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.openPositions.includes(pos)}
                      onChange={() => toggleOpenPosition(pos)}
                    />
                    <span>{pos}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label">Venue Latitude (Optional)</label>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  placeholder="e.g. 19.2542"
                  value={formData.lat}
                  onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                />
              </div>
              <div className="form-field-group">
                <label className="form-label">Venue Longitude (Optional)</label>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  placeholder="e.g. 72.9803"
                  value={formData.lng}
                  onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                />
              </div>
            </div>

            <div className="form-field-group">
              <label className="form-label">Turf Amenities Included (Optional)</label>
              <div className="amenities-checkbox-grid">
                {ALL_AMENITIES.map((amenity) => (
                  <label key={amenity} className="amenity-checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.amenities.includes(amenity)}
                      onChange={() => toggleAmenity(amenity)}
                    />
                    <span>{amenity}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* MOBILE STEP WIZARD CONTROLS */}
          <div className="mobile-wizard-actions">
            {mobileStep > 1 && (
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setMobileStep((s) => Math.max(1, s - 1))}
                disabled={isSubmitting}
              >
                ← Back
              </button>
            )}

            {mobileStep < 3 ? (
              <button
                type="button"
                className="btn-submit-match"
                onClick={handleMobileNextStep}
              >
                <span>Next Step →</span>
              </button>
            ) : (
              <button type="submit" className="btn-submit-match" disabled={isSubmitting}>
                <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
                <span>{isSubmitting ? 'Publishing Match...' : 'Publish & Open Match'}</span>
              </button>
            )}
          </div>

          {/* DESKTOP SUBMIT BUTTON ROW */}
          <div className="desktop-create-submit-row flex items-center gap-3 pt-2">
            <button type="submit" className="btn-submit-match" disabled={isSubmitting}>
              {isSubmitting ? (
                <span>Publishing Match...</span>
              ) : (
                <>
                  <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
                  <span>Publish & Open Match</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-modal-cancel"
              onClick={() => navigate('/find-matches')}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>

          {Object.keys(errors).length > 0 && (
            <div className="form-error-banner">
              <CIcon icon={cilWarning} style={{ width: '14px', height: '14px' }} />
              <span>Please correct the highlighted fields before submitting.</span>
            </div>
          )}

          {submitError && (
            <div className="form-error-banner auth-error-box" role="alert">
              <CIcon icon={cilWarning} style={{ width: '15px', height: '15px', flexShrink: 0 }} />
              <span>{submitError}</span>
            </div>
          )}
        </form>

        {/* RIGHT: LIVE CARD PREVIEW */}
        <div className="preview-sticky-wrap">
          <div className="preview-header">
            <span className="preview-tag">Live Card Preview</span>
            <span className="preview-status-text">Updates as you type</span>
          </div>

          <MatchCard match={previewMatch} onSelect={() => {}} onToggleJoin={() => {}} />

          <p className="preview-help-text">
            <CIcon icon={cilInfo} className="inline me-1" style={{ width: '13px', height: '13px' }} />
            This is how ballers will see your match in the &ldquo;Find Matches&rdquo; feed. Once published,
            it will be immediately visible for registration.
          </p>
        </div>
      </div>
    </div>
  )
}

export default CreateMatch
