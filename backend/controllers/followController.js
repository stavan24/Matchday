const mongoose = require('mongoose')
const User = require('../models/User')
const Follow = require('../models/Follow')
const Notification = require('../models/Notification')
const { buildSafePreferences } = require('../utils/userPreferences')
const { PUBLIC_PROFILE_FIELDS, sanitizePublicUser } = require('../utils/publicUser')

const ensureDbReady = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      error: 'DatabaseUnavailable',
      message: 'Database connection is not active.',
    })
    return false
  }
  return true
}

const ensureValidObjectId = (id, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: 'Invalid player ID format.',
    })
    return false
  }
  return true
}

/**
 * Batch load followersCount, followingCount, and viewer's isFollowing flags without N+1 queries.
 */
const batchLoadFollowMetadata = async (userIds, viewerId = null) => {
  const objectIds = userIds
    .filter((uid) => mongoose.isValidObjectId(uid))
    .map((uid) => new mongoose.Types.ObjectId(String(uid)))

  const followersMap = new Map()
  const followingMap = new Map()
  const viewerFollowsSet = new Set()

  if (objectIds.length === 0) {
    return { followersMap, followingMap, viewerFollowsSet }
  }

  const queries = [
    Follow.aggregate([
      { $match: { following: { $in: objectIds } } },
      { $group: { _id: '$following', count: { $sum: 1 } } },
    ]),
    Follow.aggregate([
      { $match: { follower: { $in: objectIds } } },
      { $group: { _id: '$follower', count: { $sum: 1 } } },
    ]),
  ]

  if (viewerId && mongoose.isValidObjectId(viewerId)) {
    queries.push(
      Follow.find({
        follower: viewerId,
        following: { $in: objectIds },
      })
        .select('following')
        .lean()
    )
  }

  const [followerCounts, followingCounts, viewerFollows = []] = await Promise.all(queries)

  for (const row of followerCounts) {
    followersMap.set(String(row._id), row.count)
  }
  for (const row of followingCounts) {
    followingMap.set(String(row._id), row.count)
  }
  for (const row of viewerFollows) {
    viewerFollowsSet.add(String(row.following))
  }

  return { followersMap, followingMap, viewerFollowsSet }
}

const getFollowCounts = async (targetUserId) => {
  const [followersCount, followingCount] = await Promise.all([
    Follow.countDocuments({ following: targetUserId }),
    Follow.countDocuments({ follower: targetUserId }),
  ])
  return { followersCount, followingCount }
}

/**
 * POST /api/users/:id/follow
 * Follow another registered player and create a NEW_FOLLOWER notification (if enabled).
 */
const followPlayer = async (req, res, next) => {
  let session = null
  try {
    if (!ensureDbReady(res)) return
    const { id } = req.params
    if (!ensureValidObjectId(id, res)) return

    if (String(id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'You cannot follow yourself.',
      })
    }

    const operationId = new mongoose.Types.ObjectId().toString()
    let txResult = null

    session = await mongoose.startSession()
    await session.withTransaction(async () => {
      txResult = null

      const targetUser = await User.findById(id)
        .select('name notifications preferences.notifications preferences.privacy')
        .session(session)
        .lean()

      if (!targetUser) {
        txResult = { ok: false, status: 404, error: 'NotFound', message: 'Player not found.' }
        return
      }

      const existingFollow = await Follow.findOne({
        follower: req.user._id,
        following: id,
      })
        .session(session)
        .lean()

      if (existingFollow) {
        txResult = {
          ok: false,
          status: 409,
          error: 'Conflict',
          message: 'You are already following this player.',
        }
        return
      }

      await Follow.create([{ follower: req.user._id, following: id }], { session })

      const targetNotifPrefs = buildSafePreferences(targetUser).notifications
      if (targetNotifPrefs.enabled && targetNotifPrefs.newFollower !== false) {
        await Notification.updateOne(
          {
            recipient: id,
            eventKey: `NEW_FOLLOWER:${id}:${req.user._id}:${operationId}`,
          },
          {
            $setOnInsert: {
              recipient: id,
              actor: req.user._id,
              type: 'NEW_FOLLOWER',
              title: 'New Follower',
              message: `${req.user.name} (${req.user.tag}) started following you.`,
              match: null,
              isRead: false,
              eventKey: `NEW_FOLLOWER:${id}:${req.user._id}:${operationId}`,
            },
          },
          { upsert: true, session }
        )
      }

      txResult = { ok: true }
    })

    if (!txResult || !txResult.ok) {
      return res.status(txResult?.status || 500).json({
        success: false,
        error: txResult?.error || 'ServerError',
        message: txResult?.message || 'Unable to follow this player.',
      })
    }

    const counts = await getFollowCounts(id)
    return res.status(201).json({
      success: true,
      message: 'Player followed successfully.',
      data: {
        isFollowing: true,
        ...counts,
      },
    })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'Conflict',
        message: 'You are already following this player.',
      })
    }
    return next(err)
  } finally {
    if (session) {
      await session.endSession()
    }
  }
}

