const isSameLocalDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

export const formatKickoffDateLabel = (
  kickoffAt,
  fallbackDate = 'Date TBD',
  formatOptions = {}
) => {
  if (!kickoffAt) return fallbackDate

  const kickoffDate = new Date(kickoffAt)
  if (Number.isNaN(kickoffDate.getTime())) return fallbackDate

  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)

  if (isSameLocalDay(kickoffDate, now)) return 'Today'
  if (isSameLocalDay(kickoffDate, tomorrow)) return 'Tomorrow'

  const { dateFormat = 'DD/MM/YYYY', timezone } = formatOptions || {}

  if (dateFormat === 'YYYY-MM-DD' || dateFormat === 'MM/DD/YYYY' || dateFormat === 'DD/MM/YYYY') {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        ...(timezone ? { timeZone: timezone } : {}),
      }).formatToParts(kickoffDate)
      const day = parts.find((p) => p.type === 'day')?.value
      const month = parts.find((p) => p.type === 'month')?.value
      const year = parts.find((p) => p.type === 'year')?.value
      if (day && month && year) {
        if (dateFormat === 'YYYY-MM-DD') return `${year}-${month}-${day}`
        if (dateFormat === 'MM/DD/YYYY') return `${month}/${day}/${year}`
      }
    } catch {
      // Fallback to default short format
    }
  }

  return kickoffDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(timezone ? { timeZone: timezone } : {}),
  })
}

export const formatKickoffTimeLabel = (
  kickoffAt,
  explicitTime = '',
  formatOptions = {}
) => {
  const { timeFormat = '12h', timezone } = formatOptions || {}

  if (timeFormat !== '24h' && explicitTime && String(explicitTime).trim()) {
    return String(explicitTime).trim()
  }

  if (!kickoffAt) return explicitTime ? String(explicitTime).trim() : 'Time TBD'

  const kickoffDate = new Date(kickoffAt)
  if (Number.isNaN(kickoffDate.getTime())) {
    return explicitTime ? String(explicitTime).trim() : 'Time TBD'
  }

  try {
    return kickoffDate.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat !== '24h',
      ...(timezone ? { timeZone: timezone } : {}),
    })
  } catch {
    return kickoffDate.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: timeFormat !== '24h',
    })
  }
}

export const normalizeOrganizer = (rawMatch) => {
  const populated =
    rawMatch?.organizerId && typeof rawMatch.organizerId === 'object'
      ? rawMatch.organizerId
      : null

  const organizerId = populated
    ? populated.id || populated._id || ''
    : rawMatch?.organizerId || ''

  const snapshot = rawMatch?.organizer || {}

  return {
    id: organizerId,
    name: populated?.name || snapshot.name || 'Match Host',
    tag: populated?.tag || '',
    avatar: populated?.avatar || snapshot.avatar || '/avatar.svg',
    rating: snapshot.rating ?? 5.0,
    matchesHosted: populated?.matchesOrganized ?? snapshot.matchesHosted ?? 0,
    role: snapshot.role || 'Host & Organizer',
  }
}

export const normalizePlayers = (rawPlayers) => {
  if (!Array.isArray(rawPlayers)) return []

  return rawPlayers.map((player, idx) => {
    const populatedUser =
      player?.userId && typeof player.userId === 'object' ? player.userId : null

    const userId = populatedUser
      ? populatedUser.id || populatedUser._id || ''
      : player?.userId || ''

    return {
      id: player?.id || player?._id || userId || `player_${idx}`,
      userId,
      name: populatedUser?.name || player?.name || 'Player',
      tag: populatedUser?.tag || '',
      avatar: populatedUser?.avatar || '/avatar.svg',
      position: player?.position || populatedUser?.preferredPosition || 'Player',
      number: player?.number ?? idx + 1,
      joinedAt: player?.joinedAt || null,
    }
  })
}

