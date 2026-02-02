import { useState, useEffect } from 'react'

function LoginForm({ onLogin, darkMode }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await onLogin(password)

    setLoading(false)
    if (!result.success) {
      setError(result.error)
    }
  }

  return (
    <div className="max-w-md mx-auto">
      <div className={`rounded-2xl p-8 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-xl`}>
        <div className="text-center mb-6">
          <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
            darkMode ? 'bg-gray-700' : 'bg-gray-100'
          }`}>
            <svg className={`w-8 h-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className={`mt-4 text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Admin Login
          </h2>
          <p className={`mt-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            Enter your password to access the admin panel
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className={`w-full px-4 py-3 rounded-lg border ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
              } focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
          </div>

          {error && (
            <div className="mt-3 text-red-500 text-sm text-center">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="mt-4 w-full py-3 px-4 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  )
}

function AddDonationForm({ onAdd, darkMode }) {
  const [amount, setAmount] = useState('')
  const [donorName, setDonorName] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(amount),
          donor_name: donorName || null,
          message: message || null
        })
      })

      const data = await res.json()

      if (res.ok) {
        setResult({ success: true, message: 'Donation added successfully!' })
        setAmount('')
        setDonorName('')
        setMessage('')
        onAdd()

        if (data.completedMilestones?.length > 0) {
          setResult({
            success: true,
            message: `Donation added! Milestones reached: ${data.completedMilestones.join(', ')}`
          })
        }
      } else {
        setResult({ success: false, message: data.error })
      }
    } catch (err) {
      setResult({ success: false, message: 'Failed to add donation' })
    }

    setLoading(false)
  }

  return (
    <div className={`rounded-2xl p-6 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
      <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
        Add Donation
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Amount *
          </label>
          <div className="relative">
            <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>$</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className={`w-full pl-8 pr-4 py-2 rounded-lg border ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:outline-none focus:ring-2 focus:ring-blue-500`}
              placeholder="0.00"
            />
          </div>
        </div>

        <div>
          <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Donor Name
          </label>
          <input
            type="text"
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
            className={`w-full px-4 py-2 rounded-lg border ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            } focus:outline-none focus:ring-2 focus:ring-blue-500`}
            placeholder="Anonymous if left blank"
          />
        </div>

        <div>
          <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Message
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            className={`w-full px-4 py-2 rounded-lg border ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            } focus:outline-none focus:ring-2 focus:ring-blue-500`}
            placeholder="Optional message"
          />
        </div>

        {result && (
          <div className={`p-3 rounded-lg ${result.success ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {result.message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !amount}
          className="w-full py-2 px-4 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Adding...' : 'Add Donation'}
        </button>
      </form>
    </div>
  )
}

function MilestoneForm({ onAdd, darkMode }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    try {
      const res = await fetch('/api/milestones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: description || null,
          target_amount: parseFloat(targetAmount),
          is_recurring: isRecurring
        })
      })

      const data = await res.json()

      if (res.ok) {
        setResult({ success: true, message: 'Milestone created!' })
        setName('')
        setDescription('')
        setTargetAmount('')
        setIsRecurring(false)
        onAdd()
      } else {
        setResult({ success: false, message: data.error })
      }
    } catch (err) {
      setResult({ success: false, message: 'Failed to create milestone' })
    }

    setLoading(false)
  }

  return (
    <div className={`rounded-2xl p-6 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
      <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
        Create Milestone
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className={`w-full px-4 py-2 rounded-lg border ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            } focus:outline-none focus:ring-2 focus:ring-blue-500`}
            placeholder="Server hosting costs"
          />
        </div>

        <div>
          <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Target Amount *
          </label>
          <div className="relative">
            <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>$</span>
            <input
              type="number"
              step="0.01"
              min="1"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
              className={`w-full pl-8 pr-4 py-2 rounded-lg border ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:outline-none focus:ring-2 focus:ring-blue-500`}
              placeholder="100.00"
            />
          </div>
        </div>

        <div>
          <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className={`w-full px-4 py-2 rounded-lg border ${
              darkMode
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            } focus:outline-none focus:ring-2 focus:ring-blue-500`}
            placeholder="What this milestone is for"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isRecurring"
            checked={isRecurring}
            onChange={(e) => setIsRecurring(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="isRecurring" className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Monthly recurring goal (resets each month)
          </label>
        </div>

        {result && (
          <div className={`p-3 rounded-lg ${result.success ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {result.message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !name || !targetAmount}
          className="w-full py-2 px-4 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Creating...' : 'Create Milestone'}
        </button>
      </form>
    </div>
  )
}

function DonationHistory({ darkMode }) {
  const [donations, setDonations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDonations()
  }, [])

  const fetchDonations = async () => {
    try {
      const res = await fetch('/api/donations/all')
      if (res.ok) {
        const data = await res.json()
        setDonations(data)
      }
    } catch (err) {
      console.error('Failed to fetch donations:', err)
    }
    setLoading(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this donation?')) return

    try {
      const res = await fetch(`/api/donations/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setDonations(donations.filter(d => d.id !== id))
      }
    } catch (err) {
      console.error('Failed to delete donation:', err)
    }
  }

  const handleExport = () => {
    window.location.href = '/api/export'
  }

  return (
    <div className={`rounded-2xl p-6 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Donation History
        </h3>
        <button
          onClick={handleExport}
          className="px-3 py-1 text-sm rounded-lg bg-gray-600 text-white hover:bg-gray-700 transition-colors"
        >
          Export JSON
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mx-auto"></div>
        </div>
      ) : donations.length === 0 ? (
        <p className={darkMode ? 'text-gray-400' : 'text-gray-500'}>No donations yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={darkMode ? 'text-gray-400' : 'text-gray-500'}>
                <th className="text-left py-2 px-2 text-sm font-medium">Date</th>
                <th className="text-left py-2 px-2 text-sm font-medium">Amount</th>
                <th className="text-left py-2 px-2 text-sm font-medium">Donor</th>
                <th className="text-left py-2 px-2 text-sm font-medium">Added By</th>
                <th className="py-2 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {donations.map((d) => (
                <tr key={d.id} className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                  <td className={`py-2 px-2 text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {new Date(d.created_at).toLocaleDateString()}
                  </td>
                  <td className={`py-2 px-2 text-sm font-medium ${darkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    ${d.amount.toFixed(2)}
                  </td>
                  <td className={`py-2 px-2 text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {d.donor_name || 'Anonymous'}
                  </td>
                  <td className={`py-2 px-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    {d.added_by}
                  </td>
                  <td className="py-2 px-2">
                    <button
                      onClick={() => handleDelete(d.id)}
                      className="text-red-500 hover:text-red-600 text-sm"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function MilestoneManager({ stats, onRefresh, darkMode }) {
  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this milestone?')) return

    try {
      const res = await fetch(`/api/milestones/${id}`, { method: 'DELETE' })
      if (res.ok) {
        onRefresh()
      }
    } catch (err) {
      console.error('Failed to delete milestone:', err)
    }
  }

  if (!stats?.milestones?.length) {
    return null
  }

  return (
    <div className={`rounded-2xl p-6 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
      <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
        Manage Milestones
      </h3>

      <div className="space-y-3">
        {stats.milestones.map((m) => (
          <div
            key={m.id}
            className={`flex items-center justify-between p-3 rounded-lg ${
              darkMode ? 'bg-gray-700' : 'bg-gray-100'
            }`}
          >
            <div>
              <div className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                {m.name}
              </div>
              <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                ${m.current_amount.toFixed(2)} / ${m.target_amount.toFixed(2)} ({m.progress_percent.toFixed(1)}%)
                <span className="ml-2">
                  {m.is_recurring ? '(Monthly)' : '(One-time)'}
                </span>
              </div>
            </div>
            <button
              onClick={() => handleDelete(m.id)}
              className="text-red-500 hover:text-red-600 text-sm px-3 py-1"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AdminPanel({ isAuthenticated, onLogin, onLogout, stats, onRefresh, darkMode }) {
  if (!isAuthenticated) {
    return <LoginForm onLogin={onLogin} darkMode={darkMode} />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Admin Panel
        </h1>
        <button
          onClick={onLogout}
          className={`px-4 py-2 rounded-lg ${
            darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          } transition-colors`}
        >
          Logout
        </button>
      </div>

      {/* Quick stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className={`rounded-xl p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow`}>
            <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>This Month</div>
            <div className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              ${stats.total_this_month.toFixed(2)}
            </div>
          </div>
          <div className={`rounded-xl p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow`}>
            <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>All Time</div>
            <div className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              ${stats.total_all_time.toFixed(2)}
            </div>
          </div>
          <div className={`rounded-xl p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow`}>
            <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Donations</div>
            <div className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {stats.donation_count}
            </div>
          </div>
          <div className={`rounded-xl p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow`}>
            <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Milestones</div>
            <div className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {stats.milestones.length}
            </div>
          </div>
        </div>
      )}

      {/* Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AddDonationForm onAdd={onRefresh} darkMode={darkMode} />
        <MilestoneForm onAdd={onRefresh} darkMode={darkMode} />
      </div>

      {/* Milestone manager */}
      <MilestoneManager stats={stats} onRefresh={onRefresh} darkMode={darkMode} />

      {/* Donation history */}
      <DonationHistory darkMode={darkMode} />
    </div>
  )
}
