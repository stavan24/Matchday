const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Player name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    tag: {
      type: String,
      required: [true, 'Player tag is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [2, 'Tag must be at least 2 characters'],
      maxlength: [30, 'Tag cannot exceed 30 characters'],
      match: [
        /^@?[a-z0-9._-]+$/,
        'Tag can only contain letters, numbers, underscores, dots, hyphens, and an optional leading @',
      ],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      select: false,
    },
    avatar: {
      type: String,
      trim: true,
      default: '/avatar.svg',
    },
    city: {
      type: String,
      enum: {
        values: ['Thane', 'Mumbai', 'Navi Mumbai'],
        message: '{VALUE} is not a supported city',
      },
      default: 'Thane',
    },
    preferredPosition: {
      type: String,
      enum: {
        values: ['Forward', 'Midfielder', 'Defender', 'Goalkeeper'],
        message: '{VALUE} is not a valid playing position',
      },
      default: 'Midfielder',
    },
    skillLevel: {
      type: String,
      enum: {
        values: ['Beginner', 'Intermediate', 'Advanced'],
        message: '{VALUE} is not a valid skill level',
      },
      default: 'Intermediate',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },
    matchesPlayed: {
      type: Number,
      default: 0,
      min: [0, 'Matches played cannot be negative'],
    },
    matchesOrganized: {
      type: Number,
      default: 0,
      min: [0, 'Matches organized cannot be negative'],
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
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v
        delete ret.passwordHash
        return ret
      },
    },
    toObject: {
      virtuals: true,
    },
  }
)

const User = mongoose.model('User', userSchema)

module.exports = User
