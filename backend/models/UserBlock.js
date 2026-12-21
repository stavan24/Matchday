const mongoose = require('mongoose')

const userBlockSchema = new mongoose.Schema(
  {
    blocker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Blocker user ID is required'],
    },
    blocked: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Blocked user ID is required'],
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

userBlockSchema.pre('validate', function preventSelfBlock() {
  if (this.blocker && this.blocked && String(this.blocker) === String(this.blocked)) {
    this.invalidate('blocked', 'You cannot block yourself.')
  }
})

userBlockSchema.index({ blocker: 1, blocked: 1 }, { unique: true })
userBlockSchema.index({ blocked: 1 })

const UserBlock = mongoose.model('UserBlock', userBlockSchema)

module.exports = UserBlock
