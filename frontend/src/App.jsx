import './App.css'

import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { MatchProvider } from './context/MatchContext'
import { ThemeProvider } from './context/ThemeContext'

import Sidebar from './components/layout/Sidebar'
import Navbar from './components/layout/Navbar'

import Dashboard from './pages/Dashboard'
import FindMatches from './pages/FindMatches'
import CreateMatch from './pages/CreateMatch'
import MyMatches from './pages/MyMatches'
import Calendar from './pages/Calendar'
import Settings from './pages/Settings'

function App() {
  return (
    <ThemeProvider>
      <MatchProvider>
        <BrowserRouter>
          <Sidebar />

          <main className="matchday-main">
            <Navbar />

            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/find-matches" element={<FindMatches />} />
              <Route path="/create-match" element={<CreateMatch />} />
              <Route path="/my-matches" element={<MyMatches />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </BrowserRouter>
      </MatchProvider>
    </ThemeProvider>
  )
}

export default App
