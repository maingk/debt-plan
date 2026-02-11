import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { strategiesApi, StrategyComparison, BudgetType, TransferRecommendation } from '../api/strategies'
import { useAccounts } from '../hooks/useAccounts'
import { formatCurrency } from '../utils/format'
import PaymentForecastTable from '../components/PaymentForecastTable'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

// Strategy icons as simple SVG components
const SnowballIcon = () => (
  <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="12" className="fill-primary-100 stroke-primary-500" strokeWidth="2"/>
    <circle cx="16" cy="16" r="6" className="fill-primary-200"/>
    <circle cx="16" cy="16" r="2" className="fill-primary-500"/>
  </svg>
)

const AvalancheIcon = () => (
  <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none">
    <path d="M16 4L28 28H4L16 4Z" className="fill-primary-100 stroke-primary-500" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M16 12L22 24H10L16 12Z" className="fill-primary-200"/>
  </svg>
)

const HybridIcon = () => (
  <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none">
    <rect x="6" y="6" width="20" height="20" rx="4" className="fill-primary-100 stroke-primary-500" strokeWidth="2"/>
    <circle cx="12" cy="16" r="3" className="fill-primary-300"/>
    <circle cx="20" cy="16" r="3" className="fill-primary-500"/>
  </svg>
)

const strategyIcons: Record<string, JSX.Element> = {
  snowball: <SnowballIcon />,
  avalanche: <AvalancheIcon />,
  hybrid: <HybridIcon />,
}

const strategyDescriptions: Record<string, string> = {
  snowball: 'Pay smallest balances first for quick psychological wins',
  avalanche: 'Pay highest interest rates first to minimize total interest',
  hybrid: 'Clear small debts quickly, then tackle high-interest balances',
}

