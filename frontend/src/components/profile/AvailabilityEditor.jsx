import { useState } from 'react'
import CIcon from '@coreui/icons-react'
import { cilCheck, cilWarning, cilCalendar } from '@coreui/icons'
import { useAuth } from '../../context/useAuth'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const CITIES = ['Thane', 'Mumbai', 'Navi Mumbai']
const FORMATS = ['5v5', '7v7', '11v11']

const AvailabilityEditor = () => {
  const { user, updateAvailability } = useAuth()
  const initialAvail = user?.availability || {}

  const [status, setStatus] = useState(initialAvail.status || 'available')
  const [preferredDays, setPreferredDays] = useState(
    Array.isArray(initialAvail.preferredDays) ? initialAvail.preferredDays : []
  )
  const [preferredPosition, setPreferredPosition] = useState(
    initialAvail.preferredPosition || user?.preferredPosition || 'Midfielder'
  )
  const [preferredCity, setPreferredCity] = useState(
    initialAvail.preferredCity || user?.city || 'Thane'
  )
  const [preferredFormat, setPreferredFormat] = useState(
    initialAvail.preferredFormat || user?.preferences?.matchPreferences?.preferredFormat || '5v5'
  )
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  const toggleDay = (day) => {
    setPreferredDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setFeedback({ type: '', message: '' })

    try {
      await updateAvailability({
        status,
        preferredDays,
        preferredPosition,
        preferredCity,
        preferredFormat,
      })
      setFeedback({ type: 'success', message: 'Player availability updated in MongoDB.' })
      setTimeout(() => {
        setFeedback((prev) =>
          prev.type === 'success' ? { type: '', message: '' } : prev
        )
      }, 3200)
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update availability.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="settings-form-card" onSubmit={handleSave}>
      <div className="availability-editor-head">
        <div>
          <h3 className="create-section-title" style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>
            <CIcon icon={cilCalendar} style={{ width: '16px', height: '16px' }} />
            <span>Match Availability</span>
          </h3>
          <p className="availability-editor-sub">
            Let organizers and community players know when and where you are ready to play.
          </p>
        </div>

        <span
          className={`availability-status-pill ${status === 'available' ? 'available' : 'unavailable'}`}
        >
          {status === 'available' ? 'Looking for matches' : 'Not currently available'}
        </span>
      </div>

      {feedback.message && (
        <div
          className={
            feedback.type === 'success'
              ? 'save-success-banner'
              : 'form-error-banner auth-error-box'
          }
          style={{ marginTop: '12px' }}
          role={feedback.type === 'success' ? 'status' : 'alert'}
        >
          <CIcon
            icon={feedback.type === 'success' ? cilCheck : cilWarning}
            style={{ width: '16px', height: '16px', flexShrink: 0 }}
          />
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="availability-status-toggle-row">
        <button
          type="button"
          className={`avail-choice-btn ${status === 'available' ? 'selected' : ''}`}
          onClick={() => setStatus('available')}
        >
          Looking for Matches
        </button>
        <button
          type="button"
          className={`avail-choice-btn ${status === 'unavailable' ? 'selected unavailable' : ''}`}
          onClick={() => setStatus('unavailable')}
        >
          Not Currently Available
        </button>
      </div>

      <div className="form-grid-3" style={{ marginTop: '14px' }}>
        <div className="form-field-group">
          <label className="form-label" htmlFor="avail-position">
            Preferred Position
          </label>
          <select
            id="avail-position"
            className="form-select"
            value={preferredPosition}
            onChange={(e) => setPreferredPosition(e.target.value)}
          >
            {POSITIONS.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field-group">
          <label className="form-label" htmlFor="avail-city">
            Preferred City
          </label>
          <select
            id="avail-city"
            className="form-select"
            value={preferredCity}
            onChange={(e) => setPreferredCity(e.target.value)}
          >
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field-group">
          <label className="form-label" htmlFor="avail-format">
            Preferred Format
          </label>
          <select
            id="avail-format"
            className="form-select"
            value={preferredFormat}
            onChange={(e) => setPreferredFormat(e.target.value)}
          >
            {FORMATS.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-field-group" style={{ marginTop: '12px' }}>
        <label className="form-label">Preferred Days of Week (Optional)</label>
        <div className="weekday-chips-row">
          {WEEKDAYS.map((day) => {
            const active = preferredDays.includes(day)
            return (
              <button
                key={day}
                type="button"
                className={`weekday-chip-btn ${active ? 'active' : ''}`}
                onClick={() => toggleDay(day)}
              >
                {day}
              </button>
            )
          })}
        </div>
      </div>

      <div className="settings-panel-footer" style={{ marginTop: '14px' }}>
        <button type="submit" className="btn-submit-match" disabled={saving}>
          {saving ? 'Saving Availability...' : 'Save Availability'}
        </button>
      </div>
    </form>
  )
}

export default AvailabilityEditor
