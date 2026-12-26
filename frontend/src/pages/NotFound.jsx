import { Link } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilHome, cilSearch } from '@coreui/icons'
import Seo from '../components/seo/Seo'

const NotFound = () => {
  return (
    <div className="not-found-page">
      <Seo
        title="Page Not Found | MatchDay"
        description="The requested page could not be found on MatchDay."
        canonicalPath={null}
        noindex
      />
      <div className="not-found-card">
        <div className="not-found-ball">⚽</div>
        <div className="not-found-code">404</div>
        <h1 className="not-found-title">Flag Raised — Offside!</h1>
        <p className="not-found-desc">
          The page or match route you are looking for has been moved, substituted, or does not exist
          on the pitch.
        </p>

        <div className="not-found-actions">
          <Link to="/" className="dashboard-btn find-btn">
            <CIcon icon={cilHome} className="me-2" style={{ width: '15px', height: '15px' }} />
            Back to Dashboard
          </Link>
          <Link to="/find-matches" className="dashboard-btn create-btn">
            <CIcon icon={cilSearch} className="me-2" style={{ width: '15px', height: '15px' }} />
            Discover Matches
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFound

