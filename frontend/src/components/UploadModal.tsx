import { useState, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  accountsApi,
  UploadPreviewResponse,
  UploadAccountPreview,
  ConflictAction,
  ConflictResolution,
} from '../api/accounts'
import { formatCurrency } from '../utils/format'

interface UploadModalProps {
  isOpen: boolean
  onClose: () => void
}

type UploadStep = 'select' | 'preview' | 'importing' | 'done'

export function UploadModal({ isOpen, onClose }: UploadModalProps) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<UploadStep>('select')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<UploadPreviewResponse | null>(null)
  const [resolutions, setResolutions] = useState<Record<string, ConflictAction>>({})
  const [error, setError] = useState<string | null>(null)
  const [importedCount, setImportedCount] = useState(0)

  const previewMutation = useMutation({
    mutationFn: accountsApi.uploadPreview,
    onSuccess: (data) => {
      setPreview(data)
      // Set default resolutions for duplicates
      const defaults: Record<string, ConflictAction> = {}
      data.accounts.forEach((acc) => {
        if (acc.is_duplicate) {
          defaults[acc.name] = 'skip' // Default to skip for safety
        }
      })
      setResolutions(defaults)
      setStep('preview')
    },
    onError: (err: Error) => {
      setError(err.message || 'Failed to parse file')
    },
  })

  const confirmMutation = useMutation({
    mutationFn: accountsApi.uploadConfirm,
    onSuccess: (data) => {
      setImportedCount(data.length)
      setStep('done')
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
    onError: (err: Error) => {
      setError(err.message || 'Failed to import accounts')
      setStep('preview')
    },
  })

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setError(null)
    }
  }

  const handlePreview = () => {
    if (selectedFile) {
      setError(null)
      previewMutation.mutate(selectedFile)
    }
  }

  const handleConfirm = () => {
    if (!preview) return

    setStep('importing')
    const resolutionList: ConflictResolution[] = preview.accounts
      .filter((acc) => acc.is_duplicate)
      .map((acc) => ({
        account_name: acc.name,
        action: resolutions[acc.name] || 'skip',
      }))

    confirmMutation.mutate({
      upload_id: preview.upload_id,
      resolutions: resolutionList,
    })
  }

  const handleClose = () => {
    setStep('select')
    setSelectedFile(null)
    setPreview(null)
    setResolutions({})
    setError(null)
    setImportedCount(0)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    onClose()
  }

  const setResolution = (accountName: string, action: ConflictAction) => {
    setResolutions((prev) => ({ ...prev, [accountName]: action }))
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {step === 'select' && 'Upload Debt Data'}
            {step === 'preview' && 'Review Import'}
            {step === 'importing' && 'Importing...'}
            {step === 'done' && 'Import Complete'}
          </h2>
        </div>

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              {error}
            </div>
          )}

          {step === 'select' && (
            <div className="space-y-4">
              <p className="text-gray-600">
                Select an Excel file (.xlsx) containing your debt account data.
              </p>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer text-blue-600 hover:text-blue-700"
                >
                  <span className="text-4xl block mb-2">📄</span>
                  <span className="font-medium">Click to select file</span>
                </label>

                {selectedFile && (
                  <p className="mt-4 text-sm text-gray-600">
                    Selected: <span className="font-medium">{selectedFile.name}</span>
                  </p>
                )}
              </div>

              <p className="text-sm text-gray-500">
                Use the template from <code className="bg-gray-100 px-1 rounded">sample_data/debt_template.xlsx</code>
              </p>
            </div>
          )}

          {step === 'preview' && preview && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="flex gap-4 text-sm">
                <div className="bg-green-50 text-green-700 px-3 py-2 rounded-md">
                  {preview.new_count} new account{preview.new_count !== 1 ? 's' : ''}
                </div>
                {preview.duplicate_count > 0 && (
                  <div className="bg-yellow-50 text-yellow-700 px-3 py-2 rounded-md">
                    {preview.duplicate_count} duplicate{preview.duplicate_count !== 1 ? 's' : ''} found
                  </div>
                )}
              </div>

              {/* Account list */}
              <div className="space-y-3">
                {preview.accounts.map((account) => (
                  <AccountPreviewRow
                    key={account.name}
                    account={account}
                    resolution={resolutions[account.name]}
                    onResolutionChange={(action) => setResolution(account.name, action)}
                  />
                ))}
              </div>
            </div>
          )}

          {step === 'importing' && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Importing your accounts...</p>
            </div>
          )}

          {step === 'done' && (
            <div className="text-center py-8">
              <span className="text-5xl block mb-4">✅</span>
              <p className="text-lg font-medium text-gray-900">
                Successfully imported {importedCount} account{importedCount !== 1 ? 's' : ''}
              </p>
              <p className="mt-2 text-gray-600">
                Your debt accounts are now ready for analysis.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          {step === 'select' && (
            <>
              <button
                onClick={handleClose}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Cancel
              </button>
              <button
                onClick={handlePreview}
                disabled={!selectedFile || previewMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {previewMutation.isPending ? 'Processing...' : 'Preview Import'}
              </button>
            </>
          )}

          {step === 'preview' && (
            <>
              <button
                onClick={() => setStep('select')}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                Back
              </button>
              <button
                onClick={handleConfirm}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Import Accounts
              </button>
            </>
          )}

          {step === 'done' && (
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

interface AccountPreviewRowProps {
  account: UploadAccountPreview
  resolution?: ConflictAction
  onResolutionChange: (action: ConflictAction) => void
}

function AccountPreviewRow({ account, resolution, onResolutionChange }: AccountPreviewRowProps) {
  const balance = parseFloat(account.total_balance)
  const existingBalance = account.existing_balance ? parseFloat(account.existing_balance) : null

  return (
    <div
      className={`border rounded-lg p-4 ${
        account.is_duplicate ? 'border-yellow-300 bg-yellow-50' : 'border-gray-200'
      }`}
    >
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-900">{account.name}</span>
            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
              {account.account_type === 'credit_card' ? 'Credit Card' : 'Loan'}
            </span>
            {account.is_duplicate && (
              <span className="text-xs px-2 py-0.5 bg-yellow-200 text-yellow-800 rounded">
                Duplicate
              </span>
            )}
          </div>
          <div className="mt-1 text-sm text-gray-600">
            {account.segment_count} balance segment{account.segment_count !== 1 ? 's' : ''}
            {account.has_transfer_offers && ' • Has transfer offers'}
          </div>
        </div>
        <div className="text-right">
          <div className="font-medium text-gray-900">{formatCurrency(balance)}</div>
          {account.is_duplicate && existingBalance !== null && (
            <div className="text-sm text-gray-500">
              Existing: {formatCurrency(existingBalance)}
            </div>
          )}
        </div>
      </div>

      {account.is_duplicate && (
        <div className="mt-3 pt-3 border-t border-yellow-200">
          <p className="text-sm text-yellow-800 mb-2">
            An account with this name already exists. What would you like to do?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => onResolutionChange('skip')}
              className={`px-3 py-1.5 text-sm rounded-md border ${
                resolution === 'skip'
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              Skip
            </button>
            <button
              onClick={() => onResolutionChange('update')}
              className={`px-3 py-1.5 text-sm rounded-md border ${
                resolution === 'update'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              Update Existing
            </button>
            <button
              onClick={() => onResolutionChange('create_new')}
              className={`px-3 py-1.5 text-sm rounded-md border ${
                resolution === 'create_new'
                  ? 'bg-green-600 text-white border-green-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              Create New
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
