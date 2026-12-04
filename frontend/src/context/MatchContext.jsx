import { useState, useEffect } from 'react'
import { MatchContext } from './matchContextInstance'
import { MOCK_MATCHES } from '../data/mockMatches'

const INITIAL_FILTER = {
  location: 'All',
  date: 'All',
  format: 'All',
  skill: 'All',
  query: '',
}

const INITIAL_USER = {
  name: 'Alex Morgan',
  tag: '@alex_m10',
  city: 'Thane',
  preferredPosition: 'Midfielder',
  skillLevel: 'Intermediate',
  phone: '+91 98765 43210',
  bio: 'Passionate box-to-box midfielder looking for regular weeknight and weekend friendly turf matches in Thane & Mumbai.',
  matchesPlayed: 16,
  matchesOrganized: 3,
  rating: 4.8,
  notifications: true,
}

const INITIAL_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Match Slot Reserved',
    message: 'You have joined Weekend Morning 7v7 Classic in Bandra.',
    time: '20m ago',
    read: false,
    type: 'success',
  },
  {
    id: 'n2',
    title: 'Match Nearby in Thane',
    message: 'Friday Night 5v5 Turf Battle has 2 slots left.',
    time: '1h ago',
    read: false,
    type: 'info',
  },
  {
    id: 'n3',
    title: 'Kickoff Alert',
    message: 'Reminder: Match at Urban Sports Arena starts tomorrow at 7:00 AM.',
    time: '3h ago',
    read: true,
    type: 'alert',
  },
]

