const mongoose = require('mongoose')
const Conversation = require('../models/Conversation')
const MatchConversation = require('../models/MatchConversation')
const Message = require('../models/Message')
const Match = require('../models/Match')
const User = require('../models/User')
const UserBlock = require('../models/UserBlock')
const Notification = require('../models/Notification')
const { PUBLIC_PROFILE_FIELDS } = require('./publicUser')
const { buildSafePreferences } = require('./userPreferences')

const MAX_MESSAGE_LENGTH = Message.MAX_MESSAGE_LENGTH || 2000
const SAFE_CHAT_USER_FIELDS = 'name tag avatar preferredPosition skillLevel preferences.privacy'
const DISALLOWED_HTML_OR_SCRIPT_PATTERN = /<\s*\/?\s*[a-zA-Z][^>]*>|javascript\s*:/i

const createHttpError = (statusCode, error, message) => {
  const err = new Error(message)
  err.statusCode = statusCode
  err.error = error
  return err
}

const formatChatParticipant = (user) => {
  if (!user || typeof user !== 'object') return null
  return {
    id: String(user._id || user.id),
    name: user.name || 'MatchDay Player',
    tag: user.tag || '@player',
    avatar: user.avatar || '/avatar.svg',
    preferredPosition: user.preferredPosition || 'Midfielder',
    skillLevel: user.skillLevel || 'Intermediate',
  }
}

