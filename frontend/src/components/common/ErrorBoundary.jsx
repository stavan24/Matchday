import { Component } from 'react'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred.',
    }
  }

  handleReload = () => {
    window.location.reload()
  }

  handleGoHome = () => {
    this.setState({ hasError: false, message: '' })
    window.location.assign('/')
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="not-found-page" role="alert">
          <div className="not-found-card">
            <div className="not-found-ball" aria-hidden="true">
              ⚽
            </div>
            <span className="not-found-code">Something went wrong</span>
            <h1 className="not-found-title">Unable to render this view</h1>
            <p className="not-found-desc">
              MatchDay encountered an unexpected client error. Reload the page or return to your
              dashboard to continue.
            </p>
            <div className="not-found-actions">
              <button
                type="button"
                className="dashboard-btn find-btn"
                onClick={this.handleReload}
              >
                Reload Page
              </button>
              <button
                type="button"
                className="dashboard-btn create-btn"
                onClick={this.handleGoHome}
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
