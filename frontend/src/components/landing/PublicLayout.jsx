import LandingNavbar from './LandingNavbar'
import LandingFooter from './LandingFooter'

const PublicLayout = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary overflow-x-hidden">
      <LandingNavbar />
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>
      <LandingFooter />
    </div>
  )
}

export default PublicLayout
