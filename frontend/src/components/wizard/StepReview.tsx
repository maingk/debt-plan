import { WizardFormData } from '../AccountWizard'
import { formatCurrency, formatDate } from '../../utils/format'

interface StepReviewProps {
  formData: WizardFormData
  onEditStep: (step: number) => void
}

export function StepReview({ formData, onEditStep }: StepReviewProps) {
  const totalBalance = formData.segments.reduce(
    (sum, seg) => sum + (parseFloat(seg.balance) || 0),
    0
  )

  const hasPromoSegments = formData.segments.some((seg) => seg.isPromotional)

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Review your account details before adding.
      </p>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900">{formData.name}</span>
              <span className="text-xs px-2 py-0.5 bg-gray-200 text-gray-700 rounded">
                {formData.accountType === 'credit_card' ? 'Credit Card' : 'Personal Loan'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onEditStep(0)}
              className="text-xs text-primary-600 hover:text-primary-700"
            >
              Edit
            </button>
          </div>
        </div>

        {/* Balance Section */}
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Balance & Interest</span>
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="text-xs text-primary-600 hover:text-primary-700"
            >
              Edit
            </button>
          </div>

          {formData.segments.length === 1 && !formData.segments[0].isPromotional ? (
            <div className="flex justify-between text-sm">
              <div>
                <span className="text-gray-600">Balance:</span>{' '}
                <span className="font-medium text-gray-900">
                  {formatCurrency(parseFloat(formData.segments[0].balance) || 0)}
                </span>
              </div>
              <div>
                <span className="text-gray-600">APR:</span>{' '}
                <span className="font-medium text-gray-900">
                  {formData.segments[0].interestRate}%
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-sm">
                <span className="text-gray-600">Total Balance:</span>{' '}
                <span className="font-medium text-gray-900">{formatCurrency(totalBalance)}</span>
              </div>

              <div className="space-y-1">
                {formData.segments.map((segment, index) => (
                  <div
                    key={index}
                    className={`text-xs p-2 rounded ${
                      segment.isPromotional ? 'bg-emerald-50' : 'bg-gray-50'
                    }`}
                  >
                    <div className="flex justify-between">
                      <span className="text-gray-600">
                        {segment.isPromotional ? 'Promo' : 'Regular'}:{' '}
                        {formatCurrency(parseFloat(segment.balance) || 0)}
                      </span>
                      <span className="text-gray-900">{segment.interestRate}% APR</span>
                    </div>
                    {segment.isPromotional && segment.promoExpiresAt && (
                      <div className="text-gray-500 mt-0.5">
                        Expires: {formatDate(segment.promoExpiresAt)}
                        {segment.postPromoRate && ` then ${segment.postPromoRate}%`}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Payment Settings Section */}
        <div className="px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Payment Settings</span>
            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="text-xs text-primary-600 hover:text-primary-700"
            >
              Edit
            </button>
          </div>

          <div className="space-y-1 text-sm">
            {formData.accountType === 'credit_card' && formData.creditLimit && (
              <div className="flex justify-between">
                <span className="text-gray-600">Credit Limit:</span>
                <span className="text-gray-900">
                  {formatCurrency(parseFloat(formData.creditLimit) || 0)}
                </span>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-gray-600">Minimum Payment:</span>
              <span className="text-gray-900">
                {formData.minimumPaymentType === 'auto'
                  ? 'Auto-calculated'
                  : formatCurrency(parseFloat(formData.minimumPayment) || 0)}
              </span>
            </div>

            {formData.paymentDueDay && (
              <div className="flex justify-between">
                <span className="text-gray-600">Due Date:</span>
                <span className="text-gray-900">{formData.paymentDueDay}th of each month</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {hasPromoSegments && (
        <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm">
          <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-amber-800">
            Your account includes promotional rates. We'll track when they expire and factor the rate changes into your payoff projections.
          </p>
        </div>
      )}
    </div>
  )
}
