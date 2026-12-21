const mongoose = require('mongoose')

const GROUP_STATUSES = ['active', 'archived']

const lastMessageSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      trim: true,
      maxlength: [200, 'Last message preview cannot exceed 200 characters'],
      default: '',
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
)

const matchConversationSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: [true, 'Associated match ID is required'],
      unique: true,
    },
    title: {
      type: String,
      required: [true, 'Group chat title is required'],
      trim: true,
      maxlength: [160, 'Group chat title cannot exceed 160 characters'],
    },
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
      ],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: GROUP_STATUSES,
        message: '{VALUE} is not a valid group conversation status',
      },
      default: 'active',
    },
    lastMessage: {
      type: lastMessageSchema,
      default: () => ({}),
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v
        return ret
      },
    },
    toObject: {
      virtuals: true,
    },
  }
)

matchConversationSchema.index({ participants: 1, lastMessageAt: -1 })
matchConversationSchema.index({ participants: 1, status: 1, lastMessageAt: -1 })

const MatchConversation = mongoose.model('MatchConversation', matchConversationSchema)

module.exports = MatchConversation
module.exports.GROUP_STATUSES = GROUP_STATUSES
