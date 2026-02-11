import { Link } from 'react-router-dom'
import { RecentPaymentSummary } from '../../api/payments'
import { formatCurrency } from '../../utils/format'

interface RecentPaymentsProps {
  payments: RecentPaymentSummary[]
}

export function RecentPayments({ payments }: RecentPaymentsProps) {
  if (payments.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Payments</h3>
        <p className="text-gray-500 text-sm">
          No payments recorded yet. Start tracking your payments to see your history here.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Payments</h3>
        <Link
          to="/payments"
          className="text-sm text-primary-600 hover:text-primary-700 font-medium"
        >
          View all
        </Link>
      </div>
      <div className="space-y-3">
        {payments.map((payment) => (
          <div
            key={payment.id}
            className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
          >
            <div>
              <div className="font-medium text-gray-900">{payment.account_name}</div>
              <div className="text-sm text-gray-500">
                {new Date(payment.payment_date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </div>
            </div>
            <div className="font-medium text-emerald-600">
              -{formatCurrency(parseFloat(payment.amount))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
