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
    tokenVersion: {
      type: Number,
      default: 0,
    },
    preferences: {
      notifications: {
        enabled: { type: Boolean, default: true },
        matchJoined: { type: Boolean, default: true },
        matchLeft: { type: Boolean, default: true },
        matchUpdated: { type: Boolean, default: true },
        matchCancelled: { type: Boolean, default: true },
        joinSuccess: { type: Boolean, default: true },
        badge: { type: Boolean, default: true },
        sound: { type: Boolean, default: false },
      },
      appearance: {
        theme: {
          type: String,
          enum: {
            values: ['light', 'dark', 'system'],
            message: '{VALUE} is not a valid theme option',
          },
          default: 'light',
        },
      },
      privacy: {
        profileVisibility: {
          type: String,
          enum: {
            values: ['public', 'players', 'private'],
            message: '{VALUE} is not a valid profile visibility setting',
          },
          default: 'public',
        },
      },
      matchPreferences: {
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
        preferredFormat: {
          type: String,
          enum: {
            values: ['5v5', '7v7', '11v11'],
            message: '{VALUE} is not a valid match format',
          },
          default: '5v5',
        },
        city: {
          type: String,
          enum: {
            values: ['Thane', 'Mumbai', 'Navi Mumbai'],
            message: '{VALUE} is not a supported city',
          },
          default: 'Thane',
        },
      },
      general: {
        language: {
          type: String,
          enum: ['en'],
          default: 'en',
        },
        timeFormat: {
          type: String,
          enum: {
            values: ['12h', '24h'],
            message: '{VALUE} is not a valid time format',
          },
          default: '12h',
        },
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v
        delete ret.passwordHash
        delete ret.tokenVersion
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
