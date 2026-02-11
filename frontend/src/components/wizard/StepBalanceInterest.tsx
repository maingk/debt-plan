import { BalanceSegmentInput, StepProps } from '../AccountWizard'

export function StepBalanceInterest({ formData, updateFormData, errors }: StepProps) {
  const segments = formData.segments
  const hasMultipleSegments = segments.length > 1

  const updateSegment = (index: number, updates: Partial<BalanceSegmentInput>) => {
    const newSegments = [...segments]
    newSegments[index] = { ...newSegments[index], ...updates }
    updateFormData({ segments: newSegments })
  }

  const addPromoSegment = () => {
    // When adding a promo segment, split the current balance
    const currentBalance = parseFloat(segments[0].balance) || 0
    const currentRate = segments[0].interestRate

    // Keep half on regular, half on promo (user can adjust)
    const halfBalance = (currentBalance / 2).toFixed(2)

    updateFormData({
      segments: [
        { ...segments[0], balance: halfBalance, description: 'Regular Balance' },
        {
          balance: halfBalance,
          interestRate: '0',
          isPromotional: true,
          promoExpiresAt: '',
          postPromoRate: currentRate,
          description: 'Promotional Rate',
        },
      ],
    })
  }

  const addSegment = () => {
    updateFormData({
      segments: [
        ...segments,
        {
          balance: '',
          interestRate: '0',
          isPromotional: true,
          promoExpiresAt: '',
          postPromoRate: segments[0].interestRate,
          description: '',
        },
      ],
    })
  }

  const removeSegment = (index: number) => {
    if (segments.length <= 1) return

    const newSegments = segments.filter((_, i) => i !== index)

    // If only one segment left, reset to simple mode
    if (newSegments.length === 1) {
      newSegments[0] = {
        ...newSegments[0],
        description: '',
        isPromotional: false,
        promoExpiresAt: '',
        postPromoRate: '',
      }
    }

    updateFormData({ segments: newSegments })
  }

  // Simple mode: one segment, not promotional
  if (!hasMultipleSegments && !segments[0].isPromotional) {
    return (
      <div className="space-y-6">
        <div>
          <label htmlFor="balance" className="block text-sm font-medium text-gray-700 mb-1">
            Current Balance
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
            <input
              id="balance"
              type="number"
              step="0.01"
              min="0"
              value={segments[0].balance}
              onChange={(e) => updateSegment(0, { balance: e.target.value })}
              placeholder="0.00"
              className={`w-full pl-7 pr-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                errors['segments.0.balance'] ? 'border-red-300' : 'border-gray-300'
              }`}
            />
          </div>
          {errors['segments.0.balance'] && (
            <p className="mt-1 text-sm text-red-600">{errors['segments.0.balance']}</p>
          )}
        </div>

        <div>
          <label htmlFor="interestRate" className="block text-sm font-medium text-gray-700 mb-1">
            Interest Rate (APR)
          </label>
          <div className="relative">
            <input
              id="interestRate"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={segments[0].interestRate}
              onChange={(e) => updateSegment(0, { interestRate: e.target.value })}
              placeholder="0.00"
              className={`w-full pr-8 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                errors['segments.0.interestRate'] ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
          </div>
          {errors['segments.0.interestRate'] && (
            <p className="mt-1 text-sm text-red-600">{errors['segments.0.interestRate']}</p>
          )}
        </div>

        <button
          type="button"
          onClick={addPromoSegment}
          className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Add promotional/balance transfer segment
        </button>
        <p className="text-xs text-gray-500 text-center -mt-2">
          Use this if you have a 0% APR promotional balance or balance transfer
        </p>
      </div>
    )
  }

  // Multi-segment mode
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Split your balance across different interest rates. This is useful for promotional rates or balance transfers.
      </p>

      {segments.map((segment, index) => (
        <div
          key={index}
          className={`p-4 border rounded-lg ${
            segment.isPromotional ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900">
                {segment.isPromotional ? 'Promotional Rate' : 'Regular Balance'}
              </span>
              {segment.isPromotional && (
                <span className="text-xs px-2 py-0.5 bg-emerald-200 text-emerald-800 rounded">
                  Promo
                </span>
              )}
            </div>
            {segments.length > 1 && (
              <button
                type="button"
                onClick={() => removeSegment(index)}
                className="text-gray-400 hover:text-red-500 text-sm"
              >
                Remove
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Balance
              </label>
              <div className="relative">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={segment.balance}
                  onChange={(e) => updateSegment(index, { balance: e.target.value })}
                  placeholder="0.00"
                  className={`w-full pl-6 pr-2 py-1.5 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                    errors[`segments.${index}.balance`] ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                APR
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={segment.interestRate}
                  onChange={(e) => updateSegment(index, { interestRate: e.target.value })}
                  placeholder="0.00"
                  className={`w-full pr-6 px-2 py-1.5 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                    errors[`segments.${index}.interestRate`] ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 text-sm">%</span>
              </div>
            </div>
          </div>

          {segment.isPromotional && (
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Promo Expires
                </label>
                <input
                  type="date"
                  value={segment.promoExpiresAt}
                  onChange={(e) => updateSegment(index, { promoExpiresAt: e.target.value })}
                  className={`w-full px-2 py-1.5 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                    errors[`segments.${index}.promoExpiresAt`] ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Rate After Promo
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={segment.postPromoRate}
                    onChange={(e) => updateSegment(index, { postPromoRate: e.target.value })}
                    placeholder="0.00"
                    className="w-full pr-6 px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 text-sm">%</span>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={addSegment}
        className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-600 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
        </svg>
        Add another segment
      </button>

      {errors.segments && (
        <p className="text-sm text-red-600">{errors.segments}</p>
      )}
    </div>
  )
}
