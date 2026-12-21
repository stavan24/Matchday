const VALID_LOCATIONS = ['Thane', 'Mumbai', 'Navi Mumbai']
const VALID_FORMATS = ['5v5', '7v7', '11v11']
const VALID_SKILLS = ['Beginner', 'Intermediate', 'Advanced']
const VALID_POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper']
const VALID_STATUSES = ['upcoming', 'ongoing', 'completed', 'cancelled', 'past']
const VALID_TIME_RANGES = ['morning', 'afternoon', 'evening', 'night']
const MATCH_TIMEZONE = 'Asia/Kolkata'
const EARTH_RADIUS_KM = 6371

// Explicit sort whitelist prevents arbitrary field sorting from user input
const SORT_SPEC_MAP = {
  soonest: { kickoffAt: 1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
  slots: { availableSlots: -1, kickoffAt: 1, _id: 1 },
  nearest: 'nearest',
}

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const parseStrictDateYmd = (value) => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null
  const [year, month, day] = trimmed.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null
  }
  return parsed
}

const startOfDay = (baseDate, offsetDays = 0) => {
  const d = new Date(baseDate)
  d.setDate(d.getDate() + offsetDays)
  d.setHours(0, 0, 0, 0)
  return d
}

const endOfDay = (baseDate, offsetDays = 0) => {
  const d = new Date(baseDate)
  d.setDate(d.getDate() + offsetDays)
  d.setHours(23, 59, 59, 999)
  return d
}

const buildKickoffRange = (dateFilter) => {
  const normalized = String(dateFilter).trim()
  const now = new Date()

  if (normalized === 'Today') {
    return { $gte: startOfDay(now, 0), $lte: endOfDay(now, 0) }
  }
  if (normalized === 'Tomorrow') {
    return { $gte: startOfDay(now, 1), $lte: endOfDay(now, 1) }
  }
  if (normalized === 'This Weekend') {
    const day = now.getDay()
    if (day === 0) return { $gte: startOfDay(now, 0), $lte: endOfDay(now, 0) }
    if (day === 6) return { $gte: startOfDay(now, 0), $lte: endOfDay(now, 1) }
    const daysUntilSaturday = 6 - day
    return {
      $gte: startOfDay(now, daysUntilSaturday),
      $lte: endOfDay(now, daysUntilSaturday + 1),
    }
  }
  if (normalized === 'Next 7 Days') {
    return { $gte: startOfDay(now, 0), $lte: endOfDay(now, 6) }
  }

  const parsed = parseStrictDateYmd(normalized)
  if (parsed) {
    return { $gte: startOfDay(parsed, 0), $lte: endOfDay(parsed, 0) }
  }

  return null
}

const buildTimeRangeExpr = (timeRange) => {
  if (!timeRange || timeRange === 'All') return null
  const hourExpr = { $hour: { date: '$kickoffAt', timezone: MATCH_TIMEZONE } }

  if (timeRange === 'morning') {
    return { $and: [{ $gte: [hourExpr, 5] }, { $lt: [hourExpr, 12] }] }
  }
  if (timeRange === 'afternoon') {
    return { $and: [{ $gte: [hourExpr, 12] }, { $lt: [hourExpr, 17] }] }
  }
  if (timeRange === 'evening') {
    return { $and: [{ $gte: [hourExpr, 17] }, { $lt: [hourExpr, 21] }] }
  }
  if (timeRange === 'night') {
    return { $or: [{ $gte: [hourExpr, 21] }, { $lt: [hourExpr, 5] }] }
  }
  return null
}

const parseCoordinatePair = (latRaw, lngRaw) => {
  const hasLat = latRaw !== undefined && latRaw !== null && String(latRaw).trim() !== ''
  const hasLng = lngRaw !== undefined && lngRaw !== null && String(lngRaw).trim() !== ''

  if (!hasLat && !hasLng) return { provided: false }
  if (hasLat !== hasLng) {
    return { error: 'Both latitude (lat) and longitude (lng) are required together.' }
  }

  const lat = Number(latRaw)
  const lng = Number(lngRaw)
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { error: 'Latitude (lat) must be a valid number between -90 and 90.' }
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    return { error: 'Longitude (lng) must be a valid number between -180 and 180.' }
  }

  return { provided: true, lat, lng }
}

