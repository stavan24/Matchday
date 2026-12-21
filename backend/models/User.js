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
    authProvider: {
      type: String,
      enum: {
        values: ['local', 'google', 'both'],
        message: '{VALUE} is not a supported authentication provider',
      },
      default: 'local',
    },
    googleId: {
      type: String,
      trim: true,
      select: false,
      default: undefined,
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
    preferredFoot: {
      type: String,
      enum: {
        values: ['Right', 'Left', 'Both', 'Unspecified'],
        message: '{VALUE} is not a valid preferred foot option',
      },
      default: 'Unspecified',
    },
    availability: {
      status: {
        type: String,
        enum: {
          values: ['available', 'unavailable'],
          message: '{VALUE} is not a valid availability status',
        },
        default: 'available',
      },
      preferredDays: {
        type: [
          {
            type: String,
            enum: {
              values: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
              message: '{VALUE} is not a valid weekday',
            },
          },
        ],
        default: [],
      },
      preferredPosition: {
        type: String,
        enum: {
          values: ['Forward', 'Midfielder', 'Defender', 'Goalkeeper'],
          message: '{VALUE} is not a valid playing position',
        },
        default: undefined,
      },
      preferredCity: {
        type: String,
        enum: {
          values: ['Thane', 'Mumbai', 'Navi Mumbai'],
          message: '{VALUE} is not a supported city',
        },
        default: undefined,
      },
      preferredFormat: {
        type: String,
        enum: {
          values: ['5v5', '7v7', '11v11'],
          message: '{VALUE} is not a valid match format',
        },
        default: undefined,
      },
      updatedAt: {
        type: Date,
        default: null,
      },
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
        newFollower: { type: Boolean, default: true },
        messageRequests: { type: Boolean, default: true },
        messageAccepted: { type: Boolean, default: true },
        newMessages: { type: Boolean, default: true },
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
        accentColor: {
          type: String,
          enum: {
            values: ['forest', 'emerald', 'slate', 'pitch'],
            message: '{VALUE} is not a valid accent color option',
          },
          default: 'forest',
        },
        reducedMotion: { type: Boolean, default: false },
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
        showLocationAndBio: { type: Boolean, default: true },
        showMatchStats: { type: Boolean, default: true },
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
        applyDefaultFilters: { type: Boolean, default: false },
      },
      general: {
        language: {
          type: String,
          enum: ['en'],
          default: 'en',
        },
        timezone: {
          type: String,
          enum: ['Asia/Kolkata', 'UTC', 'Europe/London', 'America/New_York'],
          default: 'Asia/Kolkata',
        },
        timeFormat: {
          type: String,
          enum: {
            values: ['12h', '24h'],
            message: '{VALUE} is not a valid time format',
          },
          default: '12h',
        },
        dateFormat: {
          type: String,
          enum: {
            values: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'],
            message: '{VALUE} is not a valid date format',
          },
          default: 'DD/MM/YYYY',
        },
      },
      accessibility: {
        reducedMotion: { type: Boolean, default: false },
        strongFocusRings: { type: Boolean, default: false },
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
        delete ret.googleId
        delete ret.tokenVersion
        return ret
      },
    },
    toObject: {
      virtuals: true,
    },
  }
)

userSchema.index({ name: 1 })
userSchema.index(
  { googleId: 1 },
  {
    unique: true,
    partialFilterExpression: { googleId: { $type: 'string' } },
  }
)
userSchema.index({ city: 1, preferredPosition: 1, skillLevel: 1 })
userSchema.index({ 'preferences.privacy.profileVisibility': 1, matchesPlayed: -1 })
userSchema.index({ 'preferences.privacy.profileVisibility': 1, matchesOrganized: -1 })
userSchema.index({ 'preferences.privacy.profileVisibility': 1, createdAt: -1 })
userSchema.index({ 'preferences.privacy.profileVisibility': 1, 'availability.status': 1 })
userSchema.index({ 'preferences.matchPreferences.preferredFormat': 1 })

const User = mongoose.model('User', userSchema)

module.exports = User
