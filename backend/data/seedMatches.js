const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })

const mongoose = require('mongoose')
const { connectDB } = require('../config/db')
const User = require('../models/User')
const Match = require('../models/Match')

const SEED_USERS = [
  {
    name: 'Rohan Sharma',
    tag: '@rohan_s8',
    email: 'rohan.sharma@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Thane',
    preferredPosition: 'Midfielder',
    skillLevel: 'Intermediate',
    bio: 'Regular 5v5 and 7v7 organizer in Hiranandani Estate, Thane.',
    matchesPlayed: 24,
    matchesOrganized: 2,
  },
  {
    name: 'Arjun Mehta',
    tag: '@arjun_m6',
    email: 'arjun.mehta@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Midfielder',
    skillLevel: 'Advanced',
    bio: 'Competitive morning turf player around Bandra and Santacruz.',
    matchesPlayed: 18,
    matchesOrganized: 1,
  },
  {
    name: 'Chirag Seth',
    tag: '@chirag_10',
    email: 'chirag.seth@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Navi Mumbai',
    preferredPosition: 'Forward',
    skillLevel: 'Beginner',
    bio: 'Weekend casual footballer hosting friendly beginner games in Vashi.',
    matchesPlayed: 12,
    matchesOrganized: 1,
  },
  {
    name: 'Tanmay Gaikwad',
    tag: '@tanmay_g',
    email: 'tanmay.gaikwad@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Thane',
    preferredPosition: 'Midfielder',
    skillLevel: 'Intermediate',
    bio: '11-a-side community coordinator at Dadoji Kondadev grounds.',
    matchesPlayed: 31,
    matchesOrganized: 1,
  },
  {
    name: 'Zaid Shaikh',
    tag: '@zaid_s10',
    email: 'zaid.shaikh@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Forward',
    skillLevel: 'Intermediate',
    bio: 'South Mumbai floodlit turf enthusiast.',
    matchesPlayed: 15,
    matchesOrganized: 1,
  },
  {
    name: 'Aakash Dave',
    tag: '@aakash_d4',
    email: 'aakash.dave@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Thane',
    preferredPosition: 'Defender',
    skillLevel: 'Intermediate',
    matchesPlayed: 14,
    matchesOrganized: 0,
  },
  {
    name: 'Sameer Khan',
    tag: '@sameer_k9',
    email: 'sameer.khan@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Thane',
    preferredPosition: 'Forward',
    skillLevel: 'Intermediate',
    matchesPlayed: 11,
    matchesOrganized: 0,
  },
  {
    name: 'Kunal Patel',
    tag: '@kunal_gk1',
    email: 'kunal.patel@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Thane',
    preferredPosition: 'Goalkeeper',
    skillLevel: 'Intermediate',
    matchesPlayed: 19,
    matchesOrganized: 0,
  },
  {
    name: 'Vikram Joshi',
    tag: '@vikram_j10',
    email: 'vikram.joshi@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Midfielder',
    skillLevel: 'Advanced',
    matchesPlayed: 20,
    matchesOrganized: 0,
  },
  {
    name: 'Devendra Nair',
    tag: '@devendra_n3',
    email: 'devendra.nair@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Defender',
    skillLevel: 'Advanced',
    matchesPlayed: 17,
    matchesOrganized: 0,
  },
  {
    name: 'Pranav Shah',
    tag: '@pranav_s7',
    email: 'pranav.shah@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Forward',
    skillLevel: 'Advanced',
    matchesPlayed: 16,
    matchesOrganized: 0,
  },
  {
    name: 'Mohit Agarwal',
    tag: '@mohit_gk1',
    email: 'mohit.agarwal@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Goalkeeper',
    skillLevel: 'Advanced',
    matchesPlayed: 22,
    matchesOrganized: 0,
  },
  {
    name: 'Harsh Vardhan',
    tag: '@harsh_v2',
    email: 'harsh.vardhan@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Navi Mumbai',
    preferredPosition: 'Defender',
    skillLevel: 'Beginner',
    matchesPlayed: 8,
    matchesOrganized: 0,
  },
  {
    name: 'Deepak Sawant',
    tag: '@deepak_gk1',
    email: 'deepak.sawant@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Navi Mumbai',
    preferredPosition: 'Goalkeeper',
    skillLevel: 'Beginner',
    matchesPlayed: 9,
    matchesOrganized: 0,
  },
  {
    name: 'Sanket Shinde',
    tag: '@sanket_s4',
    email: 'sanket.shinde@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Thane',
    preferredPosition: 'Defender',
    skillLevel: 'Intermediate',
    matchesPlayed: 13,
    matchesOrganized: 0,
  },
  {
    name: 'Swapnil Kadam',
    tag: '@swapnil_k9',
    email: 'swapnil.kadam@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Thane',
    preferredPosition: 'Forward',
    skillLevel: 'Intermediate',
    matchesPlayed: 15,
    matchesOrganized: 0,
  },
  {
    name: 'Arman Merchant',
    tag: '@arman_m7',
    email: 'arman.merchant@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Midfielder',
    skillLevel: 'Intermediate',
    matchesPlayed: 14,
    matchesOrganized: 0,
  },
  {
    name: 'Rehan Qureshi',
    tag: '@rehan_q3',
    email: 'rehan.qureshi@matchday.demo',
    avatar: '/avatar.svg',
    city: 'Mumbai',
    preferredPosition: 'Defender',
    skillLevel: 'Intermediate',
    matchesPlayed: 10,
    matchesOrganized: 0,
  },
]

