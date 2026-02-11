import { formatCurrency } from '../../utils/format'

interface PayoffCountdownProps {
  currentDebt: number
  startingDebt: number
  totalPaidDown: number
}

export function PayoffCountdown({ currentDebt, startingDebt, totalPaidDown }: PayoffCountdownProps) {
  // If all debt is paid off
  if (currentDebt <= 0) {
    return (
      <div className="bg-gradient-to-br from-emerald-500 to-primary-600 rounded-xl shadow-card p-6 text-white">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="text-5xl mb-3">&#127881;</div>
            <h3 className="text-2xl font-bold font-display">Debt Free!</h3>
            <p className="text-emerald-100 mt-2">Congratulations on your achievement!</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-card p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Debt Summary</h3>

      <div className="space-y-4">
        {/* Current Balance */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm text-gray-500">Current Balance</span>
            <span className="text-2xl font-bold text-gray-900 font-display">
              {formatCurrency(currentDebt)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((totalPaidDown / startingDebt) * 100, 100)}%` }}
            />
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div>
            <div className="text-sm text-gray-500">Started With</div>
            <div className="text-lg font-semibold text-gray-700">
              {formatCurrency(startingDebt)}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Paid Down</div>
            <div className="text-lg font-semibold text-emerald-600">
              {formatCurrency(totalPaidDown)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
