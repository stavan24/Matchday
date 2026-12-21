import { useState, useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import {
  CSidebar,
  CSidebarHeader,
  CSidebarBrand,
  CSidebarNav,
  CSidebarFooter,
  CNavItem,
  CButton,
} from '@coreui/react'

import CIcon from '@coreui/icons-react'

import {
  cilHome,
  cilFootball,
  cilPeople,
  cilCompass,
  cilPlus,
  cilCalendar,
  cilList,
  cilUser,
  cilSettings,
  cilMenu,
  cilChatBubble,
  cilX,
} from '@coreui/icons'
import { useAuth } from '../../context/useAuth'
import { useChat } from '../../context/useChat'

const Sidebar = ({ mobileOpen = false, onCloseMobile = () => {} }) => {
  const [unfoldable, setUnfoldable] = useState(false)
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const { summary } = useChat()
  const totalUnreadMessages = isAuthenticated ? summary?.totalUnread || 0 : 0

  const onCloseMobileRef = useRef(onCloseMobile)
  useEffect(() => {
    onCloseMobileRef.current = onCloseMobile
  }, [onCloseMobile])

  // Automatically close mobile drawer whenever route changes
  useEffect(() => {
    onCloseMobileRef.current()
  }, [location.pathname])

  // Allow closing drawer with Escape key on mobile/tablet
  useEffect(() => {
    if (!mobileOpen) return undefined
    const handleEsc = (e) => {
      if (e.key === 'Escape') onCloseMobile()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [mobileOpen, onCloseMobile])

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <CSidebar
        className={`border-end matchday-sidebar ${mobileOpen ? 'mobile-open' : ''}`}
        unfoldable={unfoldable}
        aria-label="Primary navigation"
      >

        {/* HEADER */}
        <CSidebarHeader className="matchday-header">

          <CSidebarBrand className="matchday-brand">

            <div className="matchday-logo">
              ⚽
            </div>

            <span className="matchday-title d-sidebar-narrow-none">
              MatchDay
            </span>

          </CSidebarBrand>

          <CButton
            className="sidebar-toggle"
            size="sm"
            variant="ghost"
            aria-label="Toggle compact sidebar"
            onClick={() => setUnfoldable(!unfoldable)}
          >
            <CIcon icon={cilMenu} />
          </CButton>

          <button
            type="button"
            className="sidebar-mobile-close"
            aria-label="Close navigation menu"
            onClick={onCloseMobile}
          >
            <CIcon icon={cilX} />
          </button>

        </CSidebarHeader>


      {/* NAVIGATION */}
      <CSidebarNav className="matchday-nav">

        {/* Navigation Section */}
        <div className="nav-section d-sidebar-narrow-none">
          Navigation
        </div>


        {/* DASHBOARD */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/"
            title="Dashboard"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilHome}
            />

            <span className="d-sidebar-narrow-none">
              Dashboard
            </span>
          </NavLink>
        </CNavItem>


        {/* FIND MATCHES */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/find-matches"
            title="Find Matches"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilFootball}
            />

            <span className="d-sidebar-narrow-none">
              Find Matches
            </span>
          </NavLink>
        </CNavItem>


        {/* COMMUNITY */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/community"
            title="Community"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilPeople}
            />

            <span className="d-sidebar-narrow-none">
              Community
            </span>
          </NavLink>
        </CNavItem>

        {/* DISCOVER PLAYERS */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/discover-players"
            title="Player Directory"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilCompass}
            />

            <span className="d-sidebar-narrow-none">
              Player Directory
            </span>
          </NavLink>
        </CNavItem>


        {/* CREATE MATCH */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/create-match"
            title="Create Match"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilPlus}
            />

            <span className="d-sidebar-narrow-none">
              Create Match
            </span>
          </NavLink>
        </CNavItem>


        {/* MY MATCHES */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/my-matches"
            title="My Matches"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilList}
            />

            <span className="d-sidebar-narrow-none">
              My Matches
            </span>
          </NavLink>
        </CNavItem>


        {/* CALENDAR */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/calendar"
            title="Calendar"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilCalendar}
            />

            <span className="d-sidebar-narrow-none">
              Calendar
            </span>
          </NavLink>
        </CNavItem>

        {/* MESSAGES */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/messages"
            title="Messages"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilChatBubble}
            />

            <span className="d-sidebar-narrow-none">
              Messages
              {totalUnreadMessages > 0 && (
                <span
                  className="badge bg-success ms-2"
                  style={{ fontSize: '0.68rem', borderRadius: '999px' }}
                >
                  {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages}
                </span>
              )}
            </span>
          </NavLink>
        </CNavItem>


        {/* MY PROFILE */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/profile"
            title="My Profile"
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilUser}
            />

            <span className="d-sidebar-narrow-none">
              My Profile
            </span>
          </NavLink>
        </CNavItem>

      </CSidebarNav>


      {/* BOTTOM PINNED SETTINGS FOOTER */}
      <CSidebarFooter className="matchday-footer">
        <CNavItem>
          <NavLink
            to="/settings"
            title="Settings"
            className={({ isActive }) =>
              `nav-link !no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilSettings}
            />

            <span className="d-sidebar-narrow-none">
              Settings
            </span>
          </NavLink>
        </CNavItem>
      </CSidebarFooter>

      </CSidebar>
    </>
  )
}

export default Sidebar
