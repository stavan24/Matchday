const mongoose = require('mongoose')

const REPORT_CATEGORIES = ['spam', 'harassment', 'inappropriate', 'impersonation', 'other']

const messageReportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter ID is required'],
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reported user ID is required'],
    },
    conversationType: {
      type: String,
      enum: ['direct', 'group'],
      default: 'direct',
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    category: {
      type: String,
      enum: {
        values: REPORT_CATEGORIES,
        message: '{VALUE} is not a valid report category',
      },
      required: [true, 'Report category is required'],
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, 'Report details cannot exceed 500 characters'],
      default: '',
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

messageReportSchema.pre('validate', function preventSelfReport() {
  if (this.reporter && this.reportedUser && String(this.reporter) === String(this.reportedUser)) {
    this.invalidate('reportedUser', 'You cannot report yourself.')
  }
})

messageReportSchema.index(
  { reporter: 1, reportedUser: 1, messageId: 1 },
  {
    unique: true,
    partialFilterExpression: { messageId: { $type: 'objectId' } },
  }
)
messageReportSchema.index({ reporter: 1, reportedUser: 1, createdAt: -1 })

const MessageReport = mongoose.model('MessageReport', messageReportSchema)

module.exports = MessageReport
module.exports.REPORT_CATEGORIES = REPORT_CATEGORIES
