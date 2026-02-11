import { StepProps } from '../AccountWizard'

export function StepPaymentSettings({ formData, updateFormData, errors }: StepProps) {
  const isCreditCard = formData.accountType === 'credit_card'

  return (
    <div className="space-y-6">
      {isCreditCard && (
        <div>
          <label htmlFor="creditLimit" className="block text-sm font-medium text-gray-700 mb-1">
            Credit Limit <span className="text-gray-400">(optional)</span>
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
            <input
              id="creditLimit"
              type="number"
              step="0.01"
              min="0"
              value={formData.creditLimit}
              onChange={(e) => updateFormData({ creditLimit: e.target.value })}
              placeholder="0.00"
              className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Used to track credit utilization
          </p>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Minimum Payment
        </label>
        <div className="space-y-3">
          <label
            className={`flex items-start p-4 border rounded-lg cursor-pointer transition-colors ${
              formData.minimumPaymentType === 'auto'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="minimumPaymentType"
              value="auto"
              checked={formData.minimumPaymentType === 'auto'}
              onChange={() => updateFormData({ minimumPaymentType: 'auto' })}
              className="h-4 w-4 mt-0.5 text-primary-600 focus:ring-primary-500"
            />
            <div className="ml-3">
              <span className="block font-medium text-gray-900">Calculate automatically</span>
              <span className="text-sm text-gray-500">
                Uses standard formula: 2% of balance or $25, whichever is greater
              </span>
            </div>
          </label>

          <label
            className={`flex items-start p-4 border rounded-lg cursor-pointer transition-colors ${
              formData.minimumPaymentType === 'fixed'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="minimumPaymentType"
              value="fixed"
              checked={formData.minimumPaymentType === 'fixed'}
              onChange={() => updateFormData({ minimumPaymentType: 'fixed' })}
              className="h-4 w-4 mt-0.5 text-primary-600 focus:ring-primary-500"
            />
            <div className="ml-3 flex-1">
              <span className="block font-medium text-gray-900">Fixed amount</span>
              <span className="text-sm text-gray-500">
                Specify the exact minimum payment amount
              </span>

              {formData.minimumPaymentType === 'fixed' && (
                <div className="mt-3">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.minimumPayment}
                      onChange={(e) => updateFormData({ minimumPayment: e.target.value })}
                      placeholder="0.00"
                      className={`w-full pl-7 pr-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                        errors.minimumPayment ? 'border-red-300' : 'border-gray-300'
                      }`}
                    />
                  </div>
                  {errors.minimumPayment && (
                    <p className="mt-1 text-sm text-red-600">{errors.minimumPayment}</p>
                  )}
                </div>
              )}
            </div>
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="paymentDueDay" className="block text-sm font-medium text-gray-700 mb-1">
          Payment Due Day <span className="text-gray-400">(optional)</span>
        </label>
        <div className="flex items-center gap-2">
          <select
            id="paymentDueDay"
            value={formData.paymentDueDay}
            onChange={(e) => updateFormData({ paymentDueDay: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">Not set</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>
          <span className="text-gray-600">of each month</span>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Used for payment reminders and scheduling
        </p>
      </div>
    </div>
  )
}
