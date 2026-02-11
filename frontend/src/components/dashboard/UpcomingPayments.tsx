import { UpcomingPayment } from '../../api/payments'
import { formatCurrency } from '../../utils/format'

interface UpcomingPaymentsProps {
  payments: UpcomingPayment[]
  onPayNow: (accountId: number) => void
}

export function UpcomingPayments({ payments, onPayNow }: UpcomingPaymentsProps) {
  if (payments.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Payments</h3>
        <p className="text-gray-500 text-sm">
          No payment due dates set. Add due dates to your accounts to see upcoming payments.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-card p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Payments</h3>
      <div className="space-y-3">
        {payments.map((payment) => (
          <UpcomingPaymentRow
            key={payment.account_id}
            payment={payment}
            onPayNow={() => onPayNow(payment.account_id)}
          />
        ))}
      </div>
    </div>
  )
}

interface UpcomingPaymentRowProps {
  payment: UpcomingPayment
  onPayNow: () => void
}

function UpcomingPaymentRow({ payment, onPayNow }: UpcomingPaymentRowProps) {
  const urgencyStyles = {
    overdue: {
      badge: 'bg-red-100 text-red-700',
      border: 'border-l-red-500',
      text: 'Overdue',
    },
    urgent: {
      badge: 'bg-red-100 text-red-700',
      border: 'border-l-red-500',
      text: `${payment.days_until_due} day${payment.days_until_due !== 1 ? 's' : ''}`,
    },
    soon: {
      badge: 'bg-amber-100 text-amber-700',
      border: 'border-l-amber-500',
      text: `${payment.days_until_due} days`,
    },
    normal: {
      badge: 'bg-emerald-100 text-emerald-700',
      border: 'border-l-emerald-500',
      text: `${payment.days_until_due} days`,
    },
  }

  const style = urgencyStyles[payment.urgency]

  return (
    <div className={`flex items-center justify-between p-3 bg-gray-50 rounded-lg border-l-4 ${style.border}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900 truncate">{payment.account_name}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${style.badge}`}>
            {style.text}
          </span>
        </div>
        <div className="text-sm text-gray-500 mt-1">
          Min: {formatCurrency(parseFloat(payment.minimum_payment))}
        </div>
      </div>
      <button
        onClick={onPayNow}
        className="ml-3 px-3 py-1.5 text-sm font-medium text-accent-600 hover:text-accent-700 hover:bg-accent-50 rounded-md transition-colors"
      >
        Pay Now
      </button>
    </div>
  )
}