const buildDateAt = (daysFromToday, hours, minutes) => {
  const d = new Date()
  d.setDate(d.getDate() + daysFromToday)
  d.setHours(hours, minutes, 0, 0)
  return d
}

const getWeekendOffsets = () => {
  const day = new Date().getDay()
  if (day === 6) return { saturday: 0, sunday: 1 }
  if (day === 0) return { saturday: 0, sunday: 0 }
  return { saturday: 6 - day, sunday: 7 - day }
}

const toPlayerEntry = (user, jerseyNumber) => ({
  userId: user._id,
  name: user.name,
  position: user.preferredPosition,
  number: jerseyNumber,
})

const buildSeedMatches = (usersByEmail) => {
  const u = (email) => {
    const found = usersByEmail.get(email)
    if (!found) {
      throw new Error(`Missing seeded user for email: ${email}`)
    }
    return found
  }

  const weekend = getWeekendOffsets()

  const rohan = u('rohan.sharma@matchday.demo')
  const arjun = u('arjun.mehta@matchday.demo')
  const chirag = u('chirag.seth@matchday.demo')
  const tanmay = u('tanmay.gaikwad@matchday.demo')
  const zaid = u('zaid.shaikh@matchday.demo')

  const aakash = u('aakash.dave@matchday.demo')
  const sameer = u('sameer.khan@matchday.demo')
  const kunal = u('kunal.patel@matchday.demo')
  const vikram = u('vikram.joshi@matchday.demo')
  const devendra = u('devendra.nair@matchday.demo')
  const pranav = u('pranav.shah@matchday.demo')
  const mohit = u('mohit.agarwal@matchday.demo')
  const harsh = u('harsh.vardhan@matchday.demo')
  const deepak = u('deepak.sawant@matchday.demo')
  const sanket = u('sanket.shinde@matchday.demo')
  const swapnil = u('swapnil.kadam@matchday.demo')
  const arman = u('arman.merchant@matchday.demo')
  const rehan = u('rehan.qureshi@matchday.demo')

  return [
    {
      title: 'Friday Night 5v5 Turf Battle',
      venue: 'Kick Off Sports Arena, Hiranandani Estate',
      address: 'Near TCS Olympus, Hiranandani Estate, Thane West',
      location: 'Thane',
      kickoffAt: buildDateAt(0, 20, 0),
      time: '8:00 PM - 9:30 PM',
      duration: '90 mins',
      format: '5v5',
      skill: 'Intermediate',
      totalCapacity: 10,
      registeredPlayers: 5,
      fee: '₹250 / player',
      priceValue: 250,
      organizerId: rohan._id,
      organizer: {
        name: rohan.name,
        avatar: rohan.avatar,
        rating: 4.9,
        matchesHosted: 24,
        role: 'Organizer',
      },
      description:
        'Fast-paced 5v5 casual friendly match under floodlights. FIFA-approved astroturf with shock-pad underlay. Bibs and match balls provided.',
      instructions: 'Report at turf gate 10 minutes before kickoff.',
      rules: 'Astro turf footwear only. No metal studs. Arrive 15 minutes before kickoff.',
      amenities: ['Floodlights', 'Changing Rooms', 'Drinking Water', 'Parking', 'Bibs Provided'],
      players: [
        toPlayerEntry(aakash, 4),
        toPlayerEntry(sameer, 9),
        toPlayerEntry(kunal, 1),
        toPlayerEntry(vikram, 10),
        toPlayerEntry(sanket, 5),
      ],
      status: 'upcoming',
    },
    {
      title: 'Weekend Morning 7v7 Classic',
      venue: 'Urban Sports Arena, Bandra West',
      address: 'Near Mehboob Studio, Bandra West, Mumbai',
      location: 'Mumbai',
      kickoffAt: buildDateAt(1, 7, 0),
      time: '7:00 AM - 8:30 AM',
      duration: '90 mins',
      format: '7v7',
      skill: 'Advanced',
      totalCapacity: 14,
      registeredPlayers: 6,
      fee: '₹350 / player',
      priceValue: 350,
      organizerId: arjun._id,
      organizer: {
        name: arjun.name,
        avatar: arjun.avatar,
        rating: 4.8,
        matchesHosted: 18,
        role: 'Organizer',
      },
      description:
        'High-intensity 7v7 match for experienced ballers. Good tactical spacing, clean physical play, and rolling substitutions.',
      instructions: 'Bring dark and white jerseys.',
      rules: 'High intensity match. Bibs and match balls provided.',
      amenities: ['Pro Turf', 'Bibs Provided', 'Match Ball', 'Showers', 'First Aid'],
      players: [
        toPlayerEntry(devendra, 3),
        toPlayerEntry(pranav, 7),
        toPlayerEntry(mohit, 1),
        toPlayerEntry(vikram, 8),
        toPlayerEntry(arman, 14),
        toPlayerEntry(rehan, 2),
      ],
      status: 'upcoming',
    },
    {
      title: 'Casual Sunset 5v5 Friendly',
      venue: 'Astro Park Sports Club, Sector 15 Vashi',
      address: 'Plot 4, Sector 15, Near Palm Beach Galleria, Vashi, Navi Mumbai',
      location: 'Navi Mumbai',
      kickoffAt: buildDateAt(weekend.saturday, 18, 0),
      time: '6:00 PM - 7:30 PM',
      duration: '90 mins',
      format: '5v5',
      skill: 'Beginner',
      totalCapacity: 10,
      registeredPlayers: 4,
      fee: '₹200 / player',
      priceValue: 200,
      organizerId: chirag._id,
      organizer: {
        name: chirag.name,
        avatar: chirag.avatar,
        rating: 4.7,
        matchesHosted: 12,
        role: 'Host',
      },
      description:
        'Relaxed friendly kickabout for beginners and casual players returning to football. Fair play first with a welcoming squad vibe.',
      instructions: 'Beginners welcome; teams balanced at pitch side.',
      rules: 'Casual play, no slide tackles.',
      amenities: ['Cafeteria', 'Drinking Water', 'Parking', 'Bibs Provided'],
      players: [
        toPlayerEntry(harsh, 2),
        toPlayerEntry(deepak, 1),
        toPlayerEntry(aakash, 5),
        toPlayerEntry(sameer, 11),
      ],
      status: 'upcoming',
    },
    {
      title: 'Thane Central 11v11 Full Pitch Showdown',
      venue: 'Dadoji Kondadev Stadium Outer Ground',
      address: 'Kharkar Alley, Near Thane Railway Station, Thane West',
      location: 'Thane',
      kickoffAt: buildDateAt(weekend.sunday, 16, 30),
      time: '4:30 PM - 6:30 PM',
      duration: '120 mins',
      format: '11v11',
      skill: 'Intermediate',
      totalCapacity: 22,
      registeredPlayers: 5,
      fee: '₹300 / player',
      priceValue: 300,
      organizerId: tanmay._id,
      organizer: {
        name: tanmay.name,
        avatar: tanmay.avatar,
        rating: 4.9,
        matchesHosted: 31,
        role: 'Organizer',
      },
      description:
        'Full 11-a-side pitch experience on natural grass with official dimensions. 90-minute match (45x2) with rolling substitutions.',
      instructions: 'Shin guards mandatory.',
      rules: 'Full 90 minutes with rolling substitutions.',
      amenities: ['Full Grass Pitch', 'Referee', 'Water Stations', 'Dressing Room'],
      players: [
        toPlayerEntry(sanket, 4),
        toPlayerEntry(swapnil, 9),
        toPlayerEntry(kunal, 1),
        toPlayerEntry(aakash, 5),
        toPlayerEntry(sameer, 11),
      ],
      status: 'upcoming',
    },
    {
      title: 'South Mumbai Midweek Under Lights',
      venue: 'Cooperage Football Ground, Colaba',
      address: 'Maharshi Karve Rd, Nariman Point, Colaba, Mumbai',
      location: 'Mumbai',
      kickoffAt: buildDateAt(0, 21, 0),
      time: '9:00 PM - 10:30 PM',
      duration: '90 mins',
      format: '7v7',
      skill: 'Intermediate',
      totalCapacity: 14,
      registeredPlayers: 14,
      fee: '₹400 / player',
      priceValue: 400,
      organizerId: zaid._id,
      organizer: {
        name: zaid.name,
        avatar: zaid.avatar,
        rating: 4.6,
        matchesHosted: 9,
        role: 'Organizer',
      },
      description:
        'Late evening floodlit turf game in South Mumbai. Fast tempo session currently at full capacity.',
      instructions: 'Full squad locked; arrive 15 mins early.',
      rules: 'Match at full capacity. Turf shoes only.',
      amenities: ['Iconic Venue', 'Floodlights', 'Seating Stands', 'Locker Room'],
      players: [
        toPlayerEntry(arman, 7),
        toPlayerEntry(rehan, 3),
        toPlayerEntry(mohit, 1),
        toPlayerEntry(devendra, 4),
        toPlayerEntry(pranav, 9),
        toPlayerEntry(vikram, 10),
        toPlayerEntry(rohan, 8),
        toPlayerEntry(arjun, 6),
        toPlayerEntry(chirag, 11),
        toPlayerEntry(tanmay, 14),
        toPlayerEntry(aakash, 2),
        toPlayerEntry(sameer, 15),
        toPlayerEntry(kunal, 12),
        toPlayerEntry(sanket, 5),
      ],
      status: 'upcoming',
    },
    {
      title: 'Sunday Morning Turf Derby (Completed)',
      venue: 'Golden Astro Turf, Thane West',
      address: 'Opp. Viviana Mall, Eastern Express Highway, Thane West',
      location: 'Thane',
      kickoffAt: buildDateAt(-7, 7, 30),
      time: '7:30 AM - 9:00 AM',
      duration: '90 mins',
      format: '5v5',
      skill: 'Intermediate',
      totalCapacity: 10,
      registeredPlayers: 4,
      fee: '₹220 / player',
      priceValue: 220,
      organizerId: rohan._id,
      organizer: {
        name: rohan.name,
        avatar: rohan.avatar,
        rating: 4.9,
        matchesHosted: 24,
        role: 'Organizer',
      },
      description:
        'Completed friendly derby session ended 6 - 4 with balanced teams and great sportsmanship.',
      instructions: '',
      rules: 'Completed friendly match.',
      amenities: ['Floodlights', 'Drinking Water', 'Parking'],
      players: [
        toPlayerEntry(aakash, 4),
        toPlayerEntry(sameer, 9),
        toPlayerEntry(kunal, 1),
        toPlayerEntry(swapnil, 7),
      ],
      status: 'past',
    },
  ]
}

