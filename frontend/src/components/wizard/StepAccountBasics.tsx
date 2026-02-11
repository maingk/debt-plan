import { StepProps } from '../AccountWizard'

export function StepAccountBasics({ formData, updateFormData, errors }: StepProps) {
  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="accountName" className="block text-sm font-medium text-gray-700 mb-1">
          Account Name
        </label>
        <input
          id="accountName"
          type="text"
          value={formData.name}
          onChange={(e) => updateFormData({ name: e.target.value })}
          placeholder="e.g., Chase Sapphire, Discover It"
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
            errors.name ? 'border-red-300' : 'border-gray-300'
          }`}
        />
        {errors.name && (
          <p className="mt-1 text-sm text-red-600">{errors.name}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Account Type
        </label>
        <div className="space-y-3">
          <label
            className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
              formData.accountType === 'credit_card'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="accountType"
              value="credit_card"
              checked={formData.accountType === 'credit_card'}
              onChange={(e) => updateFormData({ accountType: e.target.value as 'credit_card' | 'personal_loan' })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500"
            />
            <div className="ml-3">
              <span className="block font-medium text-gray-900">Credit Card</span>
              <span className="text-sm text-gray-500">Visa, Mastercard, Amex, Discover, etc.</span>
            </div>
          </label>

          <label
            className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
              formData.accountType === 'personal_loan'
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="accountType"
              value="personal_loan"
              checked={formData.accountType === 'personal_loan'}
              onChange={(e) => updateFormData({ accountType: e.target.value as 'credit_card' | 'personal_loan' })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500"
            />
            <div className="ml-3">
              <span className="block font-medium text-gray-900">Personal Loan</span>
              <span className="text-sm text-gray-500">Fixed term loans, auto loans, etc.</span>
            </div>
          </label>
        </div>
        {errors.accountType && (
          <p className="mt-1 text-sm text-red-600">{errors.accountType}</p>
        )}
      </div>
    </div>
  )
}