const parseRadiusKm = (radiusRaw, defaultRadius = null) => {
  if (radiusRaw === undefined || radiusRaw === null || String(radiusRaw).trim() === '') {
    return { radiusKm: defaultRadius }
  }
  const parsed = Number(radiusRaw)
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 200) {
    return { error: 'radiusKm must be a number between 1 and 200 km.' }
  }
  return { radiusKm: parsed }
}

const parseIncomingCoordinates = (rawCoords) => {
  if (rawCoords === undefined) return { provided: false }
  if (rawCoords === null || rawCoords === '') return { provided: true, clear: true }

  let lat
  let lng

  if (Array.isArray(rawCoords) && rawCoords.length === 2) {
    ;[lng, lat] = rawCoords.map(Number)
  } else if (typeof rawCoords === 'object') {
    if (Array.isArray(rawCoords.coordinates) && rawCoords.coordinates.length === 2) {
      ;[lng, lat] = rawCoords.coordinates.map(Number)
    } else if (rawCoords.lat !== undefined || rawCoords.lng !== undefined) {
      lat = Number(rawCoords.lat)
      lng = Number(rawCoords.lng)
    }
  }

  if (
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180
  ) {
    return { error: 'Invalid match coordinates. Provide valid latitude [-90..90] and longitude [-180..180].' }
  }

  return {
    provided: true,
    geoJson: {
      type: 'Point',
      coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
    },
  }
}

const parseOpenPositions = (rawPositions) => {
  if (rawPositions === undefined) return { provided: false }
  if (rawPositions === null) return { provided: true, value: [] }
  if (!Array.isArray(rawPositions)) {
    return { error: 'openPositions must be an array of football positions.' }
  }
  const normalized = [...new Set(rawPositions.map((p) => String(p).trim()).filter(Boolean))]
  const invalid = normalized.filter((p) => !VALID_POSITIONS.includes(p))
  if (invalid.length > 0) {
    return {
      error: `Invalid open position(s): ${invalid.join(', ')}. Allowed: ${VALID_POSITIONS.join(', ')}.`,
    }
  }
  return { provided: true, value: normalized }
}

const toRadians = (deg) => (deg * Math.PI) / 180

