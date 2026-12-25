import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilBell,
  cilMoon,
  cilSun,
  cilContrast,
  cilFootball,
  cilLockLocked,
  cilShieldAlt,
  cilUser,
  cilGlobeAlt,
  cilOptions,
  cilStorage,
  cilInfo,
  cilCheck,
  cilWarning,
  cilCloudDownload,
  cilTrash,
  cilAccountLogout,
} from '@coreui/icons'
import { useAuth } from '../context/useAuth'
import { useTheme } from '../context/useTheme'
import { getMyMatchesRequest, getNotificationsRequest } from '../services/api'
import GoogleAuthButton from '../components/auth/GoogleAuthButton'
import '../components/matches/matches.css'
import '../components/matches/appViews.css'

const CATEGORIES = [
  { id: 'notifications', label: 'Notification Preferences', icon: cilBell },
  { id: 'appearance', label: 'Appearance', icon: cilMoon },
  { id: 'match-preferences', label: 'Match Preferences', icon: cilFootball },
  { id: 'privacy', label: 'Privacy', icon: cilShieldAlt },
  { id: 'security', label: 'Security', icon: cilLockLocked },
  { id: 'account', label: 'Account Management', icon: cilUser },
  { id: 'region', label: 'Language & Region', icon: cilGlobeAlt },
  { id: 'accessibility', label: 'Accessibility', icon: cilOptions },
  { id: 'data', label: 'Data & Storage', icon: cilStorage },
  { id: 'about', label: 'About MatchDay', icon: cilInfo },
]

const POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const FORMATS = ['5v5', '7v7', '11v11']
const CITIES = ['Thane', 'Mumbai', 'Navi Mumbai']

const ACCENT_OPTIONS = [
  { id: 'forest', label: 'MatchDay Lime', swatch: '#A3E635', note: 'Primary floodlight lime' },
  { id: 'emerald', label: 'Pitch Turf', swatch: '#84CC16', note: 'Crisp field green' },
  { id: 'slate', label: 'Heritage Moss', swatch: '#6F9F2E', note: 'Restrained pitch sage' },
  { id: 'pitch', label: 'Floodlight Volt', swatch: '#BEF264', note: 'High-contrast highlight' },
]

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+5:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Europe/London', label: 'Europe/London (GMT / BST)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
]

const ToggleRow = ({
  id,
  title,
  description,
  checked,
  onChange,
  disabled = false,
  badge = null,
}) => (
  <div className={`settings-toggle-row ${disabled ? 'is-disabled' : ''}`}>
    <div className="settings-toggle-info">
      <div className="settings-toggle-title-row">
        <label htmlFor={id} className="settings-toggle-title">
          {title}
        </label>
        {badge && <span className="settings-status-tag">{badge}</span>}
      </div>
      {description && <p className="settings-toggle-desc">{description}</p>}
    </div>

    <label className="md-switch">
      <input
        id={id}
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span className="md-switch-slider" aria-hidden="true" />
    </label>
  </div>
)

