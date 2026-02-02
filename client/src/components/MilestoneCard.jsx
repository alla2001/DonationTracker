import { useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'
import ProgressBar from './ProgressBar'

export default function MilestoneCard({ milestone, darkMode }) {
  const cardRef = useRef(null)
  const hasAnimated = useRef(false)

  const isComplete = milestone.progress_percent >= 100

  // Trigger confetti when milestone is completed
  useEffect(() => {
    if (isComplete && !hasAnimated.current && cardRef.current) {
      hasAnimated.current = true
      const rect = cardRef.current.getBoundingClientRect()
      const x = (rect.left + rect.width / 2) / window.innerWidth
      const y = (rect.top + rect.height / 2) / window.innerHeight

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { x, y },
        colors: ['#ffd700', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4']
      })
    }
  }, [isComplete])

  return (
    <div
      ref={cardRef}
      className={`relative rounded-2xl p-6 transition-all duration-300 ${
        darkMode
          ? isComplete
            ? 'bg-gradient-to-br from-amber-900/50 to-yellow-900/50 border-2 border-amber-500/50'
            : 'bg-gray-800 border border-gray-700'
          : isComplete
            ? 'bg-gradient-to-br from-amber-50 to-yellow-50 border-2 border-amber-300'
            : 'bg-white border border-gray-200'
      } shadow-lg hover:shadow-xl`}
    >
      {/* Completion badge */}
      {isComplete && (
        <div className="absolute -top-3 -right-3 bg-gradient-to-r from-amber-500 to-yellow-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg flex items-center gap-1">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          Complete!
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            {milestone.name}
          </h3>
          <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${
            milestone.is_recurring
              ? darkMode ? 'bg-blue-900/50 text-blue-300' : 'bg-blue-100 text-blue-700'
              : darkMode ? 'bg-purple-900/50 text-purple-300' : 'bg-purple-100 text-purple-700'
          }`}>
            {milestone.is_recurring ? 'Monthly Goal' : 'One-time Goal'}
          </span>
        </div>
        <div className={`text-right ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          <div className="text-2xl font-bold">
            <span className={isComplete ? 'text-amber-500' : darkMode ? 'text-white' : 'text-gray-900'}>
              ${milestone.current_amount.toFixed(2)}
            </span>
          </div>
          <div className="text-sm">of ${milestone.target_amount.toFixed(2)}</div>
        </div>
      </div>

      {/* Description */}
      {milestone.description && (
        <p className={`mb-4 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          {milestone.description}
        </p>
      )}

      {/* Progress bar */}
      <ProgressBar
        percent={milestone.progress_percent}
        isComplete={isComplete}
        darkMode={darkMode}
      />

      {/* Progress text */}
      <div className={`mt-2 text-sm font-medium ${
        isComplete
          ? 'text-amber-500'
          : darkMode ? 'text-gray-400' : 'text-gray-500'
      }`}>
        {isComplete ? 'Goal achieved!' : `${milestone.progress_percent.toFixed(1)}% complete`}
      </div>
    </div>
  )
}