export default function Strategies() {
  const { accounts, totalMinimum, isLoading: accountsLoading } = useAccounts()
  const [budgetType, setBudgetType] = useState<BudgetType>('fixed_total')
  const [monthlyBudget, setMonthlyBudget] = useState('')
  const [comparison, setComparison] = useState<StrategyComparison | null>(null)
  const [transferRecommendations, setTransferRecommendations] = useState<TransferRecommendation[]>([])
  const [selectedStrategy, setSelectedStrategy] = useState<string | null>(null)

  const compareMutation = useMutation({
    mutationFn: strategiesApi.compare,
    onSuccess: (data) => {
      setComparison(data)
      setSelectedStrategy(data.recommended)
    },
  })

  const transferMutation = useMutation({
    mutationFn: strategiesApi.getTransferRecommendations,
    onSuccess: (data) => setTransferRecommendations(data),
  })

  useEffect(() => {
    if (comparison && monthlyBudget) {
      transferMutation.mutate(monthlyBudget)
    }
  }, [comparison, monthlyBudget])

  const handleCompare = () => {
    const budget = parseFloat(monthlyBudget)
    if (isNaN(budget) || budget <= 0) return

    compareMutation.mutate({
      strategy_type: 'avalanche',
      budget_type: budgetType,
      monthly_budget: monthlyBudget,
    })
  }

  if (accountsLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-primary-200 rounded-full"></div>
          <div className="absolute top-0 left-0 w-16 h-16 border-4 border-primary-500 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p className="mt-4 text-slate-500 font-medium">Loading your accounts...</p>
      </div>
    )
  }

  if (accounts.length === 0) {
    return (
      <div className="card p-12 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <h3 className="font-display text-xl font-bold text-slate-800">No accounts yet</h3>
        <p className="mt-2 text-slate-500">
          Add your debt accounts first to compare payoff strategies.
        </p>
        <a href="/accounts" className="btn-primary inline-block mt-6">
          Add Accounts
        </a>
      </div>
    )
  }

  // Filter out hybrid strategy from display
  const visibleStrategies = ['snowball', 'avalanche']

  const chartData = comparison
    ? Object.entries(comparison.projections)
        .filter(([name]) => visibleStrategies.includes(name))
        .map(([name, proj]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          interest: parseFloat(proj.total_interest),
          months: proj.months_to_payoff,
          isRecommended: name === comparison.recommended,
        }))
    : []

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="animate-fade-in">
        <div className="flex items-center gap-3 mb-2">
          <div className="accent-line"></div>
          <span className="text-sm font-display font-semibold text-primary-600 uppercase tracking-wider">
            Strategy Planner
          </span>
        </div>
        <h1 className="font-display text-4xl font-bold text-slate-900 tracking-tight">
          Find Your Best Path to
          <span className="text-gradient"> Debt Freedom</span>
        </h1>
        <p className="mt-3 text-lg text-slate-500 max-w-2xl">
          Compare strategies and discover how to minimize interest while maximizing your payoff momentum.
        </p>
      </div>

      {/* Budget Input Card */}
      <div className="card p-8 animate-slide-up">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/25">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="section-heading">Set Your Monthly Budget</h2>
            <p className="text-sm text-slate-500">How much can you put toward debt each month?</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="label">Budget Type</label>
            <select
              value={budgetType}
              onChange={(e) => setBudgetType(e.target.value as BudgetType)}
              className="select"
            >
              <option value="fixed_total">Fixed Monthly Total</option>
              <option value="minimums_plus_extra">Minimums + Extra</option>
            </select>
          </div>

          <div>
            <label className="label">
              {budgetType === 'fixed_total' ? 'Monthly Payment' : 'Extra Above Minimums'}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 font-display font-semibold">
                $
              </span>
              <input
                type="number"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                placeholder={budgetType === 'fixed_total' ? `Min: ${totalMinimum.toFixed(0)}` : '500'}
                className="input pl-8"
              />
            </div>
            {budgetType === 'fixed_total' && (
              <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                Minimum required: {formatCurrency(totalMinimum)}
              </p>
            )}
          </div>

          <div className="flex items-end">
            <button
              onClick={handleCompare}
              disabled={compareMutation.isPending || !monthlyBudget}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {compareMutation.isPending ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Calculating...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Compare Strategies
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {comparison && (
        <div className="space-y-10">
          {/* Recommendation Hero */}
          <div
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-primary-600 p-8 md:p-10 shadow-elevated animate-scale-in"
          >
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-400/20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"></div>

            <div className="relative">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <span className="text-emerald-100 font-display font-semibold text-sm uppercase tracking-wider">
                  Recommended Strategy
                </span>
              </div>

              <h2 className="font-display text-4xl md:text-5xl font-bold text-white mb-3">
                {comparison.recommended.charAt(0).toUpperCase() + comparison.recommended.slice(1)}
              </h2>

              <p className="text-emerald-100 text-lg max-w-xl">
                {strategyDescriptions[comparison.recommended]}
              </p>

              <div className="mt-8 flex flex-wrap gap-6">
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-6 py-4">
                  <div className="text-emerald-100 text-sm font-medium mb-1">Interest Saved</div>
                  <div className="font-display text-3xl font-bold text-white tabular-nums">
                    {formatCurrency(parseFloat(comparison.interest_savings[comparison.recommended]))}
                  </div>
                </div>
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-6 py-4">
                  <div className="text-emerald-100 text-sm font-medium mb-1">Debt-Free In</div>
                  <div className="font-display text-3xl font-bold text-white tabular-nums">
                    {comparison.projections[comparison.recommended].months_to_payoff} months
                  </div>
                </div>
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-6 py-4">
                  <div className="text-emerald-100 text-sm font-medium mb-1">Freedom Date</div>
                  <div className="font-display text-3xl font-bold text-white">
                    {new Date(comparison.projections[comparison.recommended].payoff_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Strategy Cards */}
          <div>
            <h2 className="section-heading mb-6 flex items-center gap-3">
              <span className="accent-dot"></span>
              All Strategies Compared
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(comparison.projections)
                .filter(([name]) => visibleStrategies.includes(name))
                .map(([name, proj], index) => {
                const isRecommended = name === comparison.recommended
                const isSelected = name === selectedStrategy
                return (
                  <button
                    key={name}
                    onClick={() => setSelectedStrategy(name)}
                    className={`relative p-6 rounded-2xl transition-all duration-300 animate-slide-up text-left ${
                      isSelected
                        ? 'bg-gradient-to-br from-primary-50 via-white to-emerald-50 border-2 border-primary-300 shadow-glow-primary ring-2 ring-primary-400 ring-offset-2'
                        : 'card hover:scale-[1.02] hover:border-slate-300'
                    }`}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    {isRecommended && (
                      <div className="absolute -top-3 left-6">
                        <span className="badge badge-success shadow-sm">
                          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Best
                        </span>
                      </div>
                    )}
                    {isSelected && !isRecommended && (
                      <div className="absolute -top-3 right-6">
                        <span className="badge badge-info shadow-sm">
                          Viewing
                        </span>
                      </div>
                    )}

                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <div className="mb-3">{strategyIcons[name] || <HybridIcon />}</div>
                        <h3 className="font-display text-xl font-bold text-slate-800">
                          {name.charAt(0).toUpperCase() + name.slice(1)}
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">{strategyDescriptions[name]}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between py-3 border-t border-slate-100">
                        <span className="text-sm text-slate-500">Payoff Time</span>
                        <span className="font-display font-semibold text-slate-800 tabular-nums">
                          {proj.months_to_payoff} months
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-3 border-t border-slate-100">
                        <span className="text-sm text-slate-500">Total Interest</span>
                        <span className={`font-display font-semibold tabular-nums ${isSelected ? 'text-emerald-600' : 'text-slate-800'}`}>
                          {formatCurrency(parseFloat(proj.total_interest))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-3 border-t border-slate-100">
                        <span className="text-sm text-slate-500">Total Paid</span>
                        <span className="font-display font-semibold text-slate-800 tabular-nums">
                          {formatCurrency(parseFloat(proj.total_paid))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-3 border-t border-slate-100">
                        <span className="text-sm text-slate-500">Debt-Free Date</span>
                        <span className="font-display font-semibold text-slate-800">
                          {new Date(proj.payoff_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Interest Comparison Chart */}
          <div className="card p-8 animate-slide-up delay-200">
            <h2 className="section-heading mb-6 flex items-center gap-3">
              <span className="accent-dot"></span>
              Interest Comparison
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barCategoryGap="20%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontFamily: 'Outfit', fontWeight: 500 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontFamily: 'DM Sans' }}
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => [formatCurrency(value), 'Total Interest']}
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '12px 16px',
                      boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
                    }}
                    labelStyle={{ color: '#94a3b8', fontFamily: 'Outfit', fontWeight: 600, marginBottom: '4px' }}
                    itemStyle={{ color: '#fff', fontFamily: 'DM Sans' }}
                    cursor={{ fill: 'rgba(4, 201, 164, 0.1)' }}
                  />
                  <Bar dataKey="interest" radius={[8, 8, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.isRecommended ? '#04c9a4' : '#cbd5e1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Payment Forecast Table */}
          {selectedStrategy && comparison.projections[selectedStrategy] && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-500">Showing forecast for:</span>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-50 border border-primary-200 rounded-xl">
                  {strategyIcons[selectedStrategy]}
                  <span className="font-display font-semibold text-primary-700">
                    {selectedStrategy.charAt(0).toUpperCase() + selectedStrategy.slice(1)}
                  </span>
                  {selectedStrategy === comparison.recommended && (
                    <span className="text-xs text-emerald-600 font-medium">(Recommended)</span>
                  )}
                </span>
              </div>
              <PaymentForecastTable
                projection={comparison.projections[selectedStrategy]}
                accounts={accounts.map((acc) => ({ id: acc.id, name: acc.name }))}
              />
            </div>
          )}

          {/* Balance Transfer Recommendations */}
          <div className="card p-8 animate-slide-up delay-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-accent-500 to-accent-600 rounded-xl flex items-center justify-center shadow-lg shadow-accent-500/25">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              </div>
              <div>
                <h2 className="section-heading">Balance Transfer Opportunities</h2>
                <p className="text-sm text-slate-500">Potential moves to reduce your interest further</p>
              </div>
            </div>

            {transferMutation.isPending ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-10 h-10 border-3 border-slate-200 border-t-accent-500 rounded-full animate-spin"></div>
                <p className="mt-4 text-sm text-slate-500">Analyzing transfer opportunities...</p>
              </div>
            ) : transferRecommendations.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </div>
                <p className="text-slate-600 font-medium">No transfer opportunities found</p>
                <p className="text-sm text-slate-500 mt-1">
                  Add balance transfer offers to your accounts to see recommendations.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {transferRecommendations.map((rec, index) => {
                  const savings = parseFloat(rec.net_savings)
                  const isHighValue = savings > 500
                  const isMediumValue = savings > 100

                  return (
                    <div
                      key={index}
                      className={`relative p-5 rounded-2xl border-2 transition-all duration-300 hover:scale-[1.01] ${
                        isHighValue
                          ? 'bg-gradient-to-r from-emerald-50 to-primary-50 border-emerald-200'
                          : isMediumValue
                          ? 'bg-gradient-to-r from-primary-50 to-slate-50 border-primary-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      {isHighValue && (
                        <div className="absolute -top-2 -right-2">
                          <span className="flex h-6 w-6">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-6 w-6 bg-emerald-500 items-center justify-center">
                              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </span>
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 text-sm font-display font-semibold text-slate-800">
                            <span className="px-3 py-1 bg-white rounded-lg shadow-sm border border-slate-200">
                              {rec.from_account_name}
                            </span>
                            <svg className="w-5 h-5 text-primary-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                            </svg>
                            <span className="px-3 py-1 bg-primary-100 rounded-lg border border-primary-200 text-primary-700">
                              {rec.to_account_name}
                            </span>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {formatCurrency(parseFloat(rec.transfer_amount))}
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                              </svg>
                              {(parseFloat(rec.promotional_rate) * 100).toFixed(1)}% APR
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              {rec.promo_duration_months} months
                            </span>
                          </div>
                          <p className="mt-2 text-xs text-slate-500">{rec.recommendation}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 pl-4 border-l-2 border-slate-200">
                          <div className={`font-display text-2xl font-bold tabular-nums ${isHighValue ? 'text-emerald-600' : 'text-primary-600'}`}>
                            +{formatCurrency(savings)}
                          </div>
                          <div className="text-xs text-slate-500">
                            Fee: {formatCurrency(parseFloat(rec.transfer_fee))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