const SettingsCenterContent = ({ user }) => {
  const navigate = useNavigate()
  const {
    updateProfile,
    updatePreferences,
    changePassword,
    linkGoogleAccount,
    unlinkGoogleAccount,
    logout,
    logoutAllDevices,
    deleteAccount,
    getCurrentUser,
  } = useAuth()
  const {
    theme,
    accentColor,
    reducedMotion,
    strongFocusRings,
    setTheme,
    setAccentColor,
    setReducedMotion,
    setStrongFocusRings,
  } = useTheme()

  const prefs = user?.preferences || {}

  const [activeCategory, setActiveCategory] = useState('notifications')
  const [banner, setBanner] = useState({ type: '', message: '' })
  const [savingSection, setSavingSection] = useState('')

  // A. Notification Preferences state
  const [notifDraft, setNotifDraft] = useState(() => ({
    enabled: prefs.notifications?.enabled ?? user?.notifications ?? true,
    matchJoined: prefs.notifications?.matchJoined ?? true,
    matchLeft: prefs.notifications?.matchLeft ?? true,
    matchUpdated: prefs.notifications?.matchUpdated ?? true,
    matchCancelled: prefs.notifications?.matchCancelled ?? true,
    joinSuccess: prefs.notifications?.joinSuccess ?? true,
    newFollower: prefs.notifications?.newFollower ?? true,
    messageRequests: prefs.notifications?.messageRequests ?? true,
    messageAccepted: prefs.notifications?.messageAccepted ?? true,
    newMessages: prefs.notifications?.newMessages ?? true,
    badge: prefs.notifications?.badge ?? true,
    sound: prefs.notifications?.sound ?? false,
  }))

  // C. Match Preferences state
  const [matchDraft, setMatchDraft] = useState(() => ({
    preferredPosition: prefs.matchPreferences?.preferredPosition || user?.preferredPosition || 'Midfielder',
    skillLevel: prefs.matchPreferences?.skillLevel || user?.skillLevel || 'Intermediate',
    preferredFormat: prefs.matchPreferences?.preferredFormat || '5v5',
    city: prefs.matchPreferences?.city || user?.city || 'Thane',
    applyDefaultFilters: prefs.matchPreferences?.applyDefaultFilters ?? false,
  }))

  // D. Privacy state
  const [privacyDraft, setPrivacyDraft] = useState(() => ({
    profileVisibility: prefs.privacy?.profileVisibility || 'public',
    showLocationAndBio: prefs.privacy?.showLocationAndBio ?? true,
    showMatchStats: prefs.privacy?.showMatchStats ?? true,
  }))

  // E. Security state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  // F. Account state
  const [phoneDraft, setPhoneDraft] = useState(() => user?.phone || '')
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deletePassword, setDeletePassword] = useState('')

  // G. Region state
  const [regionDraft, setRegionDraft] = useState(() => ({
    timezone: prefs.general?.timezone || 'Asia/Kolkata',
    timeFormat: prefs.general?.timeFormat || '12h',
    dateFormat: prefs.general?.dateFormat || 'DD/MM/YYYY',
  }))

  const notifyResult = (type, message) => {
    setBanner({ type, message })
    if (type === 'success') {
      setTimeout(() => {
        setBanner((prev) => (prev.message === message ? { type: '', message: '' } : prev))
      }, 3200)
    }
  }

  const handleCategorySelect = (categoryId) => {
    setBanner({ type: '', message: '' })
    setActiveCategory(categoryId)
  }

  const savePreferenceSection = async (sectionName, payload, successMsg) => {
    if (savingSection) return
    setBanner({ type: '', message: '' })
    setSavingSection(sectionName)
    try {
      await updatePreferences(payload)
      notifyResult('success', successMsg)
    } catch (err) {
      notifyResult('error', err.message || 'Unable to save preferences.')
    } finally {
      setSavingSection('')
    }
  }

  const hasLocalPassword = user?.hasPassword !== false

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (savingSection) return
    setBanner({ type: '', message: '' })

    if (hasLocalPassword && !pwForm.currentPassword) {
      notifyResult('error', 'Please enter your current password.')
      return
    }
    if (pwForm.newPassword.length < 6) {
      notifyResult('error', 'New password must be at least 6 characters.')
      return
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      notifyResult('error', 'New password and confirmation do not match.')
      return
    }

    setSavingSection('security-password')
    try {
      await changePassword({
        ...(hasLocalPassword ? { currentPassword: pwForm.currentPassword } : {}),
        newPassword: pwForm.newPassword,
      })
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      notifyResult(
        'success',
        hasLocalPassword
          ? 'Password changed successfully.'
          : 'Account password set. You can now sign in with email/password as well.'
      )
    } catch (err) {
      notifyResult('error', err.message || 'Unable to change password.')
    } finally {
      setSavingSection('')
    }
  }

  const handleLogoutAll = async () => {
    if (savingSection) return
    if (
      !window.confirm(
        'Sign out from all active sessions across all browsers and devices? You will need to sign in again.'
      )
    ) {
      return
    }
    setSavingSection('security-logout-all')
    try {
      await logoutAllDevices()
      navigate('/login')
    } catch (err) {
      notifyResult('error', err.message || 'Unable to revoke all sessions.')
      setSavingSection('')
    }
  }

  const handleSaveAccountPhone = async (e) => {
    e.preventDefault()
    if (savingSection) return
    setBanner({ type: '', message: '' })
    setSavingSection('account-phone')
    try {
      await updateProfile({ phone: phoneDraft.trim() })
      notifyResult('success', 'Contact information updated.')
    } catch (err) {
      notifyResult('error', err.message || 'Unable to update contact details.')
    } finally {
      setSavingSection('')
    }
  }

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    if (savingSection) return
    setBanner({ type: '', message: '' })

    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      notifyResult('error', 'Please type DELETE in the confirmation box.')
      return
    }
    if (hasLocalPassword && !deletePassword) {
      notifyResult('error', 'Please enter your current password to confirm deletion.')
      return
    }

    setSavingSection('account-delete')
    try {
      await deleteAccount(
        hasLocalPassword ? { password: deletePassword } : { confirmText: 'DELETE' }
      )
      navigate('/')
    } catch (err) {
      notifyResult('error', err.message || 'Unable to delete account.')
      setSavingSection('')
    }
  }

  const handleDownloadPersonalData = async () => {
    if (savingSection) return
    setBanner({ type: '', message: '' })
    setSavingSection('data-export')
    try {
      const [meRes, myMatchesRes, notifsRes] = await Promise.all([
        getCurrentUser(),
        getMyMatchesRequest().catch(() => ({ data: [] })),
        getNotificationsRequest({ page: 1, limit: 50 }).catch(() => ({ data: [] })),
      ])

      const exportBundle = {
        exportedAt: new Date().toISOString(),
        account: meRes || user,
        matches: myMatchesRes?.data || [],
        notifications: notifsRes?.data || [],
      }

      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      const cleanTag = (user?.tag || 'player').replace(/[^a-z0-9_-]/gi, '')
      anchor.download = `matchday-personal-data-${cleanTag}.json`
      document.body.appendChild(anchor)
      anchor.click()
      document.body.removeChild(anchor)
      URL.revokeObjectURL(url)

      notifyResult('success', 'Personal data archive downloaded.')
    } catch (err) {
      notifyResult('error', err.message || 'Unable to export personal data.')
    } finally {
      setSavingSection('')
    }
  }

  const handleClearLocalCache = () => {
    try {
      localStorage.removeItem('matchday_matches')
      localStorage.removeItem('matchday_user')
      notifyResult(
        'success',
        'Cleared local browser demo/cache storage. Your MongoDB account and session remain intact.'
      )
    } catch {
      notifyResult('error', 'Unable to access browser local storage.')
    }
  }

  const formattedCreatedAt = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Unavailable'

  return (
    <div className="settings-center-layout">
      {/* LEFT CATEGORY NAVIGATION */}
      <aside className="settings-center-sidebar" aria-label="Settings Categories">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              className={`settings-cat-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => handleCategorySelect(cat.id)}
            >
              <CIcon icon={cat.icon} className="settings-cat-icon" />
              <span>{cat.label}</span>
            </button>
          )
        })}
      </aside>

      {/* RIGHT MAIN CONTENT */}
      <section className="settings-center-panel">
        {banner.message && (
          <div
            className={
              banner.type === 'success'
                ? 'save-success-banner'
                : 'form-error-banner auth-error-box'
            }
            role={banner.type === 'success' ? 'status' : 'alert'}
          >
            <CIcon
              icon={banner.type === 'success' ? cilCheck : cilWarning}
              style={{ width: '17px', height: '17px', flexShrink: 0 }}
            />
            <span>{banner.message}</span>
          </div>
        )}

        {/* A. NOTIFICATION PREFERENCES */}
        {activeCategory === 'notifications' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Notification Preferences</h2>
            <p className="settings-panel-subtitle">
              Control which match events generate in-app notifications in MongoDB and how alerts behave.
            </p>

            <div className="settings-group-block">
              <ToggleRow
                id="notif-master"
                title="Enable All Notifications"
                description="Master switch. Disabling this stops all new notifications from being created for your account."
                checked={notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, enabled: val }))}
              />
            </div>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Match Event Alerts</h3>
              <ToggleRow
                id="notif-joined"
                title="Match Joined"
                description="Notify you when a player joins a match you organize."
                checked={notifDraft.matchJoined}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, matchJoined: val }))}
              />
              <ToggleRow
                id="notif-left"
                title="Match Left"
                description="Notify you when a participant leaves a match you organize."
                checked={notifDraft.matchLeft}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, matchLeft: val }))}
              />
              <ToggleRow
                id="notif-updated"
                title="Match Updated"
                description="Notify you when an organizer updates details of a match you joined."
                checked={notifDraft.matchUpdated}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, matchUpdated: val }))}
              />
              <ToggleRow
                id="notif-cancelled"
                title="Match Cancelled"
                description="Notify you immediately when an organizer cancels a match you joined."
                checked={notifDraft.matchCancelled}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, matchCancelled: val }))}
              />
              <ToggleRow
                id="notif-join-success"
                title="Successful Match Join Confirmation"
                description="Create a confirmation notification when your match slot reservation succeeds."
                checked={notifDraft.joinSuccess}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, joinSuccess: val }))}
              />
              <ToggleRow
                id="notif-new-follower"
                title="New Followers"
                description="Notify you when another MatchDay player starts following your profile."
                checked={notifDraft.newFollower}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, newFollower: val }))}
              />
              <ToggleRow
                id="notif-msg-requests"
                title="Message Requests"
                description="Notify you when a player sends a first-time direct message request."
                checked={notifDraft.messageRequests}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, messageRequests: val }))}
              />
              <ToggleRow
                id="notif-msg-accepted"
                title="Message Request Accepted"
                description="Notify you when a player accepts your direct message request."
                checked={notifDraft.messageAccepted}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, messageAccepted: val }))}
              />
              <ToggleRow
                id="notif-new-messages"
                title="New Direct Messages"
                description="Notify you when an accepted direct conversation has new messages."
                checked={notifDraft.newMessages}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, newMessages: val }))}
              />
            </div>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Display &amp; Delivery</h3>
              <ToggleRow
                id="notif-badge"
                title="Unread Notification Badge"
                description="Display the unread notification count badge on the navigation bell."
                checked={notifDraft.badge}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, badge: val }))}
              />
              <ToggleRow
                id="notif-sound"
                title="Notification Sound"
                description="Play a subtle audio chime when new unread notifications arrive during active sessions."
                checked={notifDraft.sound}
                disabled={!notifDraft.enabled}
                onChange={(val) => setNotifDraft((p) => ({ ...p, sound: val }))}
              />
              <ToggleRow
                id="notif-email"
                title="Email Notifications"
                description="Outbound email delivery is not configured in this MatchDay deployment."
                checked={false}
                disabled
                badge="Unavailable"
                onChange={() => {}}
              />
            </div>

            <div className="settings-panel-footer">
              <button
                type="button"
                className="btn-submit-match"
                disabled={Boolean(savingSection)}
                onClick={() =>
                  savePreferenceSection(
                    'notifications',
                    { notifications: notifDraft },
                    'Notification preferences saved to your account.'
                  )
                }
              >
                <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
                <span>
                  {savingSection === 'notifications'
                    ? 'Saving Preferences...'
                    : 'Save Notification Preferences'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* B. APPEARANCE */}
        {activeCategory === 'appearance' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Appearance</h2>
            <p className="settings-panel-subtitle">
              Choose your theme mode, controlled MatchDay accent color, and motion behavior.
            </p>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Theme Mode</h3>
              <div className="settings-choice-grid-3">
                {[
                  { id: 'dark', label: 'Dark (Pitch Night)', desc: 'Signature charcoal & lime green', icon: cilMoon },
                  { id: 'light', label: 'Light (Match Day)', desc: 'Crisp daylight alabaster surface', icon: cilSun },
                  {
                    id: 'system',
                    label: 'System Default',
                    desc: 'Follow OS theme setting',
                    icon: cilContrast,
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`settings-choice-card ${theme === opt.id ? 'is-selected' : ''}`}
                    onClick={() => {
                      setTheme(opt.id, { persist: true })
                      notifyResult('success', `Theme set to ${opt.label}.`)
                    }}
                  >
                    <CIcon icon={opt.icon} style={{ width: '18px', height: '18px' }} />
                    <span className="settings-choice-title">{opt.label}</span>
                    <span className="settings-choice-desc">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Accent Palette</h3>
              <div className="settings-choice-grid-2">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`settings-choice-card settings-swatch-card ${
                      accentColor === opt.id ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      setAccentColor(opt.id, { persist: true })
                      notifyResult('success', `Accent palette set to ${opt.label}.`)
                    }}
                  >
                    <span
                      className="settings-color-swatch"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <div>
                      <div className="settings-choice-title">{opt.label}</div>
                      <div className="settings-choice-desc">{opt.note}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Motion</h3>
              <ToggleRow
                id="appearance-reduced-motion"
                title="Reduced Motion"
                description="Minimize CSS transitions and hover animations across the interface."
                checked={reducedMotion}
                onChange={(val) => {
                  setReducedMotion(val, { persist: true })
                  notifyResult(
                    'success',
                    val ? 'Reduced motion enabled.' : 'Standard motion restored.'
                  )
                }}
              />
            </div>
          </div>
        )}

        {/* C. MATCH PREFERENCES */}
        {activeCategory === 'match-preferences' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Match Preferences</h2>
            <p className="settings-panel-subtitle">
              Customize your preferred turf city, format, skill level, and Find Matches default filters.
            </p>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label" htmlFor="mp-position">
                  Preferred Position
                </label>
                <select
                  id="mp-position"
                  className="form-select"
                  value={matchDraft.preferredPosition}
                  onChange={(e) =>
                    setMatchDraft((p) => ({ ...p, preferredPosition: e.target.value }))
                  }
                >
                  {POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-label" htmlFor="mp-skill">
                  Preferred Skill Level
                </label>
                <select
                  id="mp-skill"
                  className="form-select"
                  value={matchDraft.skillLevel}
                  onChange={(e) => setMatchDraft((p) => ({ ...p, skillLevel: e.target.value }))}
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
                <label className="form-label" htmlFor="mp-format">
                  Preferred Match Format
                </label>
                <select
                  id="mp-format"
                  className="form-select"
                  value={matchDraft.preferredFormat}
                  onChange={(e) =>
                    setMatchDraft((p) => ({ ...p, preferredFormat: e.target.value }))
                  }
                >
                  {FORMATS.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {fmt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-label" htmlFor="mp-city">
                  Preferred City
                </label>
                <select
                  id="mp-city"
                  className="form-select"
                  value={matchDraft.city}
                  onChange={(e) => setMatchDraft((p) => ({ ...p, city: e.target.value }))}
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="settings-note-box">
              <strong>Search Radius:</strong> MatchDay currently uses area-based city filtering
              (Thane, Mumbai, Navi Mumbai). GPS distance radius filtering is not supported yet.
            </div>

            <div className="settings-group-block">
              <ToggleRow
                id="mp-default-filters"
                title="Apply Saved Defaults in Find Matches"
                description="Automatically filter Find Matches using your preferred city, format, and skill level when opening discovery without existing filters."
                checked={matchDraft.applyDefaultFilters}
                onChange={(val) => setMatchDraft((p) => ({ ...p, applyDefaultFilters: val }))}
              />
            </div>

            <div className="settings-panel-footer-row">
              <button
                type="button"
                className="btn-submit-match"
                disabled={Boolean(savingSection)}
                onClick={() =>
                  savePreferenceSection(
                    'match-preferences',
                    { matchPreferences: matchDraft },
                    'Match preferences saved.'
                  )
                }
              >
                <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
                <span>
                  {savingSection === 'match-preferences'
                    ? 'Saving...'
                    : 'Save Match Preferences'}
                </span>
              </button>

              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() =>
                  navigate(
                    `/find-matches?location=${encodeURIComponent(
                      matchDraft.city
                    )}&format=${encodeURIComponent(
                      matchDraft.preferredFormat
                    )}&skill=${encodeURIComponent(matchDraft.skillLevel)}`
                  )
                }
              >
                Preview in Find Matches
              </button>
            </div>
          </div>
        )}

        {/* D. PRIVACY */}
        {activeCategory === 'privacy' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Privacy</h2>
            <p className="settings-panel-subtitle">
              All privacy settings below are enforced directly on the backend public profile endpoint.
            </p>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Profile Visibility</h3>
              <div className="settings-choice-grid-3">
                {[
                  {
                    id: 'public',
                    label: 'Public',
                    desc: 'Anyone viewing a match link can inspect your player profile.',
                  },
                  {
                    id: 'players',
                    label: 'MatchDay Players',
                    desc: 'Only signed-in MatchDay players can view your profile.',
                  },
                  {
                    id: 'private',
                    label: 'Private',
                    desc: 'Only you can view your profile page; other viewers receive 403.',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`settings-choice-card ${
                      privacyDraft.profileVisibility === opt.id ? 'is-selected' : ''
                    }`}
                    onClick={() =>
                      setPrivacyDraft((p) => ({ ...p, profileVisibility: opt.id }))
                    }
                  >
                    <span className="settings-choice-title">{opt.label}</span>
                    <span className="settings-choice-desc">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Profile Information &amp; Activity Visibility</h3>
              <ToggleRow
                id="priv-bio-city"
                title="Show City & Bio on Public Profile"
                description="Allow other viewers to see your home city and player bio on /players/:id."
                checked={privacyDraft.showLocationAndBio}
                onChange={(val) => setPrivacyDraft((p) => ({ ...p, showLocationAndBio: val }))}
              />
              <ToggleRow
                id="priv-match-stats"
                title="Show Match Statistics on Public Profile"
                description="Display your Matches Played and Matches Organized counters to other players."
                checked={privacyDraft.showMatchStats}
                onChange={(val) => setPrivacyDraft((p) => ({ ...p, showMatchStats: val }))}
              />
            </div>

            <div className="settings-note-box">
              <strong>Match Roster Visibility:</strong> When you host or join a match, your display name
              and position still appear inside that match&apos;s squad lineup so teammates know who is playing.
            </div>

            <div className="settings-panel-footer">
              <button
                type="button"
                className="btn-submit-match"
                disabled={Boolean(savingSection)}
                onClick={() =>
                  savePreferenceSection(
                    'privacy',
                    { privacy: privacyDraft },
                    'Privacy settings saved and enforced.'
                  )
                }
              >
                <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
                <span>{savingSection === 'privacy' ? 'Saving...' : 'Save Privacy Settings'}</span>
              </button>
            </div>
          </div>
        )}

        {/* E. SECURITY */}
        {activeCategory === 'security' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Security</h2>
            <p className="settings-panel-subtitle">
              Manage your account password, active JWT sessions, and remote session revocation.
            </p>

            <form onSubmit={handlePasswordSubmit} className="settings-group-block">
              <h3 className="settings-group-heading">
                {hasLocalPassword ? 'Change Password' : 'Set Account Password'}
              </h3>
              {!hasLocalPassword && (
                <p className="settings-panel-subtitle" style={{ marginBottom: '12px' }}>
                  You signed up with Google. Optionally add a password so you can also sign in with email and password.
                </p>
              )}
              {hasLocalPassword && (
                <div className="form-field-group">
                  <label className="form-label" htmlFor="sec-current-pw">
                    Current Password
                  </label>
                  <input
                    id="sec-current-pw"
                    type="password"
                    className="form-input"
                    value={pwForm.currentPassword}
                    onChange={(e) =>
                      setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
                    }
                    autoComplete="current-password"
                  />
                </div>
              )}

              <div className="form-grid-2">
                <div className="form-field-group">
                  <label className="form-label" htmlFor="sec-new-pw">
                    New Password (min 6 chars)
                  </label>
                  <input
                    id="sec-new-pw"
                    type="password"
                    className="form-input"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                    autoComplete="new-password"
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-label" htmlFor="sec-confirm-pw">
                    Confirm New Password
                  </label>
                  <input
                    id="sec-confirm-pw"
                    type="password"
                    className="form-input"
                    value={pwForm.confirmPassword}
                    onChange={(e) =>
                      setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))
                    }
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-submit-match"
                disabled={Boolean(savingSection)}
              >
                <CIcon icon={cilLockLocked} style={{ width: '15px', height: '15px' }} />
                <span>
                  {savingSection === 'security-password'
                    ? 'Updating Password...'
                    : hasLocalPassword
                      ? 'Update Password'
                      : 'Set Password'}
                </span>
              </button>
            </form>

            <div className="settings-group-block">
              <h3 className="settings-group-heading">Active Sessions &amp; Authentication</h3>
              <div className="profile-info-list" style={{ marginBottom: '14px' }}>
                <div className="profile-info-row">
                  <span className="profile-info-label">Current Session</span>
                  <span className="profile-info-value">Persistent HttpOnly Cookie &amp; JWT</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Password Authentication</span>
                  <span className="profile-info-value">
                    {hasLocalPassword ? 'Enabled (bcrypt salted hash)' : 'Not configured yet'}
                  </span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Google Sign-In</span>
                  <span className="profile-info-value">
                    {user?.googleLinked ? 'Connected' : 'Not connected'}
                  </span>
                </div>
              </div>

              {!user?.googleLinked ? (
                <div style={{ marginBottom: '16px', maxWidth: '380px' }}>
                  <GoogleAuthButton
                    mode="link"
                    disabled={Boolean(savingSection)}
                    onCredential={async (credential) => {
                      setSavingSection('security-link-google')
                      try {
                        const res = await linkGoogleAccount(credential)
                        notifyResult('success', res?.message || 'Google account linked successfully.')
                      } catch (err) {
                        notifyResult('error', err?.message || 'Unable to link Google account.')
                      } finally {
                        setSavingSection('')
                      }
                    }}
                    onError={(msg) => notifyResult('error', msg)}
                  />
                </div>
              ) : (
                <div style={{ marginBottom: '16px' }}>
                  {!hasLocalPassword && (
                    <p className="form-hint" style={{ marginBottom: '8px' }}>
                      Set a password above before disconnecting Google so you do not get locked out of your account.
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn-modal-cancel profile-action-link"
                    disabled={Boolean(savingSection) || !hasLocalPassword}
                    onClick={async () => {
                      setSavingSection('security-unlink-google')
                      try {
                        const res = await unlinkGoogleAccount()
                        notifyResult(
                          'success',
                          res?.message || 'Google account disconnected successfully.'
                        )
                      } catch (err) {
                        notifyResult(
                          'error',
                          err?.message || 'Unable to disconnect Google account.'
                        )
                      } finally {
                        setSavingSection('')
                      }
                    }}
                  >
                    <span>
                      {savingSection === 'security-unlink-google'
                        ? 'Disconnecting...'
                        : 'Disconnect Google'}
                    </span>
                  </button>
                </div>
              )}

              <div className="settings-panel-footer-row">
                <button
                  type="button"
                  className="btn-modal-cancel profile-action-link"
                  onClick={async () => {
                    await logout()
                    navigate('/login')
                  }}
                >
                  <CIcon icon={cilAccountLogout} style={{ width: '14px', height: '14px' }} />
                  <span>Logout This Device</span>
                </button>

                <button
                  type="button"
                  className="btn-modal-delete-match profile-action-link"
                  disabled={Boolean(savingSection)}
                  onClick={handleLogoutAll}
                >
                  <CIcon icon={cilShieldAlt} style={{ width: '14px', height: '14px' }} />
                  <span>
                    {savingSection === 'security-logout-all'
                      ? 'Revoking Sessions...'
                      : 'Logout From All Devices'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* F. ACCOUNT MANAGEMENT */}
        {activeCategory === 'account' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Account Management</h2>
            <p className="settings-panel-subtitle">
              Inspect account identity details, manage WhatsApp coordination contact, or delete your account.
            </p>

            <div className="settings-group-block">
              <div className="profile-info-list">
                <div className="profile-info-row">
                  <span className="profile-info-label">Display Name</span>
                  <span className="profile-info-value">{user?.name || '—'}</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Username</span>
                  <span className="profile-info-value">{user?.tag || '—'}</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Registered Email</span>
                  <span className="profile-info-value">{user?.email || '—'}</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Account Created</span>
                  <span className="profile-info-value">{formattedCreatedAt}</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Account Status</span>
                  <span className="badge badge-format">Active</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveAccountPhone} className="settings-group-block">
              <h3 className="settings-group-heading">Match Coordination Contact</h3>
              <div className="form-field-group">
                <label className="form-label" htmlFor="acct-phone">
                  Phone / WhatsApp (Optional)
                </label>
                <input
                  id="acct-phone"
                  type="text"
                  className="form-input"
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="+91 98765 43210"
                  maxLength={20}
                />
                <span className="form-hint">
                  Private account contact; never exposed on public player profiles.
                </span>
              </div>

              <button
                type="submit"
                className="btn-submit-match"
                disabled={Boolean(savingSection)}
              >
                <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
                <span>
                  {savingSection === 'account-phone' ? 'Saving Contact...' : 'Save Contact'}
                </span>
              </button>
            </form>

            <form onSubmit={handleDeleteAccount} className="settings-danger-box">
              <h3 className="settings-danger-title">Delete Account</h3>
              <p className="settings-danger-desc">
                Permanently removes your MatchDay account, deletes your notifications, removes you from
                upcoming joined matches, and cancels upcoming matches you host. This cannot be undone.
              </p>

              <div className={hasLocalPassword ? 'form-grid-2' : ''}>
                <div className="form-field-group">
                  <label className="form-label" htmlFor="del-confirm">
                    Type DELETE to confirm
                  </label>
                  <input
                    id="del-confirm"
                    type="text"
                    className="form-input"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="DELETE"
                  />
                </div>

                {hasLocalPassword && (
                  <div className="form-field-group">
                    <label className="form-label" htmlFor="del-pw">
                      Current Password
                    </label>
                    <input
                      id="del-pw"
                      type="password"
                      className="form-input"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn-modal-delete-match profile-action-link"
                disabled={Boolean(savingSection)}
              >
                <CIcon icon={cilTrash} style={{ width: '14px', height: '14px' }} />
                <span>
                  {savingSection === 'account-delete'
                    ? 'Deleting Account...'
                    : 'Permanently Delete Account'}
                </span>
              </button>
            </form>
          </div>
        )}

        {/* G. LANGUAGE & REGION */}
        {activeCategory === 'region' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Language &amp; Region</h2>
            <p className="settings-panel-subtitle">
              Configure supported language, timezone, clock format, and match date formatting.
            </p>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label" htmlFor="reg-lang">
                  Application Language
                </label>
                <select id="reg-lang" className="form-select" value="en" disabled>
                  <option value="en">English (Supported)</option>
                </select>
                <span className="form-hint">
                  English is currently the only language supported by MatchDay.
                </span>
              </div>

              <div className="form-field-group">
                <label className="form-label" htmlFor="reg-tz">
                  Timezone
                </label>
                <select
                  id="reg-tz"
                  className="form-select"
                  value={regionDraft.timezone}
                  onChange={(e) => setRegionDraft((p) => ({ ...p, timezone: e.target.value }))}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field-group">
                <label className="form-label" htmlFor="reg-clock">
                  Clock Format
                </label>
                <select
                  id="reg-clock"
                  className="form-select"
                  value={regionDraft.timeFormat}
                  onChange={(e) => setRegionDraft((p) => ({ ...p, timeFormat: e.target.value }))}
                >
                  <option value="12h">12-hour (e.g. 8:00 PM)</option>
                  <option value="24h">24-hour (e.g. 20:00)</option>
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-label" htmlFor="reg-date">
                  Date Format
                </label>
                <select
                  id="reg-date"
                  className="form-select"
                  value={regionDraft.dateFormat}
                  onChange={(e) => setRegionDraft((p) => ({ ...p, dateFormat: e.target.value }))}
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 08/12/2026)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 12/08/2026)</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD (e.g. 2026-12-08)</option>
                </select>
              </div>
            </div>

            <div className="settings-panel-footer">
              <button
                type="button"
                className="btn-submit-match"
                disabled={Boolean(savingSection)}
                onClick={() =>
                  savePreferenceSection(
                    'region',
                    { general: regionDraft },
                    'Language and region preferences saved.'
                  )
                }
              >
                <CIcon icon={cilCheck} style={{ width: '16px', height: '16px' }} />
                <span>
                  {savingSection === 'region' ? 'Saving...' : 'Save Language & Region'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* H. ACCESSIBILITY */}
        {activeCategory === 'accessibility' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Accessibility</h2>
            <p className="settings-panel-subtitle">
              Improve readability, motion comfort, and keyboard focus navigation across MatchDay.
            </p>

            <div className="settings-group-block">
              <ToggleRow
                id="a11y-reduced-motion"
                title="Reduced Motion"
                description="Synchronized with Appearance settings to disable non-essential transition and hover animations."
                checked={reducedMotion}
                onChange={(val) => {
                  setReducedMotion(val, { persist: true })
                  notifyResult(
                    'success',
                    val ? 'Reduced motion enabled.' : 'Standard motion restored.'
                  )
                }}
              />
              <ToggleRow
                id="a11y-focus-rings"
                title="High-Visibility Keyboard Focus Rings"
                description="Apply thicker high-contrast outlines whenever navigating controls with Tab."
                checked={strongFocusRings}
                onChange={(val) => {
                  setStrongFocusRings(val, { persist: true })
                  notifyResult(
                    'success',
                    val
                      ? 'High-visibility focus rings enabled.'
                      : 'Default focus styling restored.'
                  )
                }}
              />
            </div>

            <div className="settings-note-box">
              <strong>Keyboard Navigation Support:</strong> Press <code>Tab</code> to move through
              controls, <code>Enter</code> or <code>Space</code> to open notifications or cards, and{' '}
              <code>Escape</code> to dismiss modals and dropdown menus.
            </div>
          </div>
        )}

        {/* I. DATA & STORAGE */}
        {activeCategory === 'data' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">Data &amp; Storage</h2>
            <p className="settings-panel-subtitle">
              Export a JSON snapshot of your account data or clear local browser cache entries.
            </p>

            <div className="settings-data-card">
              <div>
                <h3 className="settings-toggle-title">Download Personal Data</h3>
                <p className="settings-toggle-desc">
                  Fetches your live account profile, preferences, hosted/joined matches, and
                  notifications from MongoDB and downloads them as a JSON file.
                </p>
              </div>
              <button
                type="button"
                className="btn-modal-cancel profile-action-link"
                disabled={Boolean(savingSection)}
                onClick={handleDownloadPersonalData}
              >
                <CIcon icon={cilCloudDownload} style={{ width: '15px', height: '15px' }} />
                <span>{savingSection === 'data-export' ? 'Exporting...' : 'Download JSON'}</span>
              </button>
            </div>

            <div className="settings-data-card">
              <div>
                <h3 className="settings-toggle-title">Clear Cached Application Data</h3>
                <p className="settings-toggle-desc">
                  Removes local browser cache keys (such as demo calendar cache) from localStorage.
                  Does not sign you out or delete any data stored in MongoDB.
                </p>
              </div>
              <button
                type="button"
                className="btn-modal-cancel profile-action-link"
                onClick={handleClearLocalCache}
              >
                <CIcon icon={cilTrash} style={{ width: '15px', height: '15px' }} />
                <span>Clear Cache</span>
              </button>
            </div>
          </div>
        )}

        {/* J. ABOUT MATCHDAY */}
        {activeCategory === 'about' && (
          <div className="settings-form-card">
            <h2 className="settings-panel-title">About MatchDay</h2>
            <p className="settings-panel-subtitle">
              Platform stack, package version, and transparent policy status.
            </p>

            <div className="settings-group-block">
              <div className="profile-info-list">
                <div className="profile-info-row">
                  <span className="profile-info-label">Platform</span>
                  <span className="profile-info-value">MatchDay Football Matchmaking</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Backend API Version</span>
                  <span className="profile-info-value">matchday-server v1.0.0</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Frontend Stack</span>
                  <span className="profile-info-value">React 19 + Vite</span>
                </div>
                <div className="profile-info-row">
                  <span className="profile-info-label">Support Contact</span>
                  <span className="profile-info-value">No support email configured yet</span>
                </div>
              </div>
            </div>

            <div className="settings-note-box" style={{ marginBottom: '12px' }}>
              <strong>Privacy Policy Status:</strong> A formal published Privacy Policy document is
              not yet attached to this build. In the current application, passwords are hashed with
              bcrypt, private fields (email, phone, password hashes) are stripped from public match and
              profile APIs, and you can export or permanently delete your account under Data &amp;
              Account Management.
            </div>

            <div className="settings-note-box">
              <strong>Terms &amp; Conditions Status:</strong> Formal Terms &amp; Conditions are not
              yet published for this build. Match participation, hosting, and cancellations operate on
              an honor-based casual friendly turf system.
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

const Settings = () => {
  const { user } = useAuth()

  return (
    <div className="app-page-container">
      <div className="page-header-row">
        <div>
          <h1 className="page-main-title">Settings</h1>
          <p className="page-main-subtitle">
            Manage notifications, appearance, match defaults, privacy, security, and account data.
          </p>
        </div>
      </div>

      <SettingsCenterContent
        key={user?.id || 'guest'}
        user={user}
      />
    </div>
  )
}

export default Settings
