import CIcon from '@coreui/icons-react'
import { cilCheckCircle, cilInfo, cilWarning, cilX } from '@coreui/icons'
import { useMatches } from '../../context/useMatches'

const Toast = () => {
  const { toast, setToast } = useMatches()

  if (!toast) return null

  const icon =
    toast.type === 'error'
      ? cilWarning
      : toast.type === 'info'
        ? cilInfo
        : cilCheckCircle

  return (
    <div className={`matchday-toast toast-${toast.type || 'success'}`} role="status">
      <CIcon icon={icon} className="toast-icon" />
      <span className="toast-message">{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        onClick={() => setToast(null)}
        aria-label="Close notification"
      >
        <CIcon icon={cilX} />
      </button>
    </div>
  )
}

export default Toast

