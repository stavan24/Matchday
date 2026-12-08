import { useState } from 'react'
import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilUser,
  cilCheck,
  cilBell,
  cilLocationPin,
  cilWarning,
} from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import '../components/matches/appViews.css'

const POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const LOCATIONS = ['Thane', 'Mumbai', 'Navi Mumbai']

const SettingsProfileForm = ({ user, onUpdateProfile }) => {
  const [formState, setFormState] = useState({
    name: user?.name || '',
    tag: user?.tag || '',
    city: user?.city || 'Thane',
    preferredPosition: user?.preferredPosition || 'Midfielder',
    skillLevel: user?.skillLevel || 'Intermediate',
    phone: user?.phone || '',
    bio: user?.bio || '',
    notifications: user?.notifications ?? true,
    weekendAlerts: user?.weekendAlerts ?? true,
  })

  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [savedSuccess, setSavedSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaveError('')
    setSavedSuccess(false)

    if (!formState.name.trim() || formState.name.trim().length < 2) {
      setSaveError('Name must be at least 2 characters.')
      return
    }

    setIsSaving(true)
    try {
      const updatedUser = await onUpdateProfile({
        name: formState.name.trim(),
        tag: formState.tag.trim(),
        city: formState.city,
        preferredPosition: formState.preferredPosition,
        skillLevel: formState.skillLevel,
        phone: formState.phone.trim(),
        bio: formState.bio.trim(),
        notifications: formState.notifications,
        weekendAlerts: formState.weekendAlerts,
      })

      if (updatedUser) {
        setFormState({
          name: updatedUser.name || '',
          tag: updatedUser.tag || '',
          city: updatedUser.city || 'Thane',
          preferredPosition: updatedUser.preferredPosition || 'Midfielder',
          skillLevel: updatedUser.skillLevel || 'Intermediate',
          phone: updatedUser.phone || '',
          bio: updatedUser.bio || '',
          notifications: updatedUser.notifications ?? true,
          weekendAlerts: updatedUser.weekendAlerts ?? true,
        })
      }

      setSavedSuccess(true)
      setTimeout(() => {
        setSavedSuccess(false)
      }, 2500)
    } catch (err) {
      setSaveError(err.message || 'Failed to save profile changes.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      {savedSuccess && (
        <div className="save-success-banner">
          <CIcon icon={cilCheck} style={{ width: '18px', height: '18px' }} />
          <span>Profile changes saved successfully!</span>
        </div>
      )}

      {saveError && (
        <div className="form-error-banner auth-error-box" role="alert">
          <CIcon icon={cilWarning} style={{ width: '16px', height: '16px', flexShrink: 0 }} />
          <span>{saveError}</span>
        </div>
      )}

      <div className="settings-grid">
        {/* LEFT: PROFILE SUMMARY CARD */}
        <div className="settings-profile-card">
          <div className="settings-avatar-wrap">
            <img
              src={user?.avatar || '/avatar.svg'}
              alt={formState.name || 'Player avatar'}
              className="settings-avatar-img"
            />
          </div>

          <h2 className="settings-player-name">{user?.name || formState.name}</h2>
          <div className="settings-player-tag">{user?.tag || formState.tag}</div>
          <div className="settings-player-tag">{user?.email || ''}</div>

          <div className="settings-badge-row">
            <span className="badge badge-format">
              {user?.preferredPosition || formState.preferredPosition}
            </span>
            <span className="badge badge-skill">
              {user?.skillLevel || formState.skillLevel}
            </span>
          </div>

          <div className="settings-city-text">
            <CIcon icon={cilLocationPin} className="settings-pin-icon" />
            <span>{user?.city || formState.city}, India</span>
          </div>

          <div className="settings-stats-grid">
            <div className="settings-stat-item">
              <span className="settings-stat-value">{user?.matchesPlayed ?? 0}</span>
              <span className="settings-stat-label">Matches Played</span>
            </div>

            <div className="settings-stat-item">
              <span className="settings-stat-value">{user?.matchesOrganized ?? 0}</span>
              <span className="settings-stat-label">Hosted</span>
            </div>

            <div className="settings-stat-item">
              <span className="settings-stat-value">{user?.skillLevel || 'Player'}</span>
              <span className="settings-stat-label">Skill Tier</span>
            </div>
          </div>
        </div>

        {/* RIGHT: PROFILE EDITING FORM */}
        <form onSubmit={handleSubmit} className="settings-form-card">
          <h3 className="create-section-title">
            <CIcon icon={cilUser} style={{ width: '16px', height: '16px' }} />
            Player Profile Details
          </h3>

          <div className="form-grid-2">
            <div className="form-field-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                required
              />
            </div>

            <div className="form-field-group">
              <label className="form-label">Player Tag</label>
              <input
                type="text"
                className="form-input"
                value={formState.tag}
                onChange={(e) => setFormState({ ...formState, tag: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-field-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              value={user?.email || ''}
              disabled
              readOnly
            />
            <span className="form-hint">Account email used for sign in</span>
          </div>

          <div className="form-grid-2">
            <div className="form-field-group">
              <label className="form-label">Preferred Position</label>
              <select
                className="form-select"
                value={formState.preferredPosition}
                onChange={(e) => setFormState({ ...formState, preferredPosition: e.target.value })}
              >
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field-group">
              <label className="form-label">Skill Rating</label>
              <select
                className="form-select"
                value={formState.skillLevel}
                onChange={(e) => setFormState({ ...formState, skillLevel: e.target.value })}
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
              <label className="form-label">Home Turf / City</label>
              <select
                className="form-select"
                value={formState.city}
                onChange={(e) => setFormState({ ...formState, city: e.target.value })}
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field-group">
              <label className="form-label">Contact / WhatsApp</label>
              <input
                type="text"
                className="form-input"
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                placeholder="+91 98765 43210"
              />
              <span className="form-hint">Used only for match squad coordination</span>
            </div>
          </div>

          <div className="form-field-group">
            <label className="form-label">Player Bio</label>
            <textarea
              className="form-textarea"
              value={formState.bio}
              onChange={(e) => setFormState({ ...formState, bio: e.target.value })}
              placeholder="Tell teammates about your playing style and turf availability..."
              rows="3"
            />
          </div>

          <h3 className="create-section-title mt-6">
            <CIcon icon={cilBell} style={{ width: '16px', height: '16px' }} />
            Match Notification Preferences
          </h3>

          <div className="flex flex-col gap-3 mb-6">
            <label className="amenity-checkbox-label">
              <input
                type="checkbox"
                checked={formState.notifications}
                onChange={(e) => setFormState({ ...formState, notifications: e.target.checked })}
              />
              <span>Receive alerts when new matches open in {formState.city}</span>
            </label>

            <label className="amenity-checkbox-label">
              <input
                type="checkbox"
                checked={formState.weekendAlerts}
                onChange={(e) => setFormState({ ...formState, weekendAlerts: e.target.checked })}
              />
              <span>Send reminder notifications 2 hours before match kickoff</span>
            </label>
          </div>

          <button type="submit" className="btn-submit-match" disabled={isSaving}>
            <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
            <span>{isSaving ? 'Saving Changes...' : 'Save Profile Changes'}</span>
          </button>
        </form>
      </div>
    </>
  )
}

const Settings = () => {
  const { user, updateProfile } = useAuth()

  return (
    <div className="app-page-container">
      {/* HEADER SECTION */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Profile &amp; Settings</h1>
          <p className="page-main-subtitle">
            Manage your footballer bio, playing position, and squad communication preferences.
          </p>
        </div>

        <Link to="/profile" className="btn-modal-cancel profile-action-link">
          View Player Profile
        </Link>
      </div>

      <SettingsProfileForm
        key={user?.id || 'authenticated-user'}
        user={user}
        onUpdateProfile={updateProfile}
      />
    </div>
  )
}

export default Settings
