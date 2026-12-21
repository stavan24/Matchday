const mongoose = require('mongoose')

const NOTIFICATION_TYPES = [
  'MATCH_JOINED',
  'MATCH_LEFT',
  'MATCH_UPDATED',
  'MATCH_CANCELLED',
  'JOIN_SUCCESS',
  'NEW_FOLLOWER',
  'NEW_MESSAGE_REQUEST',
  'MESSAGE_REQUEST_ACCEPTED',
  'NEW_MESSAGE',
]

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Notification recipient is required'],
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      required: [true, 'Notification type is required'],
      enum: {
        values: NOTIFICATION_TYPES,
        message: '{VALUE} is not a valid notification type',
      },
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [120, 'Notification title cannot exceed 120 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [400, 'Notification message cannot exceed 400 characters'],
    },
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      default: null,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    conversationType: {
      type: String,
      enum: ['direct', 'group'],
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Deduplication key per recipient + event operation so transaction retries never create duplicate notifications
    eventKey: {
      type: String,
      trim: true,
      maxlength: [160, 'Event key cannot exceed 160 characters'],
      default: undefined,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v
        delete ret.eventKey
        return ret
      },
    },
    toObject: {
      virtuals: true,
    },
  }
)

notificationSchema.index({ recipient: 1, createdAt: -1 })
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 })
notificationSchema.index(
  { recipient: 1, eventKey: 1 },
  {
    unique: true,
    partialFilterExpression: { eventKey: { $type: 'string' } },
  }
)

const Notification = mongoose.model('Notification', notificationSchema)

module.exports = Notification
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES
