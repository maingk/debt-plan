import client from './client'

export type StrategyType = 'snowball' | 'avalanche' | 'avalanche_transfer' | 'hybrid' | 'custom'
export type BudgetType = 'fixed_total' | 'minimums_plus_extra'

export interface StrategyRequest {
  strategy_type: StrategyType
  budget_type: BudgetType
  monthly_budget: string
  extra_payment?: string
  hybrid_threshold?: string
  custom_priority?: number[]
}

export interface AccountPayoff {
  account_id: number
  account_name: string
  starting_balance: string
  total_paid: string
  total_interest: string
  payoff_month: number
  payoff_date: string
}

export interface MonthlyBreakdown {
  month_number: number
  month_date: string
  payments: Record<number, string>
  balances: Record<number, string>
  interest_paid: Record<number, string>
  total_paid: string
  total_interest: string
  total_remaining: string
}

export interface PayoffProjection {
  strategy_type: StrategyType
  months_to_payoff: number
  payoff_date: string
  total_paid: string
  total_interest: string
  total_principal: string
  account_payoffs: AccountPayoff[]
  monthly_breakdown: MonthlyBreakdown[]
}

export interface StrategyComparison {
  projections: Record<string, PayoffProjection>
  recommended: string
  interest_savings: Record<string, string>
}

export interface StrategyInfo {
  type: string
  name: string
  description: string
}

export interface TransferRecommendation {
  from_account_id: number
  from_account_name: string
  to_account_id: number
  to_account_name: string
  transfer_amount: string
  transfer_fee: string
  promotional_rate: string
  promo_duration_months: number
  interest_saved: string
  net_savings: string
  recommendation: string
}

export const strategiesApi = {
  calculate: async (request: StrategyRequest): Promise<PayoffProjection> => {
    const response = await client.post('/strategies/calculate', request)
    return response.data
  },

  compare: async (request: StrategyRequest): Promise<StrategyComparison> => {
    const response = await client.post('/strategies/compare', request)
    return response.data
  },

  listTypes: async (): Promise<StrategyInfo[]> => {
    const response = await client.get('/strategies/types')
    return response.data
  },

  getTransferRecommendations: async (monthlyBudget: string): Promise<TransferRecommendation[]> => {
    const response = await client.post('/strategies/transfer-recommendations', null, {
      params: { monthly_budget: monthlyBudget }
    })
    return response.data
  },
}
