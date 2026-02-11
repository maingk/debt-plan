import client from './client'

export interface BalanceSegment {
  id: number
  balance: string
  interest_rate: string
  description: string | null
  is_promotional: boolean
  promo_expires_at: string | null
  post_promo_rate: string | null
}

export interface TransferOffer {
  id: number
  name: string | null
  promotional_rate: string
  promo_duration_months: number
  transfer_fee_percent: string
  transfer_fee_minimum: string
  max_transfer_amount: string | null
  offer_expires_at: string | null
  post_promo_rate: string | null
}

export interface Account {
  id: number
  name: string
  account_type: 'credit_card' | 'personal_loan'
  credit_limit: string | null
  minimum_payment: string | null
  fixed_payment: string | null
  minimum_payment_rules: Record<string, number> | null
  priority: number | null
  payment_due_day: number | null
  starting_balance: string | null
  total_balance: string
  effective_rate: string
  calculated_minimum: string
  balance_segments: BalanceSegment[]
  transfer_offers: TransferOffer[]
  created_at: string
  updated_at: string
}

export interface AccountCreate {
  name: string
  account_type: 'credit_card' | 'personal_loan'
  credit_limit?: string
  minimum_payment?: string
  fixed_payment?: string
  minimum_payment_rules?: Record<string, number>
  priority?: number
  payment_due_day?: number
  balance_segments?: Omit<BalanceSegment, 'id'>[]
  transfer_offers?: Omit<TransferOffer, 'id'>[]
}

// Upload preview types
export interface UploadAccountPreview {
  name: string
  account_type: 'credit_card' | 'personal_loan'
  total_balance: string
  segment_count: number
  has_transfer_offers: boolean
  is_duplicate: boolean
  existing_account_id: number | null
  existing_balance: string | null
}

export interface UploadPreviewResponse {
  upload_id: string
  accounts: UploadAccountPreview[]
  new_count: number
  duplicate_count: number
}

export type ConflictAction = 'skip' | 'update' | 'create_new'

export interface ConflictResolution {
  account_name: string
  action: ConflictAction
}

export interface UploadConfirmRequest {
  upload_id: string
  resolutions: ConflictResolution[]
}

export const accountsApi = {
  list: async (): Promise<Account[]> => {
    const response = await client.get('/accounts/')
    return response.data
  },

  get: async (id: number): Promise<Account> => {
    const response = await client.get(`/accounts/${id}`)
    return response.data
  },

  create: async (data: AccountCreate): Promise<Account> => {
    const response = await client.post('/accounts/', data)
    return response.data
  },

  update: async (id: number, data: Partial<AccountCreate>): Promise<Account> => {
    const response = await client.patch(`/accounts/${id}`, data)
    return response.data
  },

  delete: async (id: number): Promise<void> => {
    await client.delete(`/accounts/${id}`)
  },

  uploadExcel: async (file: File): Promise<Account[]> => {
    const formData = new FormData()
    formData.append('file', file)

    const response = await client.post('/accounts/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  uploadPreview: async (file: File): Promise<UploadPreviewResponse> => {
    const formData = new FormData()
    formData.append('file', file)

    const response = await client.post('/accounts/upload/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  uploadConfirm: async (request: UploadConfirmRequest): Promise<Account[]> => {
    const response = await client.post('/accounts/upload/confirm', request)
    return response.data
  },
}