export const normalizeMatch = (rawMatch, currentUserId = '', formatOptions = {}) => {
  if (!rawMatch || typeof rawMatch !== 'object') return null

  const id = rawMatch.id || rawMatch._id || ''
  const players = normalizePlayers(rawMatch.players)

  const parsedCapacity = Number(rawMatch.totalCapacity)
  const totalCapacity = Number.isFinite(parsedCapacity) && parsedCapacity > 0 ? parsedCapacity : 10

  const parsedRegistered = Number(rawMatch.registeredPlayers)
  const registeredPlayers = Number.isFinite(parsedRegistered)
    ? Math.max(0, parsedRegistered)
    : players.length

  const parsedAvailable = Number(rawMatch.availableSlots)
  const availableSlots = Number.isFinite(parsedAvailable)
    ? Math.max(0, parsedAvailable)
    : Math.max(0, totalCapacity - registeredPlayers)

  const normalizedOrganizerId =
    rawMatch.organizerId && typeof rawMatch.organizerId === 'object'
      ? rawMatch.organizerId.id || rawMatch.organizerId._id || ''
      : rawMatch.organizerId || ''

  const normalizedCurrentUserId = currentUserId ? String(currentUserId) : ''
  const isOrganized = Boolean(
    normalizedCurrentUserId &&
      normalizedOrganizerId &&
      String(normalizedOrganizerId) === normalizedCurrentUserId
  )
  const isJoined = Boolean(
    normalizedCurrentUserId &&
      players.some((player) => player.userId && String(player.userId) === normalizedCurrentUserId)
  )

  const rawStatus = rawMatch.status || 'upcoming'
  const isExpiredUpcoming =
    rawStatus === 'upcoming' &&
    rawMatch.kickoffAt &&
    new Date(rawMatch.kickoffAt) <= new Date()
  const effectiveStatus = isExpiredUpcoming ? 'past' : rawStatus

  return {
    id,
    title: rawMatch.title || 'Untitled Match',
    venue: rawMatch.venue || 'Venue TBD',
    address: rawMatch.address || '',
    location: rawMatch.location || 'Thane',
    kickoffAt: rawMatch.kickoffAt || null,
    date: formatKickoffDateLabel(rawMatch.kickoffAt, rawMatch.date, formatOptions),
    time: formatKickoffTimeLabel(rawMatch.kickoffAt, rawMatch.time, formatOptions),
    duration: rawMatch.duration || '90 mins',
    format: rawMatch.format || '5v5',
    skill: rawMatch.skill || 'Intermediate',
    description: rawMatch.description || '',
    instructions: rawMatch.instructions || '',
    rules: rawMatch.rules || '',
    amenities: Array.isArray(rawMatch.amenities) ? rawMatch.amenities : [],
    totalCapacity,
    registeredPlayers,
    availableSlots,
    fee: rawMatch.fee || (rawMatch.priceValue === 0 ? 'Free' : `₹${rawMatch.priceValue ?? 0} / player`),
    priceValue: Number.isFinite(Number(rawMatch.priceValue)) ? Number(rawMatch.priceValue) : 0,
    organizerId: normalizedOrganizerId,
    organizer: normalizeOrganizer(rawMatch),
    players,
    status: effectiveStatus,
    openPositions: Array.isArray(rawMatch.openPositions) ? rawMatch.openPositions : [],
    distanceKm:
      typeof rawMatch.distanceKm === 'number' && Number.isFinite(rawMatch.distanceKm)
        ? rawMatch.distanceKm
        : null,
    recommendationScore:
      typeof rawMatch.recommendationScore === 'number' ? rawMatch.recommendationScore : null,
    recommendationReasons: Array.isArray(rawMatch.recommendationReasons)
      ? rawMatch.recommendationReasons
      : [],
    hasCoordinates:
      Array.isArray(rawMatch.coordinates?.coordinates) &&
      rawMatch.coordinates.coordinates.length === 2,
    isJoined,
    isOrganized,
    isFromApi: true,
  }
}

export const normalizeMatches = (rawMatches, currentUserId = '', formatOptions = {}) => {
  if (!Array.isArray(rawMatches)) return []
  return rawMatches
    .map((item) => normalizeMatch(item, currentUserId, formatOptions))
    .filter(Boolean)
}

const parseStartTimeParts = (timeSlot) => {
  if (typeof timeSlot !== 'string' || !timeSlot.trim()) return null
  const firstSegment = timeSlot.split('-')[0].trim()

  // Match 12-hour format: e.g. "8:00 PM", "8 PM", "7:30am"
  const match12 = firstSegment.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i)
  if (match12) {
    let hours = parseInt(match12[1], 10)
    const minutes = match12[2] ? parseInt(match12[2], 10) : 0
    const meridiem = match12[3].toUpperCase()
    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null
    if (meridiem === 'PM' && hours !== 12) hours += 12
    if (meridiem === 'AM' && hours === 12) hours = 0
    return { hours, minutes }
  }

  // Match 24-hour format: e.g. "20:00" or "07:30"
  const match24 = firstSegment.match(/^([01]?\d|2[0-3]):([0-5]\d)$/)
  if (match24) {
    return {
      hours: parseInt(match24[1], 10),
      minutes: parseInt(match24[2], 10),
    }
  }

  return null
}

/**
 * Converts frontend date selector ('Today', 'Tomorrow', 'This Weekend', or YYYY-MM-DD)
 * and time slot string (e.g. '8:00 PM - 9:30 PM') into a Date object for backend kickoffAt.
 */
export const buildKickoffAtFromForm = (dateOption, timeSlot) => {
  const timeParts = parseStartTimeParts(timeSlot)
  if (!timeParts) {
    return { error: 'Please enter a valid kickoff time (e.g. 8:00 PM - 9:30 PM).' }
  }

  const now = new Date()
  let target = new Date(now)
  target.setHours(timeParts.hours, timeParts.minutes, 0, 0)

  if (dateOption === 'Today') {
    if (target.getTime() <= now.getTime()) {
      return {
        error:
          'Selected kickoff time has already passed today. Choose a later time or select Tomorrow / This Weekend.',
      }
    }
    return { kickoffAt: target }
  }

  if (dateOption === 'Tomorrow') {
    target.setDate(target.getDate() + 1)
    return { kickoffAt: target }
  }

  if (dateOption === 'This Weekend') {
    const day = now.getDay()
    if (day === 0) {
      // Sunday: use today if kickoff is still ahead; otherwise next Saturday
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 6)
      }
    } else if (day === 6) {
      // Saturday: use today if ahead; otherwise Sunday (+1 day)
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1)
      }
    } else {
      target.setDate(target.getDate() + (6 - day))
    }
    return { kickoffAt: target }
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateOption || '').trim())) {
    const [year, month, day] = String(dateOption).trim().split('-').map(Number)
    target = new Date(year, month - 1, day, timeParts.hours, timeParts.minutes, 0, 0)
    if (Number.isNaN(target.getTime())) {
      return { error: 'Please select a valid match date.' }
    }
    if (target.getTime() <= now.getTime()) {
      return { error: 'Kickoff date and time must be in the future.' }
    }
    return { kickoffAt: target }
  }

  return { error: 'Please select a valid match date.' }
}