const seedDatabase = async () => {
  const conn = await connectDB()
  if (!conn.connected) {
    throw new Error('Cannot seed database without an active MongoDB connection.')
  }

  let usersInserted = 0
  let usersReused = 0
  const usersByEmail = new Map()

  for (const userData of SEED_USERS) {
    let existing = await User.findOne({ email: userData.email.toLowerCase() })
    if (!existing) {
      existing = await User.create(userData)
      usersInserted += 1
    } else {
      usersReused += 1
    }
    usersByEmail.set(existing.email, existing)
  }

  const seedMatches = buildSeedMatches(usersByEmail)
  let matchesInserted = 0
  let matchesSkipped = 0

  for (const matchData of seedMatches) {
    const existingMatch = await Match.findOne({
      title: matchData.title,
      venue: matchData.venue,
    })

    if (!existingMatch) {
      await Match.create(matchData)
      matchesInserted += 1
    } else {
      matchesSkipped += 1
    }
  }

  return {
    usersInserted,
    usersReused,
    totalUsers: await User.countDocuments(),
    matchesInserted,
    matchesSkipped,
    totalMatches: await Match.countDocuments(),
  }
}

if (require.main === module) {
  seedDatabase()
    .then(async (summary) => {
      console.log('✅ [Seed] Database seeding complete:', JSON.stringify(summary))
      await mongoose.connection.close()
      process.exit(0)
    })
    .catch(async (err) => {
      console.error('❌ [Seed] Failed:', err.message)
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close()
      }
      process.exit(1)
    })
}

module.exports = {
  SEED_USERS,
  buildSeedMatches,
  seedDatabase,
}