const formatMessage = (doc) => {
  if (!doc) return null
  const sender =
    doc.senderId && typeof doc.senderId === 'object' && doc.senderId.name
      ? formatChatParticipant(doc.senderId)
      : { id: String(doc.senderId), name: 'Player', tag: '@player', avatar: '/avatar.svg' }

  return {
    id: String(doc._id || doc.id),
    conversationType: doc.conversationType,
    conversationId: String(doc.conversationId),
    matchId: doc.matchId ? String(doc.matchId) : null,
    senderId: String(sender.id),
    sender,
    content: doc.content,
    readBy: Array.isArray(doc.readBy)
      ? doc.readBy.map((entry) => ({
          userId: String(entry.userId),
          readAt: entry.readAt,
        }))
      : [],
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

const readUnreadCount = (unreadCounts, userId) => {
  const key = String(userId)
  if (!unreadCounts) return 0
  if (typeof unreadCounts.get === 'function') {
    return Math.max(0, Number(unreadCounts.get(key) || 0))
  }
  return Math.max(0, Number(unreadCounts[key] || 0))
}

const validateAndSanitizeMessageContent = (rawContent) => {
  if (typeof rawContent !== 'string') {
    throw createHttpError(400, 'ValidationError', 'Message content must be a string.')
  }

  // Strip zero-width & control characters other than tabs/newlines before trimming
  // eslint-disable-next-line no-control-regex
  const cleaned = rawContent.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()

  if (!cleaned) {
    throw createHttpError(400, 'ValidationError', 'Message cannot be empty.')
  }

  if (cleaned.length > MAX_MESSAGE_LENGTH) {
    throw createHttpError(
      400,
      'ValidationError',
      `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
    )
  }

  if (DISALLOWED_HTML_OR_SCRIPT_PATTERN.test(cleaned)) {
    throw createHttpError(
      400,
      'ValidationError',
      'HTML tags and script content are not permitted in messages.'
    )
  }

  return cleaned
}

const buildMessagePreview = (content) => {
  if (!content) return ''
  return content.length > 140 ? `${content.slice(0, 137)}...` : content
}

const getBlockRelation = async (userIdA, userIdB) => {
  const docs = await UserBlock.find({
    $or: [
      { blocker: userIdA, blocked: userIdB },
      { blocker: userIdB, blocked: userIdA },
    ],
  })
    .select('blocker blocked')
    .lean()

  const blockedByMe = docs.some((d) => String(d.blocker) === String(userIdA))
  const blockedByOther = docs.some((d) => String(d.blocker) === String(userIdB))

  return {
    isBlocked: blockedByMe || blockedByOther,
    blockedByMe,
    blockedByOther,
  }
}

const buildUserBlockSets = async (userId) => {
  const docs = await UserBlock.find({
    $or: [{ blocker: userId }, { blocked: userId }],
  })
    .select('blocker blocked')
    .lean()

  const blockedByMeSet = new Set()
  const blockedMeSet = new Set()

  for (const doc of docs) {
    if (String(doc.blocker) === String(userId)) {
      blockedByMeSet.add(String(doc.blocked))
    } else if (String(doc.blocked) === String(userId)) {
      blockedMeSet.add(String(doc.blocker))
    }
  }

  return { blockedByMeSet, blockedMeSet }
}

const shouldNotifyUser = async (recipientId, prefKey) => {
  try {
    const user = await User.findById(recipientId)
      .select('notifications preferences.notifications')
      .lean()
    if (!user) return false
    const safePrefs = buildSafePreferences(user).notifications
    if (!safePrefs.enabled) return false
    if (prefKey && safePrefs[prefKey] === false) return false
    return true
  } catch {
    return false
  }
}

const emitMessagingNotification = async ({
  recipientId,
  actorId,
  type,
  prefKey,
  title,
  message,
  conversationId = null,
  conversationType = 'direct',
  matchId = null,
  eventKey = null,
}) => {
  if (String(recipientId) === String(actorId)) return null
  const allowed = await shouldNotifyUser(recipientId, prefKey)
  if (!allowed) return null

  try {
    const doc = await Notification.create({
      recipient: recipientId,
      actor: actorId,
      type,
      title,
      message,
      match: matchId,
      conversationId,
      conversationType,
      eventKey: eventKey || undefined,
    })
    return doc
  } catch (err) {
    // Ignore duplicate key error (11000) for throttled or idempotent notification keys
    if (err?.code === 11000) return null
    return null
  }
}

const formatDirectConversation = (convo, currentUserId, blockSets = null) => {
  const me = String(currentUserId)
  const populatedParticipants = Array.isArray(convo.participants)
    ? convo.participants.map(formatChatParticipant).filter(Boolean)
    : []

  const otherUser = populatedParticipants.find((p) => p.id !== me) || populatedParticipants[0] || null
  const otherId = otherUser?.id || ''

  const blockedByMe = blockSets ? blockSets.blockedByMeSet.has(otherId) : false
  const blockedByOther = blockSets ? blockSets.blockedMeSet.has(otherId) : false

  return {
    id: String(convo._id || convo.id),
    conversationType: 'direct',
    status: convo.status,
    requestedBy: String(convo.requestedBy),
    isRequester: String(convo.requestedBy) === me,
    canRespondToRequest: convo.status === 'pending' && String(convo.requestedBy) !== me,
    otherUser,
    participants: populatedParticipants,
    lastMessage: convo.lastMessage?.sentAt
      ? {
          text: convo.lastMessage.text || '',
          senderId: convo.lastMessage.senderId ? String(convo.lastMessage.senderId) : null,
          sentAt: convo.lastMessage.sentAt,
        }
      : null,
    lastMessageAt: convo.lastMessageAt || convo.updatedAt || convo.createdAt,
    unreadCount: readUnreadCount(convo.unreadCounts, me),
    blockStatus: {
      isBlocked: blockedByMe || blockedByOther,
      blockedByMe,
      blockedByOther,
    },
    createdAt: convo.createdAt,
    updatedAt: convo.updatedAt,
  }
}

const listDirectConversations = async (userId) => {
  const [conversations, blockSets] = await Promise.all([
    Conversation.find({ participants: userId })
      .populate('participants', SAFE_CHAT_USER_FIELDS)
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean(),
    buildUserBlockSets(userId),
  ])

  const me = String(userId)
  const items = conversations
    .map((convo) => formatDirectConversation(convo, me, blockSets))
    // Hide declined requests from the recipient who declined them so their inbox stays clean
    .filter((item) => !(item.status === 'declined' && !item.isRequester))

  const active = items.filter((item) => item.status === 'active')
  const incomingRequests = items.filter((item) => item.status === 'pending' && item.canRespondToRequest)
  const outgoingRequests = items.filter((item) => item.status === 'pending' && item.isRequester)
  const declined = items.filter((item) => item.status === 'declined' && item.isRequester)

  const unreadDmCount = active.reduce((sum, item) => sum + item.unreadCount, 0)
  const incomingRequestCount = incomingRequests.length

  return {
    conversations: items,
    active,
    incomingRequests,
    outgoingRequests,
    declined,
    unreadDmCount,
    incomingRequestCount,
  }
}

const getDirectConversationDetails = async ({ userId, conversationId }) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw createHttpError(400, 'ValidationError', 'Invalid conversation ID format.')
  }

  const convo = await Conversation.findById(conversationId)
    .populate('participants', SAFE_CHAT_USER_FIELDS)
    .lean()

  if (!convo) {
    throw createHttpError(404, 'NotFound', 'Conversation not found.')
  }

  const isParticipant = (convo.participants || []).some(
    (p) => String(p._id || p) === String(userId)
  )
  if (!isParticipant) {
    throw createHttpError(403, 'Forbidden', 'You do not have access to this conversation.')
  }

  const blockSets = await buildUserBlockSets(userId)
  return formatDirectConversation(convo, userId, blockSets)
}

const startOrSendDirectMessage = async ({ senderId, recipientId = null, conversationId = null, content }) => {
  const cleanContent = validateAndSanitizeMessageContent(content)
  let targetRecipientId = recipientId ? String(recipientId) : null
  let existingConvo = null

  if (conversationId) {
    if (!mongoose.isValidObjectId(conversationId)) {
      throw createHttpError(400, 'ValidationError', 'Invalid conversation ID format.')
    }
    existingConvo = await Conversation.findById(conversationId)
    if (!existingConvo) {
      throw createHttpError(404, 'NotFound', 'Conversation not found.')
    }
    const isParticipant = existingConvo.participants.some((id) => String(id) === String(senderId))
    if (!isParticipant) {
      throw createHttpError(403, 'Forbidden', 'You are not a participant in this conversation.')
    }
    targetRecipientId = String(
      existingConvo.participants.find((id) => String(id) !== String(senderId))
    )
  } else {
    if (!targetRecipientId || !mongoose.isValidObjectId(targetRecipientId)) {
      throw createHttpError(400, 'ValidationError', 'A valid recipient player ID is required.')
    }
    if (String(senderId) === targetRecipientId) {
      throw createHttpError(400, 'ValidationError', 'You cannot message yourself.')
    }
    const pairKey = Conversation.buildPairKey(senderId, targetRecipientId)
    existingConvo = await Conversation.findOne({ pairKey })
  }

  const [senderUser, recipientUser] = await Promise.all([
    User.findById(senderId).select(SAFE_CHAT_USER_FIELDS).lean(),
    User.findById(targetRecipientId).select(SAFE_CHAT_USER_FIELDS).lean(),
  ])

  if (!senderUser || !recipientUser) {
    throw createHttpError(404, 'NotFound', 'Player not found.')
  }

  const blockRelation = await getBlockRelation(senderId, targetRecipientId)
  if (blockRelation.blockedByMe) {
    throw createHttpError(403, 'PlayerBlocked', 'Unblock this player before sending a message.')
  }
  if (blockRelation.blockedByOther) {
    throw createHttpError(403, 'MessageBlocked', 'You cannot send messages to this player.')
  }

  const now = new Date()
  const preview = buildMessagePreview(cleanContent)

  if (!existingConvo) {
    const recipientVisibility = recipientUser?.preferences?.privacy?.profileVisibility || 'public'
    if (recipientVisibility === 'private') {
      throw createHttpError(
        403,
        'ProfilePrivate',
        'This player is currently not accepting new message requests.'
      )
    }

    const pairKey = Conversation.buildPairKey(senderId, targetRecipientId)
    let createdConvo
    try {
      createdConvo = await Conversation.create({
        participants: [senderId, targetRecipientId],
        pairKey,
        status: 'pending',
        requestedBy: senderId,
        lastMessage: {
          text: preview,
          senderId,
          sentAt: now,
        },
        lastMessageAt: now,
        unreadCounts: {
          [String(senderId)]: 0,
          [String(targetRecipientId)]: 1,
        },
      })
    } catch (err) {
      // Handle rare concurrent first-DM race via unique pairKey
      if (err?.code === 11000) {
        return startOrSendDirectMessage({ senderId, recipientId: targetRecipientId, content: cleanContent })
      }
      throw err
    }

    const messageDoc = await Message.create({
      conversationType: 'direct',
      conversationId: createdConvo._id,
      senderId,
      content: cleanContent,
      readBy: [{ userId: senderId, readAt: now }],
    })

    await emitMessagingNotification({
      recipientId: targetRecipientId,
      actorId: senderId,
      type: 'NEW_MESSAGE_REQUEST',
      prefKey: 'messageRequests',
      title: 'New message request',
      message: `${senderUser.name} wants to send you a message.`,
      conversationId: createdConvo._id,
      conversationType: 'direct',
      eventKey: `dm_req_${createdConvo._id}`,
    })

    const populatedConvo = await Conversation.findById(createdConvo._id)
      .populate('participants', SAFE_CHAT_USER_FIELDS)
      .lean()
    const populatedMsg = await Message.findById(messageDoc._id)
      .populate('senderId', SAFE_CHAT_USER_FIELDS)
      .lean()

    const blockSets = await buildUserBlockSets(senderId)
    return {
      isNewRequest: true,
      recipientId: targetRecipientId,
      conversation: formatDirectConversation(populatedConvo, senderId, blockSets),
      conversationForRecipient: formatDirectConversation(populatedConvo, targetRecipientId),
      message: formatMessage(populatedMsg),
    }
  }

  // Existing conversation validations
  if (existingConvo.status === 'declined') {
    throw createHttpError(
      403,
      'RequestDeclined',
      'This message request was declined and cannot receive further messages.'
    )
  }

  if (existingConvo.status === 'pending') {
    if (String(existingConvo.requestedBy) === String(senderId)) {
      throw createHttpError(
        409,
        'RequestPending',
        'Your message request is still pending acceptance. Wait for the player to accept before sending more messages.'
      )
    }
    throw createHttpError(
      400,
      'RequestActionRequired',
      'Please accept or decline the message request before sending a reply.'
    )
  }

  const messageDoc = await Message.create({
    conversationType: 'direct',
    conversationId: existingConvo._id,
    senderId,
    content: cleanContent,
    readBy: [{ userId: senderId, readAt: now }],
  })

  const updatedConvo = await Conversation.findByIdAndUpdate(
    existingConvo._id,
    {
      $set: {
        lastMessage: {
          text: preview,
          senderId,
          sentAt: now,
        },
        lastMessageAt: now,
      },
      $inc: {
        [`unreadCounts.${targetRecipientId}`]: 1,
      },
    },
    { new: true }
  )
    .populate('participants', SAFE_CHAT_USER_FIELDS)
    .lean()

  // Throttle DM notifications to at most 1 per 2-minute bucket per conversation to prevent flooding
  const twoMinuteBucket = Math.floor(now.getTime() / (2 * 60 * 1000))
  await emitMessagingNotification({
    recipientId: targetRecipientId,
    actorId: senderId,
    type: 'NEW_MESSAGE',
    prefKey: 'newMessages',
    title: 'New direct message',
    message: `${senderUser.name} sent you a message.`,
    conversationId: existingConvo._id,
    conversationType: 'direct',
    eventKey: `dm_msg_${existingConvo._id}_${twoMinuteBucket}`,
  })

  const populatedMsg = await Message.findById(messageDoc._id)
    .populate('senderId', SAFE_CHAT_USER_FIELDS)
    .lean()

  const blockSets = await buildUserBlockSets(senderId)
  return {
    isNewRequest: false,
    recipientId: targetRecipientId,
    conversation: formatDirectConversation(updatedConvo, senderId, blockSets),
    conversationForRecipient: formatDirectConversation(updatedConvo, targetRecipientId),
    message: formatMessage(populatedMsg),
  }
}

const respondToMessageRequest = async ({ userId, conversationId, action }) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw createHttpError(400, 'ValidationError', 'Invalid conversation ID format.')
  }

  if (!['accept', 'decline'].includes(action)) {
    throw createHttpError(400, 'ValidationError', 'Action must be either "accept" or "decline".')
  }

  const nextStatus = action === 'accept' ? 'active' : 'declined'

  // Atomic check-and-set ensures concurrent accept/decline cannot both succeed
  const updated = await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      participants: userId,
      requestedBy: { $ne: userId },
      status: 'pending',
    },
    {
      $set: {
        status: nextStatus,
        [`unreadCounts.${userId}`]: 0,
      },
    },
    { new: true }
  )
    .populate('participants', SAFE_CHAT_USER_FIELDS)
    .lean()

  if (!updated) {
    const existing = await Conversation.findById(conversationId).select('participants requestedBy status').lean()
    if (!existing || !existing.participants.some((id) => String(id) === String(userId))) {
      throw createHttpError(404, 'NotFound', 'Message request not found.')
    }
    if (String(existing.requestedBy) === String(userId)) {
      throw createHttpError(403, 'Forbidden', 'You cannot accept or decline your own message request.')
    }
    throw createHttpError(409, 'Conflict', `This message request has already been ${existing.status}.`)
  }

  const requesterId = String(updated.requestedBy)
  const recipientUser = (updated.participants || []).find((p) => String(p._id) === String(userId))

  if (nextStatus === 'active') {
    await emitMessagingNotification({
      recipientId: requesterId,
      actorId: userId,
      type: 'MESSAGE_REQUEST_ACCEPTED',
      prefKey: 'messageAccepted',
      title: 'Message request accepted',
      message: `${recipientUser?.name || 'Player'} accepted your message request.`,
      conversationId: updated._id,
      conversationType: 'direct',
      eventKey: `dm_acc_${updated._id}`,
    })
  }

  const blockSets = await buildUserBlockSets(userId)
  return {
    action,
    requesterId,
    conversationForResponder: formatDirectConversation(updated, userId, blockSets),
    conversationForRequester: formatDirectConversation(updated, requesterId),
  }
}

const getDirectMessages = async ({ userId, conversationId, before = null, limit = 30 }) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw createHttpError(400, 'ValidationError', 'Invalid conversation ID format.')
  }

  const convo = await Conversation.findById(conversationId).select('participants status').lean()
  if (!convo) {
    throw createHttpError(404, 'NotFound', 'Conversation not found.')
  }
  if (!convo.participants.some((id) => String(id) === String(userId))) {
    throw createHttpError(403, 'Forbidden', 'You do not have access to this conversation.')
  }

  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 30, 1), 50)
  const filter = { conversationType: 'direct', conversationId }

  if (before) {
    const beforeDate = new Date(before)
    if (Number.isNaN(beforeDate.getTime())) {
      throw createHttpError(400, 'ValidationError', 'Invalid pagination cursor.')
    }
    filter.createdAt = { $lt: beforeDate }
  }

  const docs = await Message.find(filter)
    .populate('senderId', SAFE_CHAT_USER_FIELDS)
    .sort({ createdAt: -1, _id: -1 })
    .limit(safeLimit + 1)
    .lean()

  const hasMore = docs.length > safeLimit
  const slice = hasMore ? docs.slice(0, safeLimit) : docs
  const ordered = slice.reverse().map(formatMessage)

  return {
    messages: ordered,
    hasMore,
    nextCursor: ordered.length > 0 ? ordered[0].createdAt : null,
  }
}

const markDirectConversationRead = async ({ userId, conversationId }) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw createHttpError(400, 'ValidationError', 'Invalid conversation ID format.')
  }

  const convo = await Conversation.findOneAndUpdate(
    { _id: conversationId, participants: userId },
    { $set: { [`unreadCounts.${userId}`]: 0 } },
    { new: true }
  ).lean()

  if (!convo) {
    throw createHttpError(404, 'NotFound', 'Conversation not found.')
  }

  const now = new Date()
  await Message.updateMany(
    {
      conversationType: 'direct',
      conversationId,
      senderId: { $ne: userId },
      'readBy.userId': { $ne: userId },
    },
    {
      $push: { readBy: { userId, readAt: now } },
    }
  )

  return {
    conversationId: String(conversationId),
    userId: String(userId),
    readAt: now,
    participants: convo.participants.map(String),
  }
}

// ============================================================================
// MATCH GROUP CHATS
// ============================================================================

const extractMatchParticipantIds = (matchDoc) => {
  const idSet = new Set()
  if (matchDoc?.organizerId) {
    idSet.add(String(matchDoc.organizerId._id || matchDoc.organizerId))
  }
  for (const player of matchDoc?.players || []) {
    if (player?.userId) {
      idSet.add(String(player.userId._id || player.userId))
    }
  }
  return Array.from(idSet).map((id) => new mongoose.Types.ObjectId(id))
}

const ensureMatchConversationForMatch = async (matchDoc, { session = null } = {}) => {
  if (!matchDoc || !matchDoc._id) return null
  if (matchDoc.status === 'cancelled') return null

  const participantIds = extractMatchParticipantIds(matchDoc)
  const expectedTitle = `${matchDoc.title} — Match Chat`

  const options = { new: true, upsert: true }
  if (session) options.session = session

  try {
    return await MatchConversation.findOneAndUpdate(
      { matchId: matchDoc._id },
      {
        $set: {
          title: expectedTitle,
          participants: participantIds,
          status: 'active',
        },
        $setOnInsert: {
          matchId: matchDoc._id,
          lastMessageAt: matchDoc.createdAt || new Date(),
        },
      },
      options
    )
  } catch (err) {
    if (err?.code === 11000) {
      return MatchConversation.findOne({ matchId: matchDoc._id }, null, session ? { session } : {})
    }
    throw err
  }
}

const formatMatchGroupConversation = (groupDoc, matchDoc, currentUserId) => {
  if (!groupDoc) return null
  const match = matchDoc || groupDoc.matchId
  const matchStatus = match?.status || 'upcoming'
  const isCancelled = matchStatus === 'cancelled' || groupDoc.status === 'archived'
  const participants = Array.isArray(groupDoc.participants)
    ? groupDoc.participants.map(formatChatParticipant).filter(Boolean)
    : []

  return {
    id: String(groupDoc._id || groupDoc.id),
    conversationType: 'group',
    matchId: String(match?._id || match?.id || groupDoc.matchId),
    title: groupDoc.title || `${match?.title || 'Match'} — Match Chat`,
    status: isCancelled ? 'archived' : 'active',
    isReadOnly: isCancelled,
    match: match && typeof match === 'object' && match.title
      ? {
          id: String(match._id || match.id),
          title: match.title,
          venue: match.venue,
          location: match.location,
          kickoffAt: match.kickoffAt,
          format: match.format,
          status: matchStatus,
          organizerId: match.organizerId ? String(match.organizerId._id || match.organizerId) : null,
          registeredPlayers: match.registeredPlayers ?? participants.length,
          totalCapacity: match.totalCapacity ?? participants.length,
        }
      : null,
    participants,
    participantCount: participants.length,
    lastMessage: groupDoc.lastMessage?.sentAt
      ? {
          text: groupDoc.lastMessage.text || '',
          senderId: groupDoc.lastMessage.senderId ? String(groupDoc.lastMessage.senderId) : null,
          sentAt: groupDoc.lastMessage.sentAt,
        }
      : null,
    lastMessageAt: groupDoc.lastMessageAt || groupDoc.updatedAt || groupDoc.createdAt,
    unreadCount: readUnreadCount(groupDoc.unreadCounts, currentUserId),
    createdAt: groupDoc.createdAt,
    updatedAt: groupDoc.updatedAt,
  }
}

const isUserMatchMember = (matchDoc, userId) => {
  if (!matchDoc || !userId) return false
  const uid = String(userId)
  if (String(matchDoc.organizerId?._id || matchDoc.organizerId) === uid) return true
  return (matchDoc.players || []).some(
    (player) => String(player?.userId?._id || player?.userId) === uid
  )
}

const getAuthorizedMatchGroup = async ({ userId, matchId }) => {
  if (!mongoose.isValidObjectId(matchId)) {
    throw createHttpError(400, 'ValidationError', 'Invalid match ID format.')
  }

  const match = await Match.findById(matchId).lean()
  if (!match) {
    throw createHttpError(404, 'NotFound', 'Match not found.')
  }

  if (!isUserMatchMember(match, userId)) {
    // Ensure stale participant references cannot linger
    await MatchConversation.updateOne({ matchId }, { $pull: { participants: userId } })
    throw createHttpError(
      403,
      'Forbidden',
      'Only the match organizer and registered players can access this match group chat.'
    )
  }

  let group
  if (match.status === 'cancelled') {
    group = await MatchConversation.findOneAndUpdate(
      { matchId },
      { $set: { status: 'archived', participants: extractMatchParticipantIds(match) } },
      { new: true }
    )
      .populate('participants', SAFE_CHAT_USER_FIELDS)
      .lean()

    if (!group) {
      throw createHttpError(
        404,
        'NotFound',
        'No group chat exists because this match was cancelled.'
      )
    }
  } else {
    const ensured = await ensureMatchConversationForMatch(match)
    group = await MatchConversation.findById(ensured._id)
      .populate('participants', SAFE_CHAT_USER_FIELDS)
      .lean()
  }

  return {
    match,
    group: formatMatchGroupConversation(group, match, userId),
  }
}

const listUserMatchGroups = async (userId) => {
  const userMatches = await Match.find({
    $or: [{ organizerId: userId }, { 'players.userId': userId }],
  })
    .select('title venue location kickoffAt format status organizerId players registeredPlayers totalCapacity createdAt')
    .sort({ kickoffAt: -1 })
    .lean()

  // Lazily ensure active/existing non-cancelled matches have their MatchConversation initialized
  for (const m of userMatches) {
    if (m.status !== 'cancelled') {
      await ensureMatchConversationForMatch(m)
    }
  }

  const matchIds = userMatches.map((m) => m._id)
  const matchById = new Map(userMatches.map((m) => [String(m._id), m]))

  const groups = await MatchConversation.find({
    matchId: { $in: matchIds },
    participants: userId,
  })
    .populate('participants', SAFE_CHAT_USER_FIELDS)
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .lean()

  const items = groups.map((group) =>
    formatMatchGroupConversation(group, matchById.get(String(group.matchId)), userId)
  )

  const unreadGroupCount = items.reduce((sum, item) => sum + item.unreadCount, 0)

  return {
    groups: items,
    unreadGroupCount,
  }
}

const sendGroupMessage = async ({ userId, matchId, content }) => {
  const cleanContent = validateAndSanitizeMessageContent(content)
  const { match, group } = await getAuthorizedMatchGroup({ userId, matchId })

  if (match.status === 'cancelled' || group.isReadOnly) {
    throw createHttpError(
      403,
      'MatchCancelled',
      'This match was cancelled. The group chat is archived and read-only.'
    )
  }

  const now = new Date()
  const preview = buildMessagePreview(cleanContent)

  const messageDoc = await Message.create({
    conversationType: 'group',
    conversationId: group.id,
    matchId: match._id,
    senderId: userId,
    content: cleanContent,
    readBy: [{ userId, readAt: now }],
  })

  const incMap = {}
  for (const p of group.participants) {
    if (p.id !== String(userId)) {
      incMap[`unreadCounts.${p.id}`] = 1
    }
  }

  const updateOps = {
    $set: {
      lastMessage: {
        text: preview,
        senderId: userId,
        sentAt: now,
      },
      lastMessageAt: now,
    },
  }
  if (Object.keys(incMap).length > 0) {
    updateOps.$inc = incMap
  }

  const updatedGroup = await MatchConversation.findByIdAndUpdate(group.id, updateOps, { new: true })
    .populate('participants', SAFE_CHAT_USER_FIELDS)
    .lean()

  const populatedMsg = await Message.findById(messageDoc._id)
    .populate('senderId', SAFE_CHAT_USER_FIELDS)
    .lean()

  return {
    matchId: String(match._id),
    participantIds: updatedGroup.participants.map((p) => String(p._id)),
    group: formatMatchGroupConversation(updatedGroup, match, userId),
    rawGroup: updatedGroup,
    rawMatch: match,
    message: formatMessage(populatedMsg),
  }
}

const getGroupMessages = async ({ userId, matchId, before = null, limit = 30 }) => {
  const { group } = await getAuthorizedMatchGroup({ userId, matchId })

  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 30, 1), 50)
  const filter = { conversationType: 'group', conversationId: group.id }

  if (before) {
    const beforeDate = new Date(before)
    if (Number.isNaN(beforeDate.getTime())) {
      throw createHttpError(400, 'ValidationError', 'Invalid pagination cursor.')
    }
    filter.createdAt = { $lt: beforeDate }
  }

  const docs = await Message.find(filter)
    .populate('senderId', SAFE_CHAT_USER_FIELDS)
    .sort({ createdAt: -1, _id: -1 })
    .limit(safeLimit + 1)
    .lean()

  const hasMore = docs.length > safeLimit
  const slice = hasMore ? docs.slice(0, safeLimit) : docs
  const ordered = slice.reverse().map(formatMessage)

  return {
    group,
    messages: ordered,
    hasMore,
    nextCursor: ordered.length > 0 ? ordered[0].createdAt : null,
  }
}

const markGroupConversationRead = async ({ userId, matchId }) => {
  const { group } = await getAuthorizedMatchGroup({ userId, matchId })

  await MatchConversation.updateOne(
    { _id: group.id, participants: userId },
    { $set: { [`unreadCounts.${userId}`]: 0 } }
  )

  const now = new Date()
  await Message.updateMany(
    {
      conversationType: 'group',
      conversationId: group.id,
      senderId: { $ne: userId },
      'readBy.userId': { $ne: userId },
    },
    {
      $push: { readBy: { userId, readAt: now } },
    }
  )

  return {
    matchId: String(matchId),
    groupId: String(group.id),
    userId: String(userId),
    readAt: now,
    participantIds: group.participants.map((p) => p.id),
  }
}

module.exports = {
  PUBLIC_PROFILE_FIELDS,
  validateAndSanitizeMessageContent,
  formatChatParticipant,
  formatMessage,
  formatDirectConversation,
  formatMatchGroupConversation,
  getBlockRelation,
  buildUserBlockSets,
  listDirectConversations,
  getDirectConversationDetails,
  startOrSendDirectMessage,
  respondToMessageRequest,
  getDirectMessages,
  markDirectConversationRead,
  ensureMatchConversationForMatch,
  getAuthorizedMatchGroup,
  listUserMatchGroups,
  sendGroupMessage,
  getGroupMessages,
  markGroupConversationRead,
  isUserMatchMember,
}
