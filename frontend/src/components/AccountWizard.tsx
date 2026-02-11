import { useState, useEffect } from 'react'
import { useAccounts } from '../hooks/useAccounts'
import { Account, AccountCreate } from '../api/accounts'
import {
  StepAccountBasics,
  StepBalanceInterest,
  StepPaymentSettings,
  StepReview,
} from './wizard'

interface AccountWizardProps {
  isOpen: boolean
  onClose: () => void
  account?: Account  // If provided, wizard is in edit mode
}

type WizardStep = 'basics' | 'balance' | 'payment' | 'review' | 'success'

export interface BalanceSegmentInput {
  balance: string
  interestRate: string
  isPromotional: boolean
  promoExpiresAt: string
  postPromoRate: string
  description: string
}

export interface WizardFormData {
  name: string
  accountType: 'credit_card' | 'personal_loan'
  segments: BalanceSegmentInput[]
  creditLimit: string
  minimumPaymentType: 'auto' | 'fixed'
  minimumPayment: string
  paymentDueDay: string
}

export interface StepProps {
  formData: WizardFormData
  updateFormData: (updates: Partial<WizardFormData>) => void
  onNext: () => void
  onBack: () => void
  errors: Record<string, string>
}

const initialFormData: WizardFormData = {
  name: '',
  accountType: 'credit_card',
  segments: [
    {
      balance: '',
      interestRate: '',
      isPromotional: false,
      promoExpiresAt: '',
      postPromoRate: '',
      description: '',
    },
  ],
  creditLimit: '',
  minimumPaymentType: 'auto',
  minimumPayment: '',
  paymentDueDay: '',
}

const steps: { key: WizardStep; label: string }[] = [
  { key: 'basics', label: 'Account Basics' },
  { key: 'balance', label: 'Balance & Interest' },
  { key: 'payment', label: 'Payment Settings' },
  { key: 'review', label: 'Review' },
]

function accountToFormData(account: Account): WizardFormData {
  return {
    name: account.name,
    accountType: account.account_type,
    segments: account.balance_segments.map((seg) => ({
      balance: seg.balance,
      interestRate: (parseFloat(seg.interest_rate) * 100).toString(),
      isPromotional: seg.is_promotional,
      promoExpiresAt: seg.promo_expires_at || '',
      postPromoRate: seg.post_promo_rate
        ? (parseFloat(seg.post_promo_rate) * 100).toString()
        : '',
      description: seg.description || '',
    })),
    creditLimit: account.credit_limit || '',
    minimumPaymentType: account.fixed_payment ? 'fixed' : 'auto',
    minimumPayment: account.fixed_payment || '',
    paymentDueDay: account.payment_due_day?.toString() || '',
  }
}

