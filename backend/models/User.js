const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Player name is required'],
      trim: true,
      default: 'Alex Morgan',
    },
    tag: {
      type: String,
      trim: true,
      default: '@alex_m10',
    },
    city: {
      type: String,
      enum: ['Thane', 'Mumbai', 'Navi Mumbai'],
      default: 'Thane',
    },
    preferredPosition: {
      type: String,
      enum: ['Forward', 'Midfielder', 'Defender', 'Goalkeeper'],
      default: 'Midfielder',
    },
    skillLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate',
    },
    phone: {
      type: String,
      trim: true,
      default: '+91 98765 43210',
    },
    bio: {
      type: String,
      trim: true,
      default:
        'Passionate box-to-box midfielder looking for regular weeknight and weekend friendly turf matches in Thane & Mumbai.',
    },
    matchesPlayed: {
      type: Number,
      default: 16,
      min: 0,
    },
    matchesOrganized: {
      type: Number,
      default: 3,
      min: 0,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 1,
      max: 5,
    },
    notifications: {
      type: Boolean,
      default: true,
    },
    weekendAlerts: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
)

const User = mongoose.model('User', userSchema)

module.exports = User

