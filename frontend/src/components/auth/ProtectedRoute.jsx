import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, authLoading } = useAuth()
  const location = useLocation()

  if (authLoading) {
    return (
      <div className="app-page-container">
        <div className="discovery-status-state" role="status" aria-live="polite">
          <div className="discovery-spinner" aria-hidden="true" />
          <h3 className="empty-state-title">Checking Session</h3>
          <p className="empty-state-description">
            Verifying your authentication status...
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

export default ProtectedRoute
