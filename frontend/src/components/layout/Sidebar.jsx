import { useState } from 'react'
import { NavLink } from 'react-router-dom'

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
  cilPeople,
  cilPlus,
  cilCalendar,
  cilList,
  cilUser,
  cilSettings,
  cilMenu,
} from '@coreui/icons'

const Sidebar = () => {
  const [unfoldable, setUnfoldable] = useState(false)

  return (
    <CSidebar
      className="border-end matchday-sidebar"
      unfoldable={unfoldable}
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
          onClick={() => setUnfoldable(!unfoldable)}
        >
          <CIcon icon={cilMenu} />
        </CButton>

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
            className={({ isActive }) =>
              `!no-underline !text-inherit ${isActive ? 'active' : ''}`
            }
          >
            <CIcon
              customClassName="nav-icon"
              icon={cilPeople}
            />

            <span className="d-sidebar-narrow-none">
              Find Matches
            </span>
          </NavLink>
        </CNavItem>


        {/* CREATE MATCH */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/create-match"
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


        {/* MY PROFILE */}
        <CNavItem className="!mb-2">
          <NavLink
            to="/profile"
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
  )
}

export default Sidebar
