import { useState, useEffect } from 'react'
import { Account } from '../api/accounts'
import { usePayments } from '../hooks/usePayments'
import { formatCurrency } from '../utils/format'

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  accounts: Account[]
  preselectedAccountId?: number
}

export function PaymentModal({ isOpen, onClose, accounts, preselectedAccountId }: PaymentModalProps) {
  const { createPayment, isCreating } = usePayments()

  const [selectedAccountId, setSelectedAccountId] = useState<number | ''>(preselectedAccountId || '')
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(() => {
    const today = new Date()
    return today.toISOString().split('T')[0]
  })
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)

  useEffect(() => {
    if (preselectedAccountId) {
      setSelectedAccountId(preselectedAccountId)
    }
  }, [preselectedAccountId])

  const selectedAccount = accounts.find(a => a.id === selectedAccountId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!selectedAccountId || !amount || !paymentDate) {
      setError('Please fill in all required fields')
      return
    }

    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid payment amount')
      return
    }

    try {
      await createPayment({
        account_id: selectedAccountId as number,
        amount: amount,
        payment_date: paymentDate,
        notes: notes || undefined,
      })

      // Show success animation
      setShowSuccess(true)
      setTimeout(() => {
        handleClose()
      }, 1500)
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || 'Failed to record payment')
      } else {
        setError('Failed to record payment')
      }
    }
  }

  const handleClose = () => {
    setSelectedAccountId(preselectedAccountId || '')
    setAmount('')
    setPaymentDate(new Date().toISOString().split('T')[0])
    setNotes('')
    setError(null)
    setShowSuccess(false)
    onClose()
  }

  const handleQuickAmount = (quickAmount: string) => {
    setAmount(quickAmount)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Record Payment</h2>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          {showSuccess ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-lg font-medium text-gray-900">Payment Recorded!</p>
              <p className="mt-2 text-gray-600">
                {formatCurrency(parseFloat(amount))} paid to {selectedAccount?.name}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
                  {error}
                </div>
              )}

              {/* Account Selection */}
              <div>
                <label htmlFor="account" className="block text-sm font-medium text-gray-700 mb-1">
                  Account
                </label>
                <select
                  id="account"
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value ? parseInt(e.target.value) : '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Select an account</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name} ({formatCurrency(parseFloat(account.total_balance))})
                    </option>
                  ))}
                </select>
              </div>

              {/* Amount */}
              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                  <input
                    type="number"
                    id="amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>

                {/* Quick amount buttons */}
                {selectedAccount && (
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickAmount(selectedAccount.calculated_minimum)}
                      className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      Min: {formatCurrency(parseFloat(selectedAccount.calculated_minimum))}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAmount(selectedAccount.total_balance)}
                      className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      Full: {formatCurrency(parseFloat(selectedAccount.total_balance))}
                    </button>
                  </div>
                )}
              </div>

              {/* Payment Date */}
              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  id="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              {/* Notes (optional) */}
              <div>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
                  Notes <span className="text-gray-400">(optional)</span>
                </label>
                <input
                  type="text"
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Autopay, extra payment"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {!showSuccess && (
          <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-700 hover:text-gray-900"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isCreating || !selectedAccountId || !amount}
              className="px-4 py-2 bg-accent-500 text-white rounded-md hover:bg-accent-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