const calculateHaversineKm = (lat1, lng1, lat2, lng2) => {
  const dLat = toRadians(lat2 - lat1)
  const dLng = toRadians(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10
}

const computeMatchDistanceKm = (matchObj, userCoords) => {
  if (!userCoords?.provided) return null
  const coords = matchObj?.coordinates?.coordinates
  if (!Array.isArray(coords) || coords.length !== 2) return null
  const [mLng, mLat] = coords
  if (!Number.isFinite(mLat) || !Number.isFinite(mLng)) return null
  return calculateHaversineKm(userCoords.lat, userCoords.lng, mLat, mLng)
}

const buildDiscoveryFilter = (queryParams = {}, now = new Date()) => {
  const {
    location,
    date,
    dateFrom,
    dateTo,
    timeRange,
    format,
    skill,
    position,
    status,
    availableOnly,
    minSlots,
    q,
    search,
    sort = 'soonest',
    lat,
    lng,
    radiusKm,
    page,
    limit,
  } = queryParams

  const query = {}
  const andConditions = []
  const validationErrors = []

  if (location && location !== 'All') {
    if (typeof location !== 'string' || !VALID_LOCATIONS.includes(location)) {
      validationErrors.push(`Invalid location "${location}". Allowed: ${VALID_LOCATIONS.join(', ')}`)
    } else {
      query.location = location
    }
  }

  if (format && format !== 'All') {
    if (typeof format !== 'string' || !VALID_FORMATS.includes(format)) {
      validationErrors.push(`Invalid format "${format}". Allowed: ${VALID_FORMATS.join(', ')}`)
    } else {
      query.format = format
    }
  }

  if (skill && skill !== 'All') {
    if (typeof skill !== 'string' || !VALID_SKILLS.includes(skill)) {
      validationErrors.push(`Invalid skill "${skill}". Allowed: ${VALID_SKILLS.join(', ')}`)
    } else {
      query.skill = skill
    }
  }

  if (position && position !== 'All') {
    if (typeof position !== 'string' || !VALID_POSITIONS.includes(position)) {
      validationErrors.push(
        `Invalid position "${position}". Allowed: ${VALID_POSITIONS.join(', ')}`
      )
    } else {
      // Match squads explicitly requesting this position OR squads open to all where the role isn't covered yet
      andConditions.push({
        $or: [
          { openPositions: position },
          {
            $and: [
              { $or: [{ openPositions: { $size: 0 } }, { openPositions: { $exists: false } }] },
              { players: { $not: { $elemMatch: { position } } } },
            ],
          },
        ],
      })
    }
  }

  if (status && status !== 'All') {
    if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
      validationErrors.push(`Invalid status "${status}". Allowed: ${VALID_STATUSES.join(', ')}`)
    } else if (status === 'upcoming') {
      andConditions.push({ status: 'upcoming', kickoffAt: { $gt: now } })
    } else if (status === 'past') {
      andConditions.push({
        $or: [{ status: 'past' }, { status: 'upcoming', kickoffAt: { $lte: now } }],
      })
    } else {
      andConditions.push({ status })
    }
  }

  if (date && date !== 'All') {
    const range = buildKickoffRange(date)
    if (!range) {
      validationErrors.push(
        `Invalid date filter "${date}". Use Today, Tomorrow, This Weekend, Next 7 Days, All, or YYYY-MM-DD.`
      )
    } else {
      andConditions.push({ kickoffAt: range })
    }
  }

  if (dateFrom !== undefined && dateFrom !== '') {
    const fromParsed = parseStrictDateYmd(String(dateFrom))
    if (!fromParsed) {
      validationErrors.push('Invalid dateFrom parameter. Use YYYY-MM-DD format.')
    } else {
      andConditions.push({ kickoffAt: { $gte: startOfDay(fromParsed, 0) } })
    }
  }

  if (dateTo !== undefined && dateTo !== '') {
    const toParsed = parseStrictDateYmd(String(dateTo))
    if (!toParsed) {
      validationErrors.push('Invalid dateTo parameter. Use YYYY-MM-DD format.')
    } else {
      andConditions.push({ kickoffAt: { $lte: endOfDay(toParsed, 0) } })
    }
  }

  if (dateFrom && dateTo) {
    const fromParsed = parseStrictDateYmd(String(dateFrom))
    const toParsed = parseStrictDateYmd(String(dateTo))
    if (fromParsed && toParsed && fromParsed > toParsed) {
      validationErrors.push('dateFrom cannot be after dateTo.')
    }
  }

  if (timeRange && timeRange !== 'All') {
    if (typeof timeRange !== 'string' || !VALID_TIME_RANGES.includes(timeRange)) {
      validationErrors.push(
        `Invalid timeRange "${timeRange}". Allowed: ${VALID_TIME_RANGES.join(', ')}.`
      )
    } else {
      const expr = buildTimeRangeExpr(timeRange)
      if (expr) {
        andConditions.push({ $expr: expr })
      }
    }
  }

  const slotsNeeded = minSlots !== undefined && minSlots !== '' ? Number(minSlots) : null
  if (slotsNeeded !== null) {
    if (!Number.isInteger(slotsNeeded) || slotsNeeded < 1 || slotsNeeded > 50) {
      validationErrors.push('minSlots must be a whole number between 1 and 50.')
    } else {
      andConditions.push({ availableSlots: { $gte: slotsNeeded } })
    }
  } else if (availableOnly === 'true' || availableOnly === true || availableOnly === '1') {
    andConditions.push({ availableSlots: { $gt: 0 } })
  }

  const rawSearch = q !== undefined ? q : search
  if (rawSearch !== undefined && rawSearch !== null && String(rawSearch).trim() !== '') {
    const searchStr = String(rawSearch).trim()
    if (searchStr.length > 80) {
      validationErrors.push('Search query cannot exceed 80 characters.')
    } else {
      const pattern = new RegExp(escapeRegex(searchStr), 'i')
      andConditions.push({
        $or: [
          { title: pattern },
          { venue: pattern },
          { address: pattern },
          { location: pattern },
          { description: pattern },
        ],
      })
    }
  }

  const resolvedSort = typeof sort === 'string' && sort.trim() ? sort.trim() : 'soonest'
  if (!Object.prototype.hasOwnProperty.call(SORT_SPEC_MAP, resolvedSort)) {
    validationErrors.push(
      `Invalid sort option "${sort}". Allowed: ${Object.keys(SORT_SPEC_MAP).join(', ')}.`
    )
  }

  const coords = parseCoordinatePair(lat, lng)
  if (coords.error) {
    validationErrors.push(coords.error)
  }

  const radius = parseRadiusKm(radiusKm, null)
  if (radius.error) {
    validationErrors.push(radius.error)
  } else if (radius.radiusKm !== null && !coords.provided) {
    validationErrors.push('Coordinates (lat, lng) are required when filtering by radiusKm.')
  }

  if (resolvedSort === 'nearest' && !coords.provided && !coords.error) {
    validationErrors.push('Coordinates (lat, lng) are required for sort=nearest.')
  }

  if (coords.provided && radius.radiusKm !== null) {
    andConditions.push({
      coordinates: {
        $geoWithin: {
          $centerSphere: [[coords.lng, coords.lat], radius.radiusKm / EARTH_RADIUS_KM],
        },
      },
    })
  }

  const parsedPage = page !== undefined && page !== '' ? Number(page) : 1
  const parsedLimit = limit !== undefined && limit !== '' ? Number(limit) : 24
  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    validationErrors.push('page must be a positive whole number.')
  }
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
    validationErrors.push('limit must be a whole number between 1 and 50.')
  }

  if (andConditions.length > 0) {
    query.$and = andConditions
  }

  return {
    validationErrors,
    query,
    sortKey: resolvedSort,
    sortSpec: SORT_SPEC_MAP[resolvedSort] || SORT_SPEC_MAP.soonest,
    coords,
    radiusKm: radius.radiusKm,
    page: Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1,
    limit:
      Number.isInteger(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 50 ? parsedLimit : 24,
  }
}

