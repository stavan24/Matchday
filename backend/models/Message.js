const mongoose = require('mongoose')

const CONVERSATION_TYPES = ['direct', 'group']
const MAX_MESSAGE_LENGTH = 2000

const readReceiptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    readAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
)

const messageSchema = new mongoose.Schema(
  {
    conversationType: {
      type: String,
      enum: {
        values: CONVERSATION_TYPES,
        message: '{VALUE} is not a valid conversation type',
      },
      required: [true, 'Conversation type is required'],
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Conversation ID is required'],
      index: true,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      default: null,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender ID is required'],
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Message content cannot be empty'],
      trim: true,
      minlength: [1, 'Message content cannot be empty'],
      maxlength: [MAX_MESSAGE_LENGTH, `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`],
    },
    readBy: {
      type: [readReceiptSchema],
      default: [],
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

messageSchema.index({ conversationId: 1, createdAt: -1, _id: -1 })
messageSchema.index({ matchId: 1, createdAt: -1, _id: -1 })

const Message = mongoose.model('Message', messageSchema)

module.exports = Message
module.exports.CONVERSATION_TYPES = CONVERSATION_TYPES
module.exports.MAX_MESSAGE_LENGTH = MAX_MESSAGE_LENGTH
