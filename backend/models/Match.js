const mongoose = require('mongoose')

const playerSubSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Participant userId reference is required'],
    },
    name: {
      type: String,
      required: [true, 'Participant name is required'],
      trim: true,
      maxlength: [80, 'Participant name cannot exceed 80 characters'],
    },
    position: {
      type: String,
      enum: {
        values: ['Forward', 'Midfielder', 'Defender', 'Goalkeeper', 'Player'],
        message: '{VALUE} is not a valid participant position',
      },
      default: 'Player',
    },
    number: {
      type: Number,
      min: [1, 'Jersey number must be at least 1'],
      max: [99, 'Jersey number cannot exceed 99'],
      default: 10,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
)

const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (coords) => {
          if (!Array.isArray(coords) || coords.length !== 2) return false
          const [lng, lat] = coords
          return (
            Number.isFinite(lng) &&
            lng >= -180 &&
            lng <= 180 &&
            Number.isFinite(lat) &&
            lat >= -90 &&
            lat <= 90
          )
        },
        message: 'Coordinates must be valid [longitude, latitude] numbers.',
      },
    },
  },
  { _id: false }
)

const matchSchema = new mongoose.Schema(
  {
    // Basic match information
    title: {
      type: String,
      required: [true, 'Match title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    venue: {
      type: String,
      required: [true, 'Venue / Turf name is required'],
      trim: true,
      maxlength: [150, 'Venue name cannot exceed 150 characters'],
    },
    address: {
      type: String,
      required: [true, 'Venue address is required'],
      trim: true,
      maxlength: [250, 'Venue address cannot exceed 250 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      enum: {
        values: ['Thane', 'Mumbai', 'Navi Mumbai'],
        message: '{VALUE} is not a supported location',
      },
    },
    coordinates: {
      type: geoPointSchema,
      default: undefined,
    },
    kickoffAt: {
      type: Date,
      required: [true, 'Kickoff date and time is required'],
    },
    time: {
      type: String,
      trim: true,
      default: '',
    },
    duration: {
      type: String,
      trim: true,
      default: '90 mins',
    },
    format: {
      type: String,
      required: [true, 'Football format is required'],
      enum: {
        values: ['5v5', '7v7', '11v11'],
        message: '{VALUE} is not a valid match format',
      },
    },
    skill: {
      type: String,
      required: [true, 'Skill level is required'],
      enum: {
        values: ['Beginner', 'Intermediate', 'Advanced'],
        message: '{VALUE} is not a valid skill level',
      },
      default: 'Intermediate',
    },
    description: {
      type: String,
      required: [true, 'Match description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: [500, 'Instructions cannot exceed 500 characters'],
      default: '',
    },
    rules: {
      type: String,
      trim: true,
      maxlength: [500, 'Rules cannot exceed 500 characters'],
      default: 'Astro turf shoes only. Arrive 15 minutes before kickoff.',
    },
    amenities: {
      type: [String],
      default: ['Bibs Provided', 'Match Ball', 'Drinking Water'],
    },
    openPositions: {
      type: [
        {
          type: String,
          enum: {
            values: ['Forward', 'Midfielder', 'Defender', 'Goalkeeper'],
            message: '{VALUE} is not a valid open position',
          },
        },
      ],
      default: [],
    },

    // Organizer reference + display snapshot
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Organizer userId reference is required'],
      index: true,
    },
    organizer: {
      name: {
        type: String,
        required: [true, 'Organizer display name is required'],
        trim: true,
      },
      avatar: {
        type: String,
        trim: true,
        default: '/avatar.svg',
      },
      rating: {
        type: Number,
        default: 5.0,
        min: 1,
        max: 5,
      },
      matchesHosted: {
        type: Number,
        default: 0,
        min: 0,
      },
      role: {
        type: String,
        trim: true,
        default: 'Host & Organizer',
      },
    },

    // Participants
    players: {
      type: [playerSubSchema],
      default: [],
      validate: [
        {
          validator: function (arr) {
            const seen = new Set()
            for (const player of arr) {
              if (!player.userId) continue
              const idStr = String(player.userId)
              if (seen.has(idStr)) return false
              seen.add(idStr)
            }
            return true
          },
          message: 'Duplicate participant userId is not allowed in the same match',
        },
        {
          validator: function (arr) {
            return this.totalCapacity === undefined || arr.length <= this.totalCapacity
          },
          message: 'Participants list cannot exceed total capacity',
        },
      ],
    },

    // Capacity & pricing
    totalCapacity: {
      type: Number,
      required: [true, 'Total player capacity is required'],
      min: [4, 'Capacity must be at least 4 players'],
      max: [50, 'Capacity cannot exceed 50 players'],
      default: 10,
      validate: {
        validator: Number.isInteger,
        message: 'Total capacity must be a whole number',
      },
    },
    registeredPlayers: {
      type: Number,
      default: 0,
      min: [0, 'Registered players cannot be negative'],
      validate: [
        {
          validator: Number.isInteger,
          message: 'Registered players count must be a whole number',
        },
        {
          validator: function (val) {
            let cap = this.totalCapacity
            if (cap === undefined && typeof this.getUpdate === 'function') {
              const upd = this.getUpdate() || {}
              cap = upd.totalCapacity ?? upd.$set?.totalCapacity
            }
            return cap === undefined || val <= cap
          },
          message: 'Registered players cannot exceed total capacity',
        },
      ],
    },
    availableSlots: {
      type: Number,
      default: function () {
        const cap = this.totalCapacity ?? 10
        const reg = this.registeredPlayers ?? 0
        return cap - reg
      },
      min: [0, 'Available slots cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Available slots must be a whole number',
      },
    },
    fee: {
      type: String,
      default: '₹250 / player',
      trim: true,
    },
    priceValue: {
      type: Number,
      default: 250,
      min: [0, 'Fee cannot be negative'],
    },

    // Match lifecycle status
    status: {
      type: String,
      enum: {
        values: ['upcoming', 'ongoing', 'completed', 'cancelled', 'past'],
        message: '{VALUE} is not a valid match status',
      },
      default: 'upcoming',
      index: true,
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

// Keep availableSlots synchronized and strip incomplete GeoJSON coordinates
matchSchema.pre('validate', function () {
  if (this.totalCapacity !== undefined && this.registeredPlayers !== undefined) {
    this.availableSlots = this.totalCapacity - this.registeredPlayers
  }
  if (
    this.coordinates &&
    (!Array.isArray(this.coordinates.coordinates) || this.coordinates.coordinates.length === 0)
  ) {
    this.coordinates = undefined
  }
})

// Indexes for discovery, calendar, organizer, participant, geospatial, and sorted pagination queries
matchSchema.index({ location: 1, kickoffAt: 1, format: 1, skill: 1 })
matchSchema.index({ organizerId: 1, status: 1 })
matchSchema.index({ 'players.userId': 1, status: 1 })
matchSchema.index({ status: 1, kickoffAt: 1, availableSlots: 1 })
matchSchema.index({ createdAt: -1, _id: -1 })
matchSchema.index({ availableSlots: -1, kickoffAt: 1, _id: 1 })
matchSchema.index({ coordinates: '2dsphere' }, { sparse: true })
matchSchema.index({ title: 'text', venue: 'text', description: 'text' })

const Match = mongoose.model('Match', matchSchema)

module.exports = Match
