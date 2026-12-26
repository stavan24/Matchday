import './App.css'

import { Suspense, lazy, useState, useCallback } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { MatchProvider } from './context/MatchContext'
import { NotificationProvider } from './context/NotificationContext'
import { ChatProvider } from './context/ChatContext'
import { ThemeProvider } from './context/ThemeContext'
import { useAuth } from './context/useAuth'

import Sidebar from './components/layout/Sidebar'
import Navbar from './components/layout/Navbar'
import MobileBottomNav from './components/layout/MobileBottomNav'
import Toast from './components/common/Toast'
import ErrorBoundary from './components/common/ErrorBoundary'
import ProtectedRoute from './components/auth/ProtectedRoute'
import GoogleOneTap from './components/auth/GoogleOneTap'
import LandingLogo from './components/landing/LandingLogo'

import LandingPage from './pages/LandingPage'
import About from './pages/About'
import HowItWorks from './pages/HowItWorks'
import OrganizeMatch from './pages/OrganizeMatch'
import CityLandingPage from './pages/CityLandingPage'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const FindMatches = lazy(() => import('./pages/FindMatches'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Community = lazy(() => import('./pages/Community'))
const DiscoverPlayers = lazy(() => import('./pages/DiscoverPlayers'))
const CreateMatch = lazy(() => import('./pages/CreateMatch'))
const MyMatches = lazy(() => import('./pages/MyMatches'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Settings = lazy(() => import('./pages/Settings'))
const PlayerProfile = lazy(() => import('./pages/PlayerProfile'))
const PublicPlayerProfile = lazy(() => import('./pages/PublicPlayerProfile'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Messages = lazy(() => import('./pages/Messages'))
const NotFound = lazy(() => import('./pages/NotFound'))

const RouteFallback = () => (
  <div className="app-page-container">
    <div className="discovery-status-state" role="status" aria-live="polite">
      <div className="discovery-spinner" aria-hidden="true" />
      <p className="empty-state-description">Loading view...</p>
    </div>
  </div>
)

const HomeRoute = () => {
  const { isAuthenticated, authLoading } = useAuth()

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-on-surface px-4">
        <div className="discovery-status-state" role="status" aria-live="polite" style={{ maxWidth: '420px', width: '100%' }}>
          <div className="discovery-spinner" aria-hidden="true" />
          <h2 className="empty-state-title">Loading MatchDay</h2>
          <p className="empty-state-description">Restoring your session and pitch dashboard...</p>
        </div>
      </div>
    )
  }

  return isAuthenticated ? <Dashboard /> : <LandingPage />
}

const GuestAuthHeader = ({ pathname }) => (
  <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-outline">
    <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-2xl h-16 flex items-center justify-between gap-gutter-md">
      <LandingLogo size={26} to="/" />
      <div className="flex items-center gap-gutter-sm">
        {pathname !== '/login' && (
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-surface-container border border-outline text-on-surface hover:bg-surface-hover transition-colors no-underline font-label text-label-md"
          >
            Sign In
          </Link>
        )}
        {pathname !== '/register' && (
          <Link
            to="/register"
            className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors no-underline font-label text-label-md font-semibold"
          >
            Get Started
          </Link>
        )}
      </div>
    </div>
  </header>
)

export const AppRoutes = () => (
  <ErrorBoundary>
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/about" element={<About />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/organize-match" element={<OrganizeMatch />} />
        <Route path="/cities/:citySlug" element={<CityLandingPage />} />
        <Route path="/find-matches" element={<FindMatches />} />
        <Route
          path="/community"
          element={
            <ProtectedRoute>
              <Community />
            </ProtectedRoute>
          }
        />
        <Route
          path="/discover-players"
          element={
            <ProtectedRoute>
              <DiscoverPlayers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/create-match"
          element={
            <ProtectedRoute>
              <CreateMatch />
            </ProtectedRoute>
          }
        />
        <Route path="/my-matches" element={<MyMatches />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <PlayerProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <Messages />
            </ProtectedRoute>
          }
        />
        <Route path="/players/:id" element={<PublicPlayerProfile />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </ErrorBoundary>
)

const PUBLIC_LAYOUT_ROUTES = ['/about', '/how-it-works', '/organize-match']

const isStandalonePublicRoute = (pathname, isAuthenticated) => {
  if (pathname === '/' && !isAuthenticated) return true
  if (PUBLIC_LAYOUT_ROUTES.includes(pathname)) return true
  if (pathname.startsWith('/cities/')) return true
  return false
}

export const AppShell = () => {
  const { isAuthenticated, authLoading } = useAuth()
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const handleCloseMobileNav = useCallback(() => setMobileNavOpen(false), [])
  const handleToggleMobileNav = useCallback(() => setMobileNavOpen((prev) => !prev), [])

  const isGuestHome = isStandalonePublicRoute(location.pathname, isAuthenticated)
  const isGuestAuthRoute =
    (location.pathname === '/login' || location.pathname === '/register') &&
    (!isAuthenticated || authLoading)

  if (isGuestHome) {
    return (
      <>
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <AppRoutes />
      </>
    )
  }

  if (isGuestAuthRoute) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-on-surface">
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <GuestAuthHeader pathname={location.pathname} />
        <main id="main-content" className="flex-1 px-4 py-6" tabIndex={-1}>
          <AppRoutes />
        </main>
      </div>
    )
  }

  return (
    <>
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={handleCloseMobileNav} />

      <main id="main-content" className="matchday-main" tabIndex={-1}>
        <Navbar mobileNavOpen={mobileNavOpen} onOpenMobileNav={handleToggleMobileNav} />
        <AppRoutes />
      </main>
      <MobileBottomNav />
    </>
  )
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <NotificationProvider>
          <ChatProvider>
            <MatchProvider>
              <BrowserRouter>
                <GoogleOneTap />
                <AppShell />
                <Toast />
              </BrowserRouter>
            </MatchProvider>
          </ChatProvider>
        </NotificationProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App
