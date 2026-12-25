import { NavLink, useLocation } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilHome,
  cilFootball,
  cilPlus,
  cilChatBubble,
  cilUser,
} from '@coreui/icons'
import { useAuth } from '../../context/useAuth'
import { useChat } from '../../context/useChat'

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: cilHome, end: true },
  { to: '/find-matches', label: 'Explore', icon: cilFootball },
  { to: '/create-match', label: 'Host', icon: cilPlus, isPrimaryHost: true },
  { to: '/messages', label: 'Chats', icon: cilChatBubble, showUnread: true },
  { to: '/profile', label: 'Profile', icon: cilUser, matchSettings: true },
]

const MobileBottomNav = () => {
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const { summary } = useChat()
  const unreadMessages = isAuthenticated ? summary?.totalUnread || 0 : 0

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {NAV_ITEMS.map(({ to, label, icon, end, showUnread, isPrimaryHost, matchSettings }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => {
            const active =
              isActive || (matchSettings && location.pathname === '/settings')
            return `mobile-bottom-nav-item ${active ? 'is-active' : ''} ${
              isPrimaryHost ? 'is-host-item' : ''
            }`
          }}
        >
          <span className="mobile-bottom-nav-icon-wrap">
            <CIcon icon={icon} className="mobile-bottom-nav-icon" />
            {showUnread && unreadMessages > 0 && (
              <span className="mobile-bottom-nav-badge" aria-label={`${unreadMessages} unread messages`}>
                {unreadMessages > 99 ? '99+' : unreadMessages}
              </span>
            )}
          </span>
          <span className="mobile-bottom-nav-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default MobileBottomNav
