const VALID_CITIES = ['Thane', 'Mumbai', 'Navi Mumbai']
const VALID_POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const VALID_SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const VALID_FORMATS = ['5v5', '7v7', '11v11']
const VALID_THEMES = ['light', 'dark', 'system']
const VALID_VISIBILITIES = ['public', 'players', 'private']
const VALID_TIME_FORMATS = ['12h', '24h']

const buildSafePreferences = (user = {}) => {
  const raw = user?.preferences && typeof user.preferences === 'object' ? user.preferences : {}
  const notif = raw.notifications && typeof raw.notifications === 'object' ? raw.notifications : {}
  const appearance = raw.appearance && typeof raw.appearance === 'object' ? raw.appearance : {}
  const privacy = raw.privacy && typeof raw.privacy === 'object' ? raw.privacy : {}
  const matchPrefs =
    raw.matchPreferences && typeof raw.matchPreferences === 'object' ? raw.matchPreferences : {}
  const general = raw.general && typeof raw.general === 'object' ? raw.general : {}

  const masterEnabled =
    notif.enabled !== undefined
      ? Boolean(notif.enabled)
      : user?.notifications !== undefined
        ? Boolean(user.notifications)
        : true

  return {
    notifications: {
      enabled: masterEnabled,
      matchJoined: notif.matchJoined !== undefined ? Boolean(notif.matchJoined) : true,
      matchLeft: notif.matchLeft !== undefined ? Boolean(notif.matchLeft) : true,
      matchUpdated: notif.matchUpdated !== undefined ? Boolean(notif.matchUpdated) : true,
      matchCancelled: notif.matchCancelled !== undefined ? Boolean(notif.matchCancelled) : true,
      joinSuccess: notif.joinSuccess !== undefined ? Boolean(notif.joinSuccess) : true,
      badge: notif.badge !== undefined ? Boolean(notif.badge) : true,
      sound: notif.sound !== undefined ? Boolean(notif.sound) : false,
    },
    appearance: {
      theme: VALID_THEMES.includes(appearance.theme) ? appearance.theme : 'light',
    },
    privacy: {
      profileVisibility: VALID_VISIBILITIES.includes(privacy.profileVisibility)
        ? privacy.profileVisibility
        : 'public',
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
    },
    general: {
      language: 'en',
      timeFormat: VALID_TIME_FORMATS.includes(general.timeFormat) ? general.timeFormat : '12h',
    },
  }
}

module.exports = {
  VALID_CITIES,
  VALID_POSITIONS,
  VALID_SKILLS,
  VALID_FORMATS,
  VALID_THEMES,
  VALID_VISIBILITIES,
  VALID_TIME_FORMATS,
  buildSafePreferences,
}
