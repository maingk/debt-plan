import { useState } from 'react'
import { useAccounts } from '../hooks/useAccounts'
import { usePayments, usePaymentStats } from '../hooks/usePayments'
import { formatCurrency } from '../utils/format'
import { PaymentModal } from '../components/PaymentModal'

export default function Payments() {
  const { accounts, isLoading: accountsLoading } = useAccounts()
  const { payments, isLoading: paymentsLoading, deletePayment, isDeleting } = usePayments()
  const { stats, isLoading: statsLoading } = usePaymentStats()

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [selectedAccountId, setSelectedAccountId] = useState<number | undefined>()
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const handleAccountClick = (accountId: number) => {
    setSelectedAccountId(accountId)
    setIsPaymentModalOpen(true)
  }

  const handleRecordPayment = () => {
    setSelectedAccountId(undefined)
    setIsPaymentModalOpen(true)
  }

  const handleDeletePayment = async (paymentId: number) => {
    if (confirm('Are you sure you want to delete this payment?')) {
      setDeletingId(paymentId)
      try {
        await deletePayment(paymentId)
      } finally {
        setDeletingId(null)
      }
    }
  }

  if (accountsLoading || paymentsLoading || statsLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const totalPaidAllTime = stats ? parseFloat(stats.total_paid_all_time) : 0
  const totalPaidThisMonth = stats ? parseFloat(stats.total_paid_this_month) : 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 font-display">Payment Tracking</h1>
          <p className="mt-1 text-gray-600">Record and track your actual payments</p>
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
          <h3 className="text-lg font-medium text-gray-900">No accounts yet</h3>
          <p className="mt-2 text-gray-600">
            Add your accounts first to start tracking payments.
          </p>
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-card">
              <h3 className="text-sm font-medium text-gray-500">Paid This Month</h3>
              <p className="mt-2 text-3xl font-bold text-emerald-600 font-display">
                {formatCurrency(totalPaidThisMonth)}
              </p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-card">
              <h3 className="text-sm font-medium text-gray-500">Total Paid All Time</h3>
              <p className="mt-2 text-3xl font-bold text-gray-900 font-display">
                {formatCurrency(totalPaidAllTime)}
              </p>
            </div>
          </div>

          {/* Quick Payment Entry */}
          <div className="bg-white p-6 rounded-xl shadow-card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Quick Payment Entry
            </h2>
            <p className="text-gray-600 mb-4">
              Click an account to record a payment.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {accounts.map((account) => {
                const upcomingPayment = stats?.upcoming_payments.find(
                  p => p.account_id === account.id
                )

                return (
                  <div
                    key={account.id}
                    onClick={() => handleAccountClick(account.id)}
                    className="p-4 border border-gray-200 rounded-lg hover:border-primary-500 hover:shadow-md cursor-pointer transition-all group"
                  >
                    <div className="flex justify-between items-start">
                      <h3 className="font-medium text-gray-900 group-hover:text-primary-600 transition-colors">
                        {account.name}
                      </h3>
                      {upcomingPayment && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          upcomingPayment.urgency === 'overdue' || upcomingPayment.urgency === 'urgent'
                            ? 'bg-red-100 text-red-700'
                            : upcomingPayment.urgency === 'soon'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {upcomingPayment.urgency === 'overdue'
                            ? 'Overdue'
                            : `Due in ${upcomingPayment.days_until_due}d`}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      Balance: {formatCurrency(parseFloat(account.total_balance))}
                    </p>
                    <p className="text-sm text-gray-500">
                      Minimum: {formatCurrency(parseFloat(account.calculated_minimum))}
                    </p>
                    {account.payment_due_day && (
                      <p className="text-xs text-gray-400 mt-2">
                        Due on the {ordinal(account.payment_due_day)} of each month
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Payment History */}
          <div className="bg-white rounded-xl shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Payment History</h2>
            </div>

            {payments.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-gray-500">
                  No payments recorded yet. Click an account above to record your first payment.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Account
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Notes
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {payments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(payment.payment_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-medium text-gray-900">
                            {payment.account_name}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <span className="text-sm font-semibold text-emerald-600">
                            {formatCurrency(parseFloat(payment.amount))}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-500">
                            {payment.notes || '-'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <button
                            onClick={() => handleDeletePayment(payment.id)}
                            disabled={isDeleting && deletingId === payment.id}
                            className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50"
                          >
                            {isDeleting && deletingId === payment.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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

// Helper function for ordinal numbers
function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
