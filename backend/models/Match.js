const mongoose = require('mongoose')

const playerSubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    position: {
      type: String,
      enum: ['Forward', 'Midfielder', 'Defender', 'Goalkeeper', 'Player'],
      default: 'Player',
    },
    number: {
      type: Number,
      default: 10,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
)

const matchSchema = new mongoose.Schema(
  {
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
    },
    address: {
      type: String,
      required: [true, 'Venue address is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      enum: {
        values: ['Thane', 'Mumbai', 'Navi Mumbai'],
        message: '{VALUE} is not a supported location',
      },
    },
    date: {
      type: String,
      required: [true, 'Match date is required'],
      trim: true,
    },
    time: {
      type: String,
      required: [true, 'Match time slot is required'],
      trim: true,
    },
    duration: {
      type: String,
      default: '90 mins',
      trim: true,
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
    totalCapacity: {
      type: Number,
      required: [true, 'Total player capacity is required'],
      min: [4, 'Capacity must be at least 4 players'],
      max: [50, 'Capacity cannot exceed 50 players'],
      default: 10,
    },
    registeredPlayers: {
      type: Number,
      default: 0,
      min: [0, 'Registered players cannot be negative'],
    },
    availableSlots: {
      type: Number,
      default: 10,
      min: [0, 'Available slots cannot be negative'],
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
    organizer: {
      name: {
        type: String,
        required: [true, 'Organizer name is required'],
        default: 'Alex Morgan',
      },
      avatar: {
        type: String,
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
        default: 1,
      },
      role: {
        type: String,
        default: 'Host & Organizer',
      },
    },
    players: [playerSubSchema],
    description: {
      type: String,
      required: [true, 'Match description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    rules: {
      type: String,
      default: 'Astro turf shoes only. Arrive 15 minutes before kickoff.',
      trim: true,
    },
    amenities: {
      type: [String],
      default: ['Bibs Provided', 'Match Ball', 'Drinking Water'],
    },
    status: {
      type: String,
      enum: ['upcoming', 'ongoing', 'completed', 'cancelled', 'past'],
      default: 'upcoming',
    },
    isOrganized: {
      type: Boolean,
      default: false,
    },
    isJoined: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
)

// Auto-calculate availableSlots before saving
matchSchema.pre('save', function (next) {
  if (this.totalCapacity !== undefined && this.registeredPlayers !== undefined) {
    this.availableSlots = Math.max(0, this.totalCapacity - this.registeredPlayers)
  }
  next()
})

// Index fields for fast filtering and searching
matchSchema.index({ location: 1, date: 1, format: 1, skill: 1 })
matchSchema.index({ title: 'text', venue: 'text', description: 'text' })

const Match = mongoose.model('Match', matchSchema)

module.exports = Match

