import { useEffect, useState } from 'react'

export default function ProgressBar({ percent, isComplete, darkMode }) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    // Animate the width on mount and when percent changes
    const timer = setTimeout(() => {
      setWidth(Math.min(percent, 100))
    }, 100)
    return () => clearTimeout(timer)
  }, [percent])

  return (
    <div className={`relative h-4 rounded-full overflow-hidden ${
      darkMode ? 'bg-gray-700' : 'bg-gray-200'
    }`}>
      {/* Background glow effect for completed milestones */}
      {isComplete && (
        <div className="absolute inset-0 bg-gradient-to-r from-amber-400/20 to-yellow-400/20 animate-pulse" />
      )}

      {/* Progress fill */}
      <div
        className={`h-full rounded-full transition-all duration-1000 ease-out relative ${
          isComplete
            ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
            : 'bg-gradient-to-r from-blue-500 to-cyan-400'
        }`}
        style={{ width: `${width}%` }}
      >
        {/* Shine effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent" />

        {/* Animated shimmer */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
      </div>

      {/* Glow effect on the edge */}
      {width > 0 && !isComplete && (
        <div
          className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-cyan-400/50 to-transparent blur-sm"
          style={{ left: `calc(${width}% - 1rem)` }}
        />
      )}

      {/* Completion sparkle */}
      {isComplete && (
        <div className="absolute right-1 top-1/2 -translate-y-1/2">
          <svg className="w-3 h-3 text-yellow-300 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 2l2.39 4.84 5.34.78-3.87 3.77.91 5.32L10 14.27l-4.77 2.44.91-5.32-3.87-3.77 5.34-.78L10 2z" />
          </svg>
        </div>
      )}
    </div>
  )
}
