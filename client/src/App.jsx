import { useState, useEffect, useCallback } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { io } from 'socket.io-client'
import Dashboard from './components/Dashboard'
import AdminPanel from './components/AdminPanel'

const socket = io(window.location.origin, {
  transports: ['websocket', 'polling']
})

function App() {
  const [stats, setStats] = useState(null)
  const [donations, setDonations] = useState([])
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode')
    return saved ? JSON.parse(saved) : true
  })
  const location = useLocation()

  // Check auth status
  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/auth/status')
      const data = await res.json()
      setIsAuthenticated(data.isAuthenticated)
    } catch (err) {
      console.error('Auth check failed:', err)
    }
  }, [])

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      const [statsRes, donationsRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/donations?limit=10')
      ])
      const [statsData, donationsData] = await Promise.all([
        statsRes.json(),
        donationsRes.json()
      ])
      setStats(statsData)
      setDonations(donationsData)
    } catch (err) {
      console.error('Failed to fetch data:', err)
    }
  }, [])

  useEffect(() => {
    checkAuth()
    fetchData()

    // Socket listeners
    socket.on('stats', (data) => {
      setStats(data)
    })

    socket.on('donation', (donation) => {
      setDonations(prev => [donation, ...prev].slice(0, 10))
    })

    return () => {
      socket.off('stats')
      socket.off('donation')
    }
  }, [checkAuth, fetchData])

  // Save dark mode preference
  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode))
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [darkMode])

  const handleLogin = async (password) => {
    try {
      const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      })
      const data = await res.json()
      if (res.ok) {
        setIsAuthenticated(true)
        return { success: true }
      }
      return { success: false, error: data.error }
    } catch (err) {
      return { success: false, error: 'Connection failed' }
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/auth/logout', { method: 'POST' })
      setIsAuthenticated(false)
    } catch (err) {
      console.error('Logout failed:', err)
    }
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <header className={`sticky top-0 z-50 backdrop-blur-lg ${darkMode ? 'bg-gray-900/80 border-gray-700' : 'bg-white/80 border-gray-200'} border-b`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center space-x-2">
              <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              <span className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Donation Tracker
              </span>
            </Link>

            <nav className="flex items-center space-x-4">
              <Link
                to="/"
                className={`px-3 py-2 rounded-lg transition-colors ${
                  location.pathname === '/'
                    ? 'bg-blue-600 text-white'
                    : darkMode ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Dashboard
              </Link>
              <Link
                to="/admin"
                className={`px-3 py-2 rounded-lg transition-colors ${
                  location.pathname === '/admin'
                    ? 'bg-blue-600 text-white'
                    : darkMode ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Admin
              </Link>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2 rounded-lg transition-colors ${darkMode ? 'text-yellow-400 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'}`}
                title={darkMode ? 'Light mode' : 'Dark mode'}
              >
                {darkMode ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route
            path="/"
            element={
              <Dashboard
                stats={stats}
                donations={donations}
                darkMode={darkMode}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <AdminPanel
                isAuthenticated={isAuthenticated}
                onLogin={handleLogin}
                onLogout={handleLogout}
                stats={stats}
                onRefresh={fetchData}
                darkMode={darkMode}
              />
            }
          />
        </Routes>
      </main>

      {/* Footer */}
      <footer className={`mt-auto py-6 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm">
          Donation Tracker - Supporting our community
        </div>
      </footer>
    </div>
  )
}

export default App
