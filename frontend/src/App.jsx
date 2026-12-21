import './App.css'

import { Suspense, lazy, useState, useCallback } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { MatchProvider } from './context/MatchContext'
import { NotificationProvider } from './context/NotificationContext'
import { ChatProvider } from './context/ChatContext'
import { ThemeProvider } from './context/ThemeContext'

import Sidebar from './components/layout/Sidebar'
import Navbar from './components/layout/Navbar'
import Toast from './components/common/Toast'
import ErrorBoundary from './components/common/ErrorBoundary'
import ProtectedRoute from './components/auth/ProtectedRoute'
import GoogleOneTap from './components/auth/GoogleOneTap'

import Dashboard from './pages/Dashboard'
import FindMatches from './pages/FindMatches'
import Login from './pages/Login'
import Register from './pages/Register'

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

function App() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const handleCloseMobileNav = useCallback(() => setMobileNavOpen(false), [])
  const handleToggleMobileNav = useCallback(() => setMobileNavOpen((prev) => !prev), [])

  return (
    <AuthProvider>
      <ThemeProvider>
        <NotificationProvider>
          <ChatProvider>
            <MatchProvider>
              <BrowserRouter>
                <GoogleOneTap />
                <a href="#main-content" className="skip-to-content">
                  Skip to main content
                </a>

                <Sidebar
                  mobileOpen={mobileNavOpen}
                  onCloseMobile={handleCloseMobileNav}
                />

                <main id="main-content" className="matchday-main" tabIndex={-1}>
                  <Navbar
                    mobileNavOpen={mobileNavOpen}
                    onOpenMobileNav={handleToggleMobileNav}
                  />

                  <ErrorBoundary>
                    <Suspense fallback={<RouteFallback />}>
                      <Routes>
                        <Route path="/" element={<Dashboard />} />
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
                </main>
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
