const mongoose = require('mongoose')

const followSchema = new mongoose.Schema(
  {
    follower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Follower user reference is required'],
    },
    following: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Followed user reference is required'],
      validate: {
        validator: function (val) {
          return !this.follower || !val || String(this.follower) !== String(val)
        },
        message: 'You cannot follow yourself.',
      },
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

// Prevent duplicate follow relationships and index follower/following lookups
followSchema.index({ follower: 1, following: 1 }, { unique: true })
followSchema.index({ following: 1, createdAt: -1 })
followSchema.index({ follower: 1, createdAt: -1 })

const Follow = mongoose.model('Follow', followSchema)

module.exports = Follow
