import { TrendingDown, TrendingUp, Wallet, PiggyBank } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { formatCurrency } from '@/utils/formatters'
import { getSavingsPercent } from '@/utils/calculations'
import { useSettingsStore } from '@/store/settingsStore'

export function SummaryCards({ monthlyTotals }) {
  const currency = useSettingsStore((s) => s.currency)
  const { income, expense, balance } = monthlyTotals
  const savings = getSavingsPercent(income, expense)

  const cards = [
    {
      label: 'Total Balance',
      value: balance,
      icon: Wallet,
      color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/50',
    },
    {
      label: 'Monthly Income',
      value: income,
      icon: TrendingUp,
      color: 'text-income bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Monthly Expenses',
      value: expense,
      icon: TrendingDown,
      color: 'text-expense bg-rose-50 dark:bg-rose-950/50',
    },
    {
      label: 'Savings',
      value: savings,
      icon: PiggyBank,
      color: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/50',
      suffix: '%',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {cards.map(({ label, value, icon: Icon, color, suffix }) => (
        <Card key={label} className="relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {suffix
                  ? `${value}${suffix}`
                  : formatCurrency(value, currency)}
              </p>
            </div>
            <div className={`rounded-xl p-2.5 ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