/**
 * Transparent deterministic scoring algorithm for upcoming open matches.
 * Explanations stay clear and factual (never claims certainty or labels a match "perfect").
 */
const scoreMatchForUser = (matchObj, userProfile = {}, userCoords = null, now = new Date()) => {
  if (!matchObj || matchObj.status !== 'upcoming') {
    return { eligible: false, score: 0, reasons: [], distanceKm: null }
  }
  if (!matchObj.kickoffAt || new Date(matchObj.kickoffAt) <= now) {
    return { eligible: false, score: 0, reasons: [], distanceKm: null }
  }
  if ((matchObj.availableSlots ?? 0) <= 0) {
    return { eligible: false, score: 0, reasons: [], distanceKm: null }
  }

  const userCity = userProfile.city || ''
  const preferredPosition = userProfile.preferredPosition || ''
  const preferredSkill = userProfile.skillLevel || ''
  const preferredFormat = userProfile.preferredFormat || ''

  let score = 0
  const reasons = []

  const distanceKm = computeMatchDistanceKm(matchObj, userCoords)
  if (distanceKm !== null) {
    if (distanceKm <= 10) {
      score += 35
      reasons.push('Nearby')
    } else if (distanceKm <= 25) {
      score += 22
      reasons.push('Nearby')
    }
  } else if (userCity && matchObj.location === userCity) {
    score += 25
    reasons.push('In your city')
  }

  if (preferredSkill && matchObj.skill === preferredSkill) {
    score += 25
    reasons.push('Matches skill level')
  }

  if (preferredPosition) {
    const openPositions = Array.isArray(matchObj.openPositions) ? matchObj.openPositions : []
    const players = Array.isArray(matchObj.players) ? matchObj.players : []
    if (openPositions.includes(preferredPosition)) {
      score += 20
      reasons.push('Preferred position')
    } else if (
      openPositions.length === 0 &&
      !players.some((p) => p?.position === preferredPosition)
    ) {
      score += 15
      reasons.push('Preferred position')
    }
  }

  if (preferredFormat && matchObj.format === preferredFormat) {
    score += 15
    reasons.push('Preferred format')
  }

  const hoursUntilKickoff = (new Date(matchObj.kickoffAt).getTime() - now.getTime()) / (1000 * 60 * 60)
  if (hoursUntilKickoff > 0 && hoursUntilKickoff <= 72) {
    score += 10
    reasons.push('Upcoming soon')
  }

  if ((matchObj.availableSlots ?? 0) >= 2) {
    score += 8
    reasons.push('Open spots')
  }

  return {
    eligible: true,
    score,
    reasons: reasons.slice(0, 3),
    distanceKm,
  }
}

module.exports = {
  VALID_LOCATIONS,
  VALID_FORMATS,
  VALID_SKILLS,
  VALID_POSITIONS,
  VALID_STATUSES,
  VALID_TIME_RANGES,
  SORT_SPEC_MAP,
  escapeRegex,
  parseStrictDateYmd,
  buildKickoffRange,
  buildTimeRangeExpr,
  parseCoordinatePair,
  parseRadiusKm,
  parseIncomingCoordinates,
  parseOpenPositions,
  calculateHaversineKm,
  computeMatchDistanceKm,
  buildDiscoveryFilter,
  scoreMatchForUser,
}
