import { useState } from 'react'
import CIcon from '@coreui/icons-react'
import {
  cilUser,
  cilStar,
  cilCheck,
  cilBell,
  cilLocationPin,
} from '@coreui/icons'
import { useMatches } from '../context/useMatches'
import '../components/matches/appViews.css'

const POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const LOCATIONS = ['Thane', 'Mumbai', 'Navi Mumbai']

const Settings = () => {
  const { user, updateUser } = useMatches()

  const [formState, setFormState] = useState({
    name: user.name || 'Alex Morgan',
    tag: user.tag || '@alex_m10',
    city: user.city || 'Thane',
    preferredPosition: user.preferredPosition || 'Midfielder',
    skillLevel: user.skillLevel || 'Intermediate',
    phone: user.phone || '+91 98765 43210',
    bio:
      user.bio ||
      'Passionate box-to-box midfielder looking for regular weeknight and weekend friendly turf matches in Thane & Mumbai.',
    notifications: user.notifications ?? true,
    weekendAlerts: true,
  })

  const [savedSuccess, setSavedSuccess] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    updateUser(formState)
    setSavedSuccess(true)
    setTimeout(() => {
      setSavedSuccess(false)
    }, 2500)
  }

  return (
    <div className="app-page-container">
      {/* HEADER SECTION */}
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Profile & Settings</h1>
          <p className="page-main-subtitle">
            Manage your footballer bio, playing position, and squad communication preferences.
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="save-success-banner">
          <CIcon icon={cilCheck} style={{ width: '18px', height: '18px' }} />
          <span>Profile changes saved successfully!</span>
        </div>
      )}

      <div className="settings-grid">
        {/* LEFT: PROFILE SUMMARY CARD */}
        <div className="settings-profile-card">
          <div className="settings-avatar-wrap">
            <img src="/avatar.svg" alt={formState.name} className="settings-avatar-img" />
          </div>

          <h2 className="settings-player-name">{formState.name}</h2>
          <div className="settings-player-tag">{formState.tag}</div>

          <div className="settings-badge-row">
            <span className="badge badge-format">{formState.preferredPosition}</span>
            <span className="badge badge-skill">{formState.skillLevel}</span>
          </div>

          <div className="settings-city-text">
            <CIcon icon={cilLocationPin} className="settings-pin-icon" />
            <span>{formState.city}, India</span>
          </div>

          <div className="settings-stats-grid">
            <div className="settings-stat-item">
              <span className="settings-stat-value">{user.matchesPlayed || 16}</span>
              <span className="settings-stat-label">Matches Played</span>
            </div>

            <div className="settings-stat-item">
              <span className="settings-stat-value">{user.matchesOrganized || 3}</span>
              <span className="settings-stat-label">Hosted</span>
            </div>

            <div className="settings-stat-item">
              <span className="settings-stat-value flex items-center justify-center gap-1">
                <CIcon icon={cilStar} className="settings-star-icon" />
                {user.rating || 4.8}
              </span>
              <span className="settings-stat-label">Fair Play</span>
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
              />
            </div>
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

          <button type="submit" className="btn-submit-match">
            <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
            Save Profile Changes
          </button>
        </form>
      </div>
    </div>
  )
}

export default Settings
