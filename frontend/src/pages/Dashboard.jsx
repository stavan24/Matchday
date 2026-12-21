import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilLocationPin,
  cilCalendar,
  cilFootball,
  cilChart,
  cilSearch,
  cilChevronBottom,
} from '@coreui/icons'
import { useMatches } from '../context/useMatches'

const Dashboard = () => {
  const [location, setLocation] = useState('Thane')
  const [date, setDate] = useState('Today')
  const [format, setFormat] = useState('5v5')
  const [skill, setSkill] = useState('Intermediate')

  const [openDropdown, setOpenDropdown] = useState(null)
  const navigate = useNavigate()
  const { setFilter } = useMatches()

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!openDropdown) return
    const handleOutside = (e) => {
      if (!e.target.closest('.finder-field')) {
        setOpenDropdown(null)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenDropdown(null)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [openDropdown])

  const handleTriggerKeyDown = (field) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setOpenDropdown((prev) => (prev === field ? null : field))
    } else if (e.key === 'Escape') {
      setOpenDropdown(null)
    }
  }

  const handleSearch = () => {
    setFilter({
      location,
      date,
      format,
      skill,
      query: '',
    })

    const params = new URLSearchParams()
    if (location && location !== 'All') params.set('location', location)
    if (date && date !== 'All') params.set('date', date)
    if (format && format !== 'All') params.set('format', format)
    if (skill && skill !== 'All') params.set('skill', skill)

    navigate(`/find-matches?${params.toString()}`)
  }

  return (
    <div className="dashboard">

      {/* WELCOME SECTION */}
      <div className="dashboard-heading-row">

        <div className="heading-text">
          <h1>Welcome back!</h1>
          <br />
          <h1><b>Ready for your next match??</b></h1>
          <h3>
            Find your next game or create one for your squad.
          </h3>
        </div>

        <div className="dashboard-actions">

          <Link to="/find-matches" className="dashboard-btn find-btn">
            Find Matches
          </Link>

          <Link to="/create-match" className="dashboard-btn create-btn">
            + Create Match
          </Link>

        </div>

      </div>


      {/* MATCH FINDER */}
      <section className="match-finder">

        


        <div className="match-finder-fields">

          {/* LOCATION */}
          <div className="finder-field">

            <label>Location</label>

            <div
              role="button"
              tabIndex={0}
              aria-expanded={openDropdown === 'location'}
              aria-haspopup="listbox"
              className="finder-select"
              onKeyDown={handleTriggerKeyDown('location')}
              onClick={() =>
                setOpenDropdown(
                  openDropdown === 'location' ? null : 'location'
                )
              }
            >

              <CIcon
                icon={cilLocationPin}
                className="finder-icon"
              />

              <span>{location}</span>

              <CIcon
                icon={cilChevronBottom}
                className="finder-chevron"
              />

            </div>

            {openDropdown === 'location' && (
              <div className="finder-dropdown">

                <div
                  onClick={() => {
                    setLocation('Thane')
                    setOpenDropdown(null)
                  }}
                >
                  Thane
                </div>

                <div
                  onClick={() => {
                    setLocation('Mumbai')
                    setOpenDropdown(null)
                  }}
                >
                  Mumbai
                </div>

                <div
                  onClick={() => {
                    setLocation('Navi Mumbai')
                    setOpenDropdown(null)
                  }}
                >
                  Navi Mumbai
                </div>

              </div>
            )}

          </div>


          {/* DATE */}
          <div className="finder-field">

            <label>Date</label>

            <div
              role="button"
              tabIndex={0}
              aria-expanded={openDropdown === 'date'}
              aria-haspopup="listbox"
              className="finder-select"
              onKeyDown={handleTriggerKeyDown('date')}
              onClick={() =>
                setOpenDropdown(
                  openDropdown === 'date' ? null : 'date'
                )
              }
            >

              <CIcon
                icon={cilCalendar}
                className="finder-icon"
              />

              <span>{date}</span>

              <CIcon
                icon={cilChevronBottom}
                className="finder-chevron"
              />

            </div>

            {openDropdown === 'date' && (
              <div className="finder-dropdown">

                <div
                  onClick={() => {
                    setDate('Today')
                    setOpenDropdown(null)
                  }}
                >
                  Today
                </div>

                <div
                  onClick={() => {
                    setDate('Tomorrow')
                    setOpenDropdown(null)
                  }}
                >
                  Tomorrow
                </div>

                <div
                  onClick={() => {
                    setDate('This Weekend')
                    setOpenDropdown(null)
                  }}
                >
                  This Weekend
                </div>

              </div>
            )}

          </div>


          {/* FORMAT */}
          <div className="finder-field">

            <label>Format</label>

            <div
              role="button"
              tabIndex={0}
              aria-expanded={openDropdown === 'format'}
              aria-haspopup="listbox"
              className="finder-select"
              onKeyDown={handleTriggerKeyDown('format')}
              onClick={() =>
                setOpenDropdown(
                  openDropdown === 'format' ? null : 'format'
                )
              }
            >

              <CIcon
                icon={cilFootball}
                className="finder-icon"
              />

              <span>{format}</span>

              <CIcon
                icon={cilChevronBottom}
                className="finder-chevron"
              />

            </div>

            {openDropdown === 'format' && (
              <div className="finder-dropdown">

                <div
                  onClick={() => {
                    setFormat('5v5')
                    setOpenDropdown(null)
                  }}
                >
                  5v5
                </div>

                <div
                  onClick={() => {
                    setFormat('7v7')
                    setOpenDropdown(null)
                  }}
                >
                  7v7
                </div>

                <div
                  onClick={() => {
                    setFormat('11v11')
                    setOpenDropdown(null)
                  }}
                >
                  11v11
                </div>

              </div>
            )}

          </div>


          {/* SKILL */}
          <div className="finder-field">

            <label>Skill Level</label>

            <div
              role="button"
              tabIndex={0}
              aria-expanded={openDropdown === 'skill'}
              aria-haspopup="listbox"
              className="finder-select"
              onKeyDown={handleTriggerKeyDown('skill')}
              onClick={() =>
                setOpenDropdown(
                  openDropdown === 'skill' ? null : 'skill'
                )
              }
            >

              <CIcon
                icon={cilChart}
                className="finder-icon"
              />

              <span>{skill}</span>

              <CIcon
                icon={cilChevronBottom}
                className="finder-chevron"
              />

            </div>

            {openDropdown === 'skill' && (
              <div className="finder-dropdown">

                <div
                  onClick={() => {
                    setSkill('Beginner')
                    setOpenDropdown(null)
                  }}
                >
                  Beginner
                </div>

                <div
                  onClick={() => {
                    setSkill('Intermediate')
                    setOpenDropdown(null)
                  }}
                >
                  Intermediate
                </div>

                <div
                  onClick={() => {
                    setSkill('Advanced')
                    setOpenDropdown(null)
                  }}
                >
                  Advanced
                </div>

              </div>
            )}

          </div>


          {/* SEARCH BUTTON */}
          <button
            className="finder-search-btn"
            onClick={handleSearch}
          >
            <CIcon icon={cilSearch} />
            Search
          </button>

        </div>

      </section>

    </div>
  )
}

export default Dashboard