import { useEffect, useState } from 'react'
import MilestoneCard from './MilestoneCard'
import DonationFeed from './DonationFeed'

function AnimatedCounter({ value, prefix = '', suffix = '', duration = 1000 }) {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    if (value === undefined || value === null) return

    const startValue = displayValue
    const endValue = value
    const startTime = Date.now()

    const animate = () => {
      const now = Date.now()
      const progress = Math.min((now - startTime) / duration, 1)
      const easeOut = 1 - Math.pow(1 - progress, 3)
      const current = startValue + (endValue - startValue) * easeOut

      setDisplayValue(current)

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
  }, [value])

  return (
    <span>
      {prefix}{displayValue.toFixed(2)}{suffix}
    </span>
  )
}

export default function Dashboard({ stats, donations, darkMode }) {
  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className={`animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent`}></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`rounded-2xl p-6 ${darkMode ? 'bg-gradient-to-br from-blue-600 to-blue-800' : 'bg-gradient-to-br from-blue-500 to-blue-600'} text-white shadow-lg`}>
          <div className="text-blue-100 text-sm font-medium">This Month</div>
          <div className="text-3xl font-bold mt-2">
            <AnimatedCounter value={stats.total_this_month} prefix="$" />
          </div>
          <div className="mt-2 text-blue-200 text-sm">Monthly donations</div>
        </div>

        <div className={`rounded-2xl p-6 ${darkMode ? 'bg-gradient-to-br from-emerald-600 to-emerald-800' : 'bg-gradient-to-br from-emerald-500 to-emerald-600'} text-white shadow-lg`}>
          <div className="text-emerald-100 text-sm font-medium">All Time</div>
          <div className="text-3xl font-bold mt-2">
            <AnimatedCounter value={stats.total_all_time} prefix="$" />
          </div>
          <div className="mt-2 text-emerald-200 text-sm">Total raised</div>
        </div>

        <div className={`rounded-2xl p-6 ${darkMode ? 'bg-gradient-to-br from-purple-600 to-purple-800' : 'bg-gradient-to-br from-purple-500 to-purple-600'} text-white shadow-lg`}>
          <div className="text-purple-100 text-sm font-medium">Donations</div>
          <div className="text-3xl font-bold mt-2">{stats.donation_count}</div>
          <div className="mt-2 text-purple-200 text-sm">Total contributions</div>
        </div>
      </div>

      {/* Milestones */}
      <div>
        <h2 className={`text-2xl font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Donation Goals
        </h2>
        {stats.milestones.length === 0 ? (
          <div className={`text-center py-12 rounded-2xl ${darkMode ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
            No milestones have been set up yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {stats.milestones.map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                milestone={milestone}
                darkMode={darkMode}
              />
            ))}
          </div>
        )}
      </div>

      {/* Recent Donations */}
      <div>
        <h2 className={`text-2xl font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          Recent Donations
        </h2>
        <DonationFeed donations={donations} darkMode={darkMode} />
      </div>
    </div>
  )
}
