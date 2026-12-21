const VALID_CITIES = ['Thane', 'Mumbai', 'Navi Mumbai']
const VALID_POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const VALID_SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const VALID_FORMATS = ['5v5', '7v7', '11v11']
const VALID_THEMES = ['light', 'dark', 'system']
const VALID_ACCENT_COLORS = ['forest', 'emerald', 'slate', 'pitch']
const VALID_VISIBILITIES = ['public', 'players', 'private']
const VALID_TIME_FORMATS = ['12h', '24h']
const VALID_DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']
const VALID_TIMEZONES = ['Asia/Kolkata', 'UTC', 'Europe/London', 'America/New_York']
const VALID_FEET = ['Right', 'Left', 'Both', 'Unspecified']
const VALID_AVAILABILITY_STATUSES = ['available', 'unavailable']
const VALID_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const buildSafePreferences = (user = {}) => {
  const raw = user?.preferences && typeof user.preferences === 'object' ? user.preferences : {}
  const notif = raw.notifications && typeof raw.notifications === 'object' ? raw.notifications : {}
  const appearance = raw.appearance && typeof raw.appearance === 'object' ? raw.appearance : {}
  const privacy = raw.privacy && typeof raw.privacy === 'object' ? raw.privacy : {}
  const matchPrefs =
    raw.matchPreferences && typeof raw.matchPreferences === 'object' ? raw.matchPreferences : {}
  const general = raw.general && typeof raw.general === 'object' ? raw.general : {}
  const accessibility =
    raw.accessibility && typeof raw.accessibility === 'object' ? raw.accessibility : {}

  const masterEnabled =
    notif.enabled !== undefined
      ? Boolean(notif.enabled)
      : user?.notifications !== undefined
        ? Boolean(user.notifications)
        : true

  const reducedMotion =
    accessibility.reducedMotion !== undefined
      ? Boolean(accessibility.reducedMotion)
      : appearance.reducedMotion !== undefined
        ? Boolean(appearance.reducedMotion)
        : false

  return {
    notifications: {
      enabled: masterEnabled,
      matchJoined: notif.matchJoined !== undefined ? Boolean(notif.matchJoined) : true,
      matchLeft: notif.matchLeft !== undefined ? Boolean(notif.matchLeft) : true,
      matchUpdated: notif.matchUpdated !== undefined ? Boolean(notif.matchUpdated) : true,
      matchCancelled: notif.matchCancelled !== undefined ? Boolean(notif.matchCancelled) : true,
      joinSuccess: notif.joinSuccess !== undefined ? Boolean(notif.joinSuccess) : true,
      newFollower: notif.newFollower !== undefined ? Boolean(notif.newFollower) : true,
      messageRequests: notif.messageRequests !== undefined ? Boolean(notif.messageRequests) : true,
      messageAccepted: notif.messageAccepted !== undefined ? Boolean(notif.messageAccepted) : true,
      newMessages: notif.newMessages !== undefined ? Boolean(notif.newMessages) : true,
      badge: notif.badge !== undefined ? Boolean(notif.badge) : true,
      sound: notif.sound !== undefined ? Boolean(notif.sound) : false,
    },
    appearance: {
      theme: VALID_THEMES.includes(appearance.theme) ? appearance.theme : 'light',
      accentColor: VALID_ACCENT_COLORS.includes(appearance.accentColor)
        ? appearance.accentColor
        : 'forest',
      reducedMotion,
    },
    privacy: {
      profileVisibility: VALID_VISIBILITIES.includes(privacy.profileVisibility)
        ? privacy.profileVisibility
        : 'public',
      showLocationAndBio:
        privacy.showLocationAndBio !== undefined ? Boolean(privacy.showLocationAndBio) : true,
      showMatchStats:
        privacy.showMatchStats !== undefined ? Boolean(privacy.showMatchStats) : true,
    },
    matchPreferences: {
      preferredPosition: VALID_POSITIONS.includes(matchPrefs.preferredPosition)
        ? matchPrefs.preferredPosition
        : VALID_POSITIONS.includes(user?.preferredPosition)
          ? user.preferredPosition
          : 'Midfielder',
      skillLevel: VALID_SKILLS.includes(matchPrefs.skillLevel)
        ? matchPrefs.skillLevel
        : VALID_SKILLS.includes(user?.skillLevel)
          ? user.skillLevel
          : 'Intermediate',
      preferredFormat: VALID_FORMATS.includes(matchPrefs.preferredFormat)
        ? matchPrefs.preferredFormat
        : '5v5',
      city: VALID_CITIES.includes(matchPrefs.city)
        ? matchPrefs.city
        : VALID_CITIES.includes(user?.city)
          ? user.city
          : 'Thane',
      applyDefaultFilters:
        matchPrefs.applyDefaultFilters !== undefined
          ? Boolean(matchPrefs.applyDefaultFilters)
          : false,
    },
    general: {
      language: 'en',
      timezone: VALID_TIMEZONES.includes(general.timezone) ? general.timezone : 'Asia/Kolkata',
      timeFormat: VALID_TIME_FORMATS.includes(general.timeFormat) ? general.timeFormat : '12h',
      dateFormat: VALID_DATE_FORMATS.includes(general.dateFormat)
        ? general.dateFormat
        : 'DD/MM/YYYY',
    },
    accessibility: {
      reducedMotion,
      strongFocusRings:
        accessibility.strongFocusRings !== undefined
          ? Boolean(accessibility.strongFocusRings)
          : false,
    },
  }
}

const buildSafeAvailability = (user = {}) => {
  const raw =
    user?.availability && typeof user.availability === 'object' ? user.availability : {}
  const prefs = buildSafePreferences(user).matchPreferences

  const status = VALID_AVAILABILITY_STATUSES.includes(raw.status) ? raw.status : 'available'
  const preferredDays = Array.isArray(raw.preferredDays)
    ? [...new Set(raw.preferredDays.filter((d) => VALID_WEEKDAYS.includes(d)))]
    : []

  return {
    status,
    preferredDays,
    preferredPosition: VALID_POSITIONS.includes(raw.preferredPosition)
      ? raw.preferredPosition
      : VALID_POSITIONS.includes(user?.preferredPosition)
        ? user.preferredPosition
        : prefs.preferredPosition,
    preferredCity: VALID_CITIES.includes(raw.preferredCity)
      ? raw.preferredCity
      : VALID_CITIES.includes(user?.city)
        ? user.city
        : prefs.city,
    preferredFormat: VALID_FORMATS.includes(raw.preferredFormat)
      ? raw.preferredFormat
      : prefs.preferredFormat,
    updatedAt: raw.updatedAt || null,
  }
}

module.exports = {
  VALID_CITIES,
  VALID_POSITIONS,
  VALID_SKILLS,
  VALID_FORMATS,
  VALID_THEMES,
  VALID_ACCENT_COLORS,
  VALID_VISIBILITIES,
  VALID_TIME_FORMATS,
  VALID_DATE_FORMATS,
  VALID_TIMEZONES,
  VALID_FEET,
  VALID_AVAILABILITY_STATUSES,
  VALID_WEEKDAYS,
  buildSafePreferences,
  buildSafeAvailability,
}
