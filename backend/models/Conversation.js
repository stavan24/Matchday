const mongoose = require('mongoose')

const CONVERSATION_STATUSES = ['pending', 'active', 'declined']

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

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
      ],
      required: true,
      validate: {
        validator: (arr) =>
          Array.isArray(arr) && arr.length === 2 && String(arr[0]) !== String(arr[1]),
        message: 'A direct conversation must have exactly two distinct participants.',
      },
    },
    pairKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: CONVERSATION_STATUSES,
        message: '{VALUE} is not a valid conversation status',
      },
      default: 'pending',
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'RequestedBy user is required'],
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

conversationSchema.statics.buildPairKey = (userIdA, userIdB) => {
  return [String(userIdA), String(userIdB)].sort().join(':')
}

conversationSchema.index({ participants: 1, lastMessageAt: -1 })
conversationSchema.index({ participants: 1, status: 1, lastMessageAt: -1 })

const Conversation = mongoose.model('Conversation', conversationSchema)

module.exports = Conversation
module.exports.CONVERSATION_STATUSES = CONVERSATION_STATUSES
