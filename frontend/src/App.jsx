import './App.css'

import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { MatchProvider } from './context/MatchContext'
import { NotificationProvider } from './context/NotificationContext'
import { ThemeProvider } from './context/ThemeContext'

import Sidebar from './components/layout/Sidebar'
import Navbar from './components/layout/Navbar'
import ProtectedRoute from './components/auth/ProtectedRoute'

import Dashboard from './pages/Dashboard'
import FindMatches from './pages/FindMatches'
import CreateMatch from './pages/CreateMatch'
import MyMatches from './pages/MyMatches'
import Calendar from './pages/Calendar'
import Settings from './pages/Settings'
import PlayerProfile from './pages/PlayerProfile'
import PublicPlayerProfile from './pages/PublicPlayerProfile'
import Notifications from './pages/Notifications'
import Login from './pages/Login'
import Register from './pages/Register'

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <NotificationProvider>
          <MatchProvider>
            <BrowserRouter>
              <Sidebar />

              <main className="matchday-main">
                <Navbar />

                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/find-matches" element={<FindMatches />} />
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
                  <Route path="/players/:id" element={<PublicPlayerProfile />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                </Routes>
              </main>
            </BrowserRouter>
          </MatchProvider>
        </NotificationProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App