/**
 * DELETE /api/users/:id/follow
 * Unfollow a player without creating a notification.
 */
const unfollowPlayer = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { id } = req.params
    if (!ensureValidObjectId(id, res)) return

    if (String(id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'You cannot unfollow yourself.',
      })
    }

    const targetExists = await User.exists({ _id: id })
    if (!targetExists) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Player not found.',
      })
    }

    const deleted = await Follow.findOneAndDelete({
      follower: req.user._id,
      following: id,
    }).lean()

    if (!deleted) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'You are not following this player.',
      })
    }

    const counts = await getFollowCounts(id)
    return res.status(200).json({
      success: true,
      message: 'Player unfollowed successfully.',
      data: {
        isFollowing: false,
        ...counts,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users/:id/follow-status
 * Check whether the authenticated user follows the target player plus counts.
 */
const getFollowStatus = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return
    const { id } = req.params
    if (!ensureValidObjectId(id, res)) return

    const targetExists = await User.exists({ _id: id })
    if (!targetExists) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Player not found.',
      })
    }

    const [exists, counts] = await Promise.all([
      String(id) === String(req.user._id)
        ? Promise.resolve(null)
        : Follow.exists({ follower: req.user._id, following: id }),
      getFollowCounts(id),
    ])

    return res.status(200).json({
      success: true,
      data: {
        isFollowing: Boolean(exists),
        ...counts,
      },
    })
  } catch (err) {
    return next(err)
  }
}

const getPaginatedFollowList = async (req, res, next, direction) => {
  try {
    if (!ensureDbReady(res)) return
    const { id } = req.params
    if (!ensureValidObjectId(id, res)) return

    const targetUser = await User.findById(id)
      .select('preferences.privacy')
      .lean()

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'NotFound',
        message: 'Player not found.',
      })
    }

    const visibility = targetUser?.preferences?.privacy?.profileVisibility || 'public'
    const viewerId = req.user?._id ? String(req.user._id) : null
    const isOwner = Boolean(viewerId && viewerId === String(targetUser._id))

    if (visibility === 'private' && !isOwner) {
      return res.status(403).json({
        success: false,
        error: 'ProfilePrivate',
        message: 'This player has set their profile to private.',
      })
    }

    if (visibility === 'players' && !viewerId) {
      return res.status(403).json({
        success: false,
        error: 'ProfileRestricted',
        message: 'Sign in to view this MatchDay player profile.',
      })
    }

    const parsedPage = Number.parseInt(req.query.page, 10)
    const parsedLimit = Number.parseInt(req.query.limit, 10)
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 30) : 15
    const skip = (page - 1) * limit

    const filter = direction === 'followers' ? { following: id } : { follower: id }
    const populateField = direction === 'followers' ? 'follower' : 'following'

    const [docs, total, counts] = await Promise.all([
      Follow.find(filter)
        .populate({
          path: populateField,
          select: PUBLIC_PROFILE_FIELDS,
        })
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Follow.countDocuments(filter),
      getFollowCounts(id),
    ])

    // Filter out any deleted user references cleanly so deleted accounts never cause broken rows
    const validUsers = docs
      .map((doc) => doc[populateField])
      .filter((u) => u && u._id)

    const listedIds = validUsers.map((u) => String(u._id))
    const { followersMap, followingMap, viewerFollowsSet } = await batchLoadFollowMetadata(
      listedIds,
      viewerId
    )

    const players = validUsers.map((u) => {
      const uid = String(u._id)
      const isSelf = Boolean(viewerId && viewerId === uid)
      return sanitizePublicUser(u, {
        isOwner: isSelf,
        followersCount: followersMap.get(uid) || 0,
        followingCount: followingMap.get(uid) || 0,
        isFollowing: isSelf ? false : viewerFollowsSet.has(uid),
      })
    })

    const totalPages = Math.max(1, Math.ceil(total / limit))

    return res.status(200).json({
      success: true,
      data: players,
      counts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: skip + docs.length < total,
      },
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * GET /api/users/:id/followers
 */
const getPlayerFollowers = (req, res, next) =>
  getPaginatedFollowList(req, res, next, 'followers')

/**
 * GET /api/users/:id/following
 */
const getPlayerFollowing = (req, res, next) =>
  getPaginatedFollowList(req, res, next, 'following')

module.exports = {
  followPlayer,
  unfollowPlayer,
  getFollowStatus,
  getPlayerFollowers,
  getPlayerFollowing,
  batchLoadFollowMetadata,
  getFollowCounts,
}
