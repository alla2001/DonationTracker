import { useEffect, useState } from 'react'

function formatTimeAgo(dateString) {
  const date = new Date(dateString)
  const now = new Date()
  const seconds = Math.floor((now - date) / 1000)

  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
  return date.toLocaleDateString()
}

function DonationItem({ donation, darkMode, isNew }) {
  return (
    <div
      className={`flex items-center gap-4 p-4 rounded-xl transition-all duration-500 ${
        isNew ? 'animate-slideIn' : ''
      } ${
        darkMode
          ? 'bg-gray-800 hover:bg-gray-750'
          : 'bg-white hover:bg-gray-50'
      } shadow-sm`}
    >
      {/* Avatar */}
      <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${
        donation.donor_name === 'Anonymous'
          ? 'bg-gradient-to-br from-gray-500 to-gray-600'
          : 'bg-gradient-to-br from-blue-500 to-purple-600'
      }`}>
        {donation.donor_name === 'Anonymous' ? '?' : donation.donor_name.charAt(0).toUpperCase()}
      </div>

      {/* Content */}
      <div className="flex-grow min-w-0">
        <div className="flex items-center gap-2">
          <span className={`font-semibold truncate ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            {donation.donor_name}
          </span>
          <span className={`text-sm ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
            {formatTimeAgo(donation.created_at)}
          </span>
        </div>
        {donation.message && (
          <p className={`text-sm mt-1 truncate ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            "{donation.message}"
          </p>
        )}
      </div>

      {/* Amount */}
      <div className={`flex-shrink-0 text-lg font-bold ${
        darkMode ? 'text-emerald-400' : 'text-emerald-600'
      }`}>
        +${donation.amount.toFixed(2)}
      </div>
    </div>
  )
}

export default function DonationFeed({ donations, darkMode }) {
  const [newDonationId, setNewDonationId] = useState(null)

  useEffect(() => {
    if (donations.length > 0) {
      setNewDonationId(donations[0].id)
      const timer = setTimeout(() => setNewDonationId(null), 1000)
      return () => clearTimeout(timer)
    }
  }, [donations])

  if (!donations || donations.length === 0) {
    return (
      <div className={`text-center py-12 rounded-2xl ${
        darkMode ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'
      }`}>
        <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p>No donations yet. Be the first to contribute!</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {donations.map((donation) => (
        <DonationItem
          key={donation.id}
          donation={donation}
          darkMode={darkMode}
          isNew={donation.id === newDonationId}
        />
      ))}
    </div>
  )
}
