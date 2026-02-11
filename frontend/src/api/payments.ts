import client from './client'

export interface ActualPayment {
  id: number
  account_id: number
  account_name: string
  payment_date: string
  amount: string
  principal_paid: string | null
  interest_paid: string | null
  new_balance: string | null
  notes: string | null
  created_at: string
}

export interface ActualPaymentCreate {
  account_id: number
  payment_date: string
  amount: string
  principal_paid?: string
  interest_paid?: string
  new_balance?: string
  notes?: string
}

export interface UpcomingPayment {
  account_id: number
  account_name: string
  total_balance: string
  minimum_payment: string
  payment_due_day: number
  days_until_due: number
  urgency: 'overdue' | 'urgent' | 'soon' | 'normal'
}

export interface RecentPaymentSummary {
  id: number
  account_id: number
  account_name: string
  payment_date: string
  amount: string
}

export interface PaymentStats {
  total_paid_all_time: string
  total_paid_this_month: string
  starting_debt: string
  current_debt: string
  total_paid_down: string
  percent_paid_off: string
  recent_payments: RecentPaymentSummary[]
  upcoming_payments: UpcomingPayment[]
}

export const paymentsApi = {
  list: async (accountId?: number): Promise<ActualPayment[]> => {
    const params = accountId ? { account_id: accountId } : {}
    const response = await client.get('/payments/actual', { params })
    return response.data
  },

  create: async (data: ActualPaymentCreate): Promise<ActualPayment> => {
    const response = await client.post('/payments/actual', data)
    return response.data
  },

  delete: async (id: number): Promise<void> => {
    await client.delete(`/payments/actual/${id}`)
  },

  getStats: async (): Promise<PaymentStats> => {
    const response = await client.get('/payments/stats')
    return response.data
  },
}