export function AccountWizard({ isOpen, onClose, account }: AccountWizardProps) {
  const { createAccount, updateAccount, isCreating } = useAccounts()

  const [step, setStep] = useState<WizardStep>('basics')
  const [formData, setFormData] = useState<WizardFormData>(initialFormData)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [savedAccountName, setSavedAccountName] = useState<string>('')
  const [isUpdating, setIsUpdating] = useState(false)

  const isEditMode = !!account

  // Reinitialize form data when account prop changes
  useEffect(() => {
    if (account) {
      setFormData(accountToFormData(account))
    } else {
      setFormData(initialFormData)
    }
    setStep('basics')
    setErrors({})
    setSubmitError(null)
  }, [account])

  const currentStepIndex = steps.findIndex((s) => s.key === step)

  const updateFormData = (updates: Partial<WizardFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }))
    // Clear errors for updated fields
    const updatedKeys = Object.keys(updates)
    setErrors((prev) => {
      const newErrors = { ...prev }
      updatedKeys.forEach((key) => {
        delete newErrors[key]
      })
      return newErrors
    })
  }

  const validateStep = (stepKey: WizardStep): boolean => {
    const newErrors: Record<string, string> = {}

    switch (stepKey) {
      case 'basics':
        if (!formData.name.trim()) {
          newErrors.name = 'Account name is required'
        }
        break

      case 'balance':
        formData.segments.forEach((segment, index) => {
          const balance = parseFloat(segment.balance)
          if (isNaN(balance) || balance <= 0) {
            newErrors[`segments.${index}.balance`] = 'Balance must be greater than 0'
          }

          const rate = parseFloat(segment.interestRate)
          if (isNaN(rate) || rate < 0 || rate > 100) {
            newErrors[`segments.${index}.interestRate`] = 'Interest rate must be between 0 and 100'
          }

          if (segment.isPromotional && !segment.promoExpiresAt) {
            newErrors[`segments.${index}.promoExpiresAt`] = 'Expiration date is required for promotional rates'
          }
        })
        break

      case 'payment':
        if (formData.minimumPaymentType === 'fixed') {
          const minPayment = parseFloat(formData.minimumPayment)
          if (isNaN(minPayment) || minPayment <= 0) {
            newErrors.minimumPayment = 'Minimum payment must be greater than 0'
          }
        }
        break

      case 'review':
        // No additional validation needed
        break
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (!validateStep(step)) return

    const currentIndex = steps.findIndex((s) => s.key === step)
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1].key)
    }
  }

  const handleBack = () => {
    const currentIndex = steps.findIndex((s) => s.key === step)
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1].key)
    }
  }

  const handleEditStep = (stepIndex: number) => {
    setStep(steps[stepIndex].key)
  }

  const handleSubmit = async () => {
    if (!validateStep('review')) return

    setSubmitError(null)

    try {
      // Convert form data to AccountCreate format
      const accountData: AccountCreate = {
        name: formData.name.trim(),
        account_type: formData.accountType,
        balance_segments: formData.segments.map((seg) => ({
          balance: seg.balance,
          interest_rate: (parseFloat(seg.interestRate) / 100).toString(),
          description: seg.description || null,
          is_promotional: seg.isPromotional,
          promo_expires_at: seg.isPromotional && seg.promoExpiresAt ? seg.promoExpiresAt : null,
          post_promo_rate: seg.isPromotional && seg.postPromoRate
            ? (parseFloat(seg.postPromoRate) / 100).toString()
            : null,
        })),
      }

      // Add optional fields
      if (formData.accountType === 'credit_card' && formData.creditLimit) {
        accountData.credit_limit = formData.creditLimit
      }

      if (formData.minimumPaymentType === 'fixed' && formData.minimumPayment) {
        accountData.fixed_payment = formData.minimumPayment
      }

      if (formData.paymentDueDay) {
        accountData.payment_due_day = parseInt(formData.paymentDueDay)
      }

      if (isEditMode) {
        setIsUpdating(true)
        await updateAccount({ id: account.id, data: accountData })
        setIsUpdating(false)
      } else {
        await createAccount(accountData)
      }
      setSavedAccountName(formData.name)
      setStep('success')
    } catch (err) {
      setIsUpdating(false)
      setSubmitError(err instanceof Error ? err.message : isEditMode ? 'Failed to update account' : 'Failed to create account')
    }
  }

  const handleClose = () => {
    setStep('basics')
    setFormData(initialFormData)
    setErrors({})
    setSubmitError(null)
    setSavedAccountName('')
    onClose()
  }

  const handleAddAnother = () => {
    setStep('basics')
    setFormData(initialFormData)
    setErrors({})
    setSubmitError(null)
    setSavedAccountName('')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          {step !== 'success' && (
            <>
              <h2 className="text-xl font-semibold text-gray-900">
                {step === 'basics' && 'Account Basics'}
                {step === 'balance' && 'Balance & Interest'}
                {step === 'payment' && 'Payment Settings'}
                {step === 'review' && (isEditMode ? 'Review & Save' : 'Review & Create')}
              </h2>
              <div className="flex items-center gap-2 mt-3">
                {steps.map((s, i) => (
                  <div
                    key={s.key}
                    className={`h-1.5 flex-1 rounded-full ${
                      i <= currentStepIndex ? 'bg-primary-500' : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Step {currentStepIndex + 1} of {steps.length}
              </p>
            </>
          )}
          {step === 'success' && (
            <h2 className="text-xl font-semibold text-gray-900">
              {isEditMode ? 'Account Updated' : 'Account Added'}
            </h2>
          )}
        </div>

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto flex-1">
          {submitError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              {submitError}
            </div>
          )}

          {step === 'basics' && (
            <StepAccountBasics
              formData={formData}
              updateFormData={updateFormData}
              onNext={handleNext}
              onBack={handleBack}
              errors={errors}
            />
          )}

          {step === 'balance' && (
            <StepBalanceInterest
              formData={formData}
              updateFormData={updateFormData}
              onNext={handleNext}
              onBack={handleBack}
              errors={errors}
            />
          )}

          {step === 'payment' && (
            <StepPaymentSettings
              formData={formData}
              updateFormData={updateFormData}
              onNext={handleNext}
              onBack={handleBack}
              errors={errors}
            />
          )}

          {step === 'review' && (
            <StepReview formData={formData} onEditStep={handleEditStep} />
          )}

          {step === 'success' && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-emerald-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <p className="text-lg font-medium text-gray-900">
                {isEditMode ? 'Account Updated!' : 'Account Added!'}
              </p>
              <p className="mt-2 text-gray-600">
                <span className="font-medium">{savedAccountName}</span> has been {isEditMode ? 'updated' : 'added to your accounts'}.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-between">
          {step === 'basics' && (
            <>
              <button
                onClick={handleClose}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Cancel
              </button>
              <button
                onClick={handleNext}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                Next
              </button>
            </>
          )}

          {(step === 'balance' || step === 'payment') && (
            <>
              <button
                onClick={handleBack}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                Next
              </button>
            </>
          )}

          {step === 'review' && (
            <>
              <button
                onClick={handleBack}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={isCreating || isUpdating}
                className="px-4 py-2 bg-accent-500 text-white rounded-md hover:bg-accent-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isEditMode
                  ? (isUpdating ? 'Saving...' : 'Save Changes')
                  : (isCreating ? 'Adding...' : 'Add Account')}
              </button>
            </>
          )}

          {step === 'success' && (
            <>
              {!isEditMode && (
                <button
                  onClick={handleAddAnother}
                  className="px-4 py-2 text-primary-600 hover:text-primary-700 font-medium"
                >
                  Add Another Account
                </button>
              )}
              {isEditMode && <div />}
              <button
                onClick={handleClose}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
