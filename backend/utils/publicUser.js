const { buildSafePreferences, buildSafeAvailability, VALID_FEET } = require('./userPreferences')

// Explicit public projection whitelist so private fields (email, phone, passwordHash, notifications, weekendAlerts, tokenVersion) are never exposed
const PUBLIC_PROFILE_FIELDS =
  'name tag avatar city preferredPosition skillLevel preferredFoot bio availability matchesPlayed matchesOrganized createdAt preferences.privacy preferences.matchPreferences'

const sanitizePublicUser = (
  user,
  { isOwner = false, followersCount = undefined, followingCount = undefined, isFollowing = undefined } = {}
) => {
  const safePrefs = buildSafePreferences(user)
  const privacy = safePrefs.privacy
  const showLocationAndBio = isOwner || privacy.showLocationAndBio
  const showMatchStats = isOwner || privacy.showMatchStats
  const safeAvailability = buildSafeAvailability(user)

  const sanitized = {
    id: String(user._id || user.id),
    name: user.name,
    tag: user.tag,
    avatar: user.avatar || '/avatar.svg',
    city: showLocationAndBio ? user.city : null,
    preferredPosition: user.preferredPosition,
    skillLevel: user.skillLevel,
    preferredFormat: safePrefs.matchPreferences.preferredFormat,
    preferredFoot: VALID_FEET.includes(user.preferredFoot) ? user.preferredFoot : 'Unspecified',
    bio: showLocationAndBio ? user.bio || '' : null,
    availability: {
      status: safeAvailability.status,
      preferredDays: safeAvailability.preferredDays,
      preferredPosition: safeAvailability.preferredPosition,
      preferredCity: showLocationAndBio ? safeAvailability.preferredCity : null,
      preferredFormat: safeAvailability.preferredFormat,
      updatedAt: safeAvailability.updatedAt,
    },
    matchesPlayed: showMatchStats ? (user.matchesPlayed ?? 0) : null,
    matchesOrganized: showMatchStats ? (user.matchesOrganized ?? 0) : null,
    createdAt: user.createdAt || null,
    privacyApplied: {
      profileVisibility: privacy.profileVisibility,
      locationAndBioHidden: !showLocationAndBio,
      statsHidden: !showMatchStats,
    },
  }

  if (followersCount !== undefined) {
    sanitized.followersCount = followersCount
  }
  if (followingCount !== undefined) {
    sanitized.followingCount = followingCount
  }
  if (isFollowing !== undefined) {
    sanitized.isFollowing = Boolean(isFollowing)
  }

  return sanitized
}

module.exports = {
  PUBLIC_PROFILE_FIELDS,
  sanitizePublicUser,
}
