import { useState } from 'react'
import { PayoffProjection } from '../api/strategies'
import { formatCurrency } from '../utils/format'

interface Account {
  id: number
  name: string
}

interface PaymentForecastTableProps {
  projection: PayoffProjection
  accounts: Account[]
}

export default function PaymentForecastTable({
  projection,
  accounts,
}: PaymentForecastTableProps) {
  const [showAllMonths, setShowAllMonths] = useState(false)

  // Filter to accounts that appear in the projection
  const activeAccountIds = new Set<number>()
  projection.monthly_breakdown.forEach((month) => {
    Object.keys(month.payments).forEach((id) => activeAccountIds.add(Number(id)))
  })

  const activeAccounts = accounts.filter((acc) => activeAccountIds.has(acc.id))

  // Determine how many rows to show
  const totalMonths = projection.monthly_breakdown.length
  const displayMonths = showAllMonths
    ? projection.monthly_breakdown
    : projection.monthly_breakdown.slice(0, 12)

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  }

  return (
    <div className="card p-8 animate-slide-up delay-100">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-slate-700 to-slate-800 rounded-xl flex items-center justify-center shadow-lg">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h2 className="section-heading">Payment Forecast</h2>
            <p className="text-sm text-slate-500">Month-by-month breakdown</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl">
          <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="font-display font-semibold text-slate-700 tabular-nums">
            {projection.months_to_payoff} months
          </span>
          <span className="text-slate-400 text-sm">to freedom</span>
        </div>
      </div>

      <div className="overflow-x-auto custom-scrollbar rounded-xl border border-slate-200">
        <table className="min-w-full">
          <thead>
            <tr className="bg-gradient-to-r from-slate-50 to-slate-100">
              <th className="px-4 py-4 text-left text-xs font-display font-semibold text-slate-600 uppercase tracking-wider sticky left-0 bg-gradient-to-r from-slate-50 to-slate-100 z-10">
                Month
              </th>
              {activeAccounts.map((account) => (
                <th
                  key={account.id}
                  colSpan={2}
                  className="px-4 py-4 text-center text-xs font-display font-semibold text-slate-600 uppercase tracking-wider border-l border-slate-200"
                >
                  <span className="truncate max-w-[120px] inline-block">{account.name}</span>
                </th>
              ))}
              <th
                colSpan={2}
                className="px-4 py-4 text-center text-xs font-display font-semibold text-slate-800 uppercase tracking-wider border-l-2 border-slate-300 bg-slate-100"
              >
                Total
              </th>
            </tr>
            <tr className="bg-slate-50">
              <th className="px-4 py-2 text-left text-xs font-medium text-slate-400 sticky left-0 bg-slate-50 z-10"></th>
              {activeAccounts.map((account) => (
                <th key={`${account.id}-headers`} className="contents">
                  <th className="px-4 py-2 text-right text-xs font-medium text-slate-400 border-l border-slate-200">
                    Payment
                  </th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-slate-400">
                    Balance
                  </th>
                </th>
              ))}
              <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 border-l-2 border-slate-300 bg-slate-100">
                Payment
              </th>
              <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 bg-slate-100">
                Balance
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {displayMonths.map((month, idx) => {
              const isPayoffMonth = month.accounts_paid_off?.length > 0
              return (
                <tr
                  key={month.month_number}
                  className={`transition-colors ${
                    isPayoffMonth
                      ? 'bg-gradient-to-r from-emerald-50 to-primary-50'
                      : idx % 2 === 0
                      ? 'bg-white hover:bg-slate-50'
                      : 'bg-slate-50/50 hover:bg-slate-50'
                  }`}
                >
                  <td className={`px-4 py-3 whitespace-nowrap text-sm font-medium sticky left-0 z-10 ${
                    isPayoffMonth
                      ? 'bg-gradient-to-r from-emerald-50 to-transparent text-emerald-800'
                      : idx % 2 === 0
                      ? 'bg-white text-slate-700'
                      : 'bg-slate-50/50 text-slate-700'
                  }`}>
                    <span className="font-display">{formatDate(month.month_date)}</span>
                    {isPayoffMonth && (
                      <span className="ml-2 inline-flex items-center justify-center w-5 h-5 bg-emerald-500 rounded-full">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </span>
                    )}
                  </td>
                  {activeAccounts.map((account) => {
                    const payment = month.payments[account.id]
                    const balance = month.balances[account.id]
                    const isPaidOff = balance === undefined || parseFloat(String(balance)) <= 0

                    return (
                      <td key={`${account.id}-data`} className="contents">
                        <td
                          className={`px-4 py-3 whitespace-nowrap text-sm text-right border-l border-slate-100 tabular-nums ${
                            isPaidOff ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {payment !== undefined
                            ? formatCurrency(parseFloat(String(payment)))
                            : '-'}
                        </td>
                        <td
                          className={`px-4 py-3 whitespace-nowrap text-sm text-right tabular-nums ${
                            isPaidOff
                              ? 'text-emerald-600 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          {isPaidOff ? (
                            <span className="inline-flex items-center gap-1">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                              Done
                            </span>
                          ) : balance !== undefined ? (
                            formatCurrency(parseFloat(String(balance)))
                          ) : (
                            '-'
                          )}
                        </td>
                      </td>
                    )
                  })}
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-display font-semibold text-slate-800 border-l-2 border-slate-200 bg-slate-50/80 tabular-nums">
                    {formatCurrency(parseFloat(String(month.total_paid)))}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-display font-semibold text-slate-800 bg-slate-50/80 tabular-nums">
                    {formatCurrency(parseFloat(String(month.total_remaining)))}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="bg-gradient-to-r from-slate-100 to-slate-200 border-t-2 border-slate-300">
              <td className="px-4 py-4 text-sm font-display font-bold text-slate-800 sticky left-0 bg-gradient-to-r from-slate-100 to-slate-200 z-10">
                Grand Total
              </td>
              {activeAccounts.map((account) => {
                const accountPayoff = projection.account_payoffs.find(
                  (p) => p.account_id === account.id
                )
                return (
                  <td key={`${account.id}-total`} className="contents">
                    <td className="px-4 py-4 text-sm text-right font-display font-semibold text-slate-800 border-l border-slate-200 tabular-nums">
                      {accountPayoff
                        ? formatCurrency(parseFloat(String(accountPayoff.total_paid)))
                        : '-'}
                    </td>
                    <td className="px-4 py-4 text-sm text-right text-slate-500 tabular-nums">
                      {accountPayoff && (
                        <span className="text-xs bg-slate-200 px-2 py-1 rounded-full">
                          {formatCurrency(parseFloat(String(accountPayoff.total_interest)))} int.
                        </span>
                      )}
                    </td>
                  </td>
                )
              })}
              <td className="px-4 py-4 text-right font-display font-bold text-slate-900 border-l-2 border-slate-300 tabular-nums">
                {formatCurrency(parseFloat(String(projection.total_paid)))}
              </td>
              <td className="px-4 py-4 text-right tabular-nums">
                <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded-full font-medium">
                  {formatCurrency(parseFloat(String(projection.total_interest)))} interest
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Show more/less toggle */}
      {totalMonths > 12 && (
        <div className="mt-6 text-center">
          <button
            onClick={() => setShowAllMonths(!showAllMonths)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-display font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-xl transition-all duration-200"
          >
            {showAllMonths ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
                Show first 12 months
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                Show all {totalMonths} months
              </>
            )}
          </button>
        </div>
      )}

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center gap-6 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-5 h-5 bg-emerald-500 rounded-full">
            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </span>
          <span>Account paid off</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-4 h-4 bg-gradient-to-r from-emerald-50 to-primary-50 border border-slate-200 rounded"></span>
          <span>Payoff month</span>
        </div>
      </div>
    </div>
  )
}