export const MatchProvider = ({ children }) => {
  // Matches state with local storage persistence
  const [matches, setMatches] = useState(() => {
    try {
      const saved = localStorage.getItem('matchday_matches')
      return saved ? JSON.parse(saved) : MOCK_MATCHES
    } catch {
      return MOCK_MATCHES
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('matchday_matches', JSON.stringify(matches))
    } catch (err) {
      console.warn('Storage save error:', err)
    }
  }, [matches])

  // User state with local storage persistence
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('matchday_user')
      return saved ? JSON.parse(saved) : INITIAL_USER
    } catch {
      return INITIAL_USER
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('matchday_user', JSON.stringify(user))
    } catch (err) {
      console.warn('Storage save error:', err)
    }
  }, [user])

  // Notifications state
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)

  // Lightweight Toast System
  const [toast, setToast] = useState(null)

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => {
      setToast(null)
    }, 3200)
  }

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const clearNotifications = () => {
    setNotifications([])
  }

  const resetToDemoData = () => {
    try {
      localStorage.removeItem('matchday_matches')
      localStorage.removeItem('matchday_user')
    } catch (err) {
      console.warn('Storage reset error:', err)
    }
    setMatches(MOCK_MATCHES)
    setUser(INITIAL_USER)
    showToast('Platform reset to initial demo data', 'info')
  }

  const [filter, setFilter] = useState(INITIAL_FILTER)
  const [selectedMatch, setSelectedMatch] = useState(null)

  const resetFilters = () => {
    setFilter(INITIAL_FILTER)
  }

  const toggleJoinMatch = (matchId) => {
    let actionTaken = null
    let targetMatchTitle = ''

    setMatches((prev) =>
      prev.map((match) => {
        if (match.id !== matchId) return match

        targetMatchTitle = match.title

        // Organizer cannot register as ordinary player in their own match
        if (match.isOrganized) return match

        const isCurrentlyJoined = match.isJoined

        if (isCurrentlyJoined) {
          // Leave match
          actionTaken = 'leave'
          const newRegistered = Math.max(0, match.registeredPlayers - 1)
          const updatedPlayers = (match.players || []).filter(
            (p) => p.name !== 'You' && p.name !== user.name
          )
          return {
            ...match,
            isJoined: false,
            registeredPlayers: newRegistered,
            availableSlots: match.totalCapacity - newRegistered,
            players: updatedPlayers,
          }
        } else {
          // Join match (only if slots available)
          if (match.availableSlots <= 0) return match
          actionTaken = 'join'

          const newRegistered = match.registeredPlayers + 1
          const updatedPlayers = [
            ...(match.players || []),
            {
              id: `user_${Date.now()}`,
              name: 'You',
              position: user.preferredPosition,
              number: 10,
            },
          ]
          return {
            ...match,
            isJoined: true,
            registeredPlayers: newRegistered,
            availableSlots: Math.max(0, match.totalCapacity - newRegistered),
            players: updatedPlayers,
          }
        }
      })
    )

    if (actionTaken === 'join') {
      showToast(`Reserved slot for ${targetMatchTitle}!`, 'success')
      setNotifications((prev) => [
        {
          id: `n_${Date.now()}`,
          title: 'Match Slot Reserved',
          message: `You joined "${targetMatchTitle}". See you on the pitch!`,
          time: 'Just now',
          read: false,
          type: 'success',
        },
        ...prev,
      ])
    } else if (actionTaken === 'leave') {
      showToast(`Left ${targetMatchTitle}. Slot opened up.`, 'info')
    }

    // Keep selectedMatch in sync if modal is open
    setSelectedMatch((prev) => {
      if (!prev || prev.id !== matchId) return prev
      if (prev.isOrganized) return prev

      const isCurrentlyJoined = prev.isJoined
      if (isCurrentlyJoined) {
        const newRegistered = Math.max(0, prev.registeredPlayers - 1)
        return {
          ...prev,
          isJoined: false,
          registeredPlayers: newRegistered,
          availableSlots: prev.totalCapacity - newRegistered,
          players: (prev.players || []).filter((p) => p.name !== 'You' && p.name !== user.name),
        }
      } else {
        if (prev.availableSlots <= 0) return prev
        const newRegistered = prev.registeredPlayers + 1
        return {
          ...prev,
          isJoined: true,
          registeredPlayers: newRegistered,
          availableSlots: Math.max(0, prev.totalCapacity - newRegistered),
          players: [
            ...(prev.players || []),
            {
              id: `user_${Date.now()}`,
              name: 'You',
              position: user.preferredPosition,
              number: 10,
            },
          ],
        }
      }
    })
  }

  const createMatch = (newMatchData) => {
    const totalCapacity = parseInt(newMatchData.totalCapacity, 10) || 10
    const rawFee = String(newMatchData.fee || '₹250').trim()
    const formattedFee = rawFee.toLowerCase().includes('free')
      ? 'Free'
      : rawFee.startsWith('₹')
        ? (rawFee.includes('/') ? rawFee : `${rawFee} / player`)
        : `₹${rawFee} / player`

    const newMatch = {
      id: `m_${Date.now()}`,
      title: newMatchData.title.trim(),
      venue: newMatchData.venue.trim(),
      address: newMatchData.address ? newMatchData.address.trim() : newMatchData.venue.trim(),
      location: newMatchData.location,
      date: newMatchData.date,
      time: newMatchData.time,
      duration: newMatchData.duration || '90 mins',
      format: newMatchData.format,
      skill: newMatchData.skill,
      totalCapacity,
      registeredPlayers: 0,
      availableSlots: totalCapacity,
      fee: formattedFee,
      priceValue: parseInt(String(rawFee).replace(/[^0-9]/g, ''), 10) || 0,
      organizer: {
        name: `${user.name} (You)`,
        avatar: '/avatar.svg',
        rating: 5.0,
        matchesHosted: user.matchesOrganized + 1,
        role: 'Host & Organizer',
      },
      players: [],
      description:
        newMatchData.description?.trim() ||
        'Casual friendly football match organized on MatchDay. All players welcome.',
      rules:
        newMatchData.rules?.trim() ||
        'Astro turf shoes or sneakers only. Please arrive 15 minutes before kickoff.',
      amenities:
        newMatchData.amenities && newMatchData.amenities.length > 0
          ? newMatchData.amenities
          : ['Bibs Provided', 'Match Ball', 'Drinking Water'],
      isJoined: false,
      isOrganized: true,
      status: 'upcoming',
    }

    setMatches((prev) => [newMatch, ...prev])
    setUser((prev) => ({
      ...prev,
      matchesOrganized: prev.matchesOrganized + 1,
    }))
    showToast(`Match "${newMatch.title}" published!`, 'success')

    setNotifications((prev) => [
      {
        id: `n_${Date.now()}`,
        title: 'Match Published',
        message: `Your match "${newMatch.title}" is now live for registrations.`,
        time: 'Just now',
        read: false,
        type: 'info',
      },
      ...prev,
    ])

    return newMatch
  }

  const cancelMatch = (matchId) => {
    setMatches((prev) => prev.filter((m) => m.id !== matchId))
    if (selectedMatch?.id === matchId) {
      setSelectedMatch(null)
    }
    showToast('Match cancelled and removed.', 'info')
  }

  const updateUser = (updatedData) => {
    setUser((prev) => ({ ...prev, ...updatedData }))
    showToast('Profile updated successfully!', 'success')
  }

  return (
    <MatchContext.Provider
      value={{
        matches,
        user,
        filter,
        setFilter,
        setSearchFilter: setFilter,
        resetFilters,
        selectedMatch,
        setSelectedMatch,
        toggleJoinMatch,
        createMatch,
        cancelMatch,
        updateUser,
        notifications,
        markAllNotificationsRead,
        clearNotifications,
        toast,
        setToast,
        showToast,
        resetToDemoData,
      }}
    >
      {children}
    </MatchContext.Provider>
  )
}
