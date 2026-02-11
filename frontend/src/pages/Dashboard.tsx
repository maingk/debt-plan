import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAccounts } from '../hooks/useAccounts'
import { usePaymentStats } from '../hooks/usePayments'
import { formatCurrency } from '../utils/format'
import { PaymentModal } from '../components/PaymentModal'
import {
  ProgressRing,
  UpcomingPayments,
  RecentPayments,
  PayoffCountdown,
} from '../components/dashboard'

export default function Dashboard() {
  const { accounts, totalDebt, totalMinimum, isLoading: accountsLoading } = useAccounts()
  const { stats, isLoading: statsLoading } = usePaymentStats()

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [selectedAccountId, setSelectedAccountId] = useState<number | undefined>()

  const handlePayNow = (accountId: number) => {
    setSelectedAccountId(accountId)
    setIsPaymentModalOpen(true)
  }

  const handleRecordPayment = () => {
    setSelectedAccountId(undefined)
    setIsPaymentModalOpen(true)
  }

  if (accountsLoading || statsLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  // Calculate stats
  const percentPaidOff = stats ? parseFloat(stats.percent_paid_off) : 0
  const startingDebt = stats ? parseFloat(stats.starting_debt) : totalDebt
  const totalPaidDown = stats ? parseFloat(stats.total_paid_down) : 0
  const currentDebt = stats ? parseFloat(stats.current_debt) : totalDebt
  const totalPaidThisMonth = stats ? parseFloat(stats.total_paid_this_month) : 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 font-display">Dashboard</h1>
          <p className="mt-1 text-gray-600">Your debt payoff overview</p>
        </div>
        <button
          onClick={handleRecordPayment}
          className="px-4 py-2 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-medium shadow-sm"
        >
          Record Payment
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="bg-white p-8 rounded-xl shadow-card text-center">
          <div className="max-w-md mx-auto">
            <div className="text-5xl mb-4">&#128200;</div>
            <h3 className="text-xl font-semibold text-gray-900">Welcome to Debt Planner</h3>
            <p className="mt-2 text-gray-600">
              Add your credit cards and loans to get started with your debt payoff journey.
            </p>
            <Link
              to="/accounts?openWizard=true"
              className="mt-6 inline-flex items-center px-6 py-3 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary-600 hover:bg-primary-700 transition-colors"
            >
              Add Your First Account
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Main Stats Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Progress Ring Card */}
            <div className="bg-white rounded-xl shadow-card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Your Progress</h3>
                  <p className="text-sm text-gray-500 mt-1">Total debt reduction</p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-500">This month</div>
                  <div className="text-lg font-semibold text-emerald-600">
                    {totalPaidThisMonth > 0 ? `-${formatCurrency(totalPaidThisMonth)}` : '$0.00'}
                  </div>
                </div>
              </div>
              <div className="flex justify-center mt-6">
                <ProgressRing percentage={percentPaidOff} />
              </div>
            </div>

            {/* Payoff Countdown Card */}
            <PayoffCountdown
              currentDebt={currentDebt}
              startingDebt={startingDebt}
              totalPaidDown={totalPaidDown}
            />
          </div>

          {/* Upcoming Payments */}
          <UpcomingPayments
            payments={stats?.upcoming_payments || []}
            onPayNow={handlePayNow}
          />

          {/* Bottom Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Payments */}
            <RecentPayments payments={stats?.recent_payments || []} />

            {/* Account Summary */}
            <div className="bg-white rounded-xl shadow-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Accounts</h3>
                <Link
                  to="/accounts"
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                >
                  Manage
                </Link>
              </div>

              <div className="space-y-3">
                {accounts.slice(0, 5).map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 truncate">
                          {account.name}
                        </span>
                        <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                          {(parseFloat(account.effective_rate) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="text-sm text-gray-500">
                        Min: {formatCurrency(parseFloat(account.calculated_minimum))}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-gray-900">
                        {formatCurrency(parseFloat(account.total_balance))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {accounts.length > 5 && (
                <div className="mt-4 text-center">
                  <Link
                    to="/accounts"
                    className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                  >
                    View all {accounts.length} accounts
                  </Link>
                </div>
              )}

              {/* Summary Footer */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Total Monthly Minimum</span>
                  <span className="font-semibold text-gray-900">
                    {formatCurrency(totalMinimum)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-4">
            <Link
              to="/strategies"
              className="flex-1 min-w-[200px] p-4 bg-gradient-to-br from-primary-50 to-emerald-50 rounded-xl border border-primary-100 hover:border-primary-200 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Compare Strategies</h4>
                  <p className="text-sm text-gray-500">Find your optimal payoff plan</p>
                </div>
              </div>
            </Link>

            <Link
              to="/payments"
              className="flex-1 min-w-[200px] p-4 bg-gradient-to-br from-accent-50 to-amber-50 rounded-xl border border-accent-100 hover:border-accent-200 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-accent-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-accent-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Payment History</h4>
                  <p className="text-sm text-gray-500">Track your progress</p>
                </div>
              </div>
            </Link>
          </div>
        </>
      )}

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false)
          setSelectedAccountId(undefined)
        }}
        accounts={accounts}
        preselectedAccountId={selectedAccountId}
      />
    </div>
  )
}
