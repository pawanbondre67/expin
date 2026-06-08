import { Link } from 'react-router-dom'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { formatCurrency } from '@/utils/formatters'
import { useSettingsStore } from '@/store/settingsStore'

export function YourMoneyCards({ snapshot }) {
  const currency = useSettingsStore((s) => s.currency)
  const { income, expense } = snapshot

  const cards = [
    {
      label: 'Income',
      value: income,
      icon: TrendingUp,
      iconClass: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400',
      valueClass: 'text-income',
      to: `/report?type=income&month=${snapshot.monthStr}`,
    },
    {
      label: 'Expenses',
      value: expense,
      icon: TrendingDown,
      iconClass: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400',
      valueClass: 'text-expense',
      to: `/report?type=expense&month=${snapshot.monthStr}`,
    },
  ]

  return (
    <div>
      <h2 className="mb-3 font-display text-base font-semibold text-slate-900 dark:text-white">
        Your money
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {cards.map(({ label, value, icon: Icon, iconClass, valueClass, to }) => (
          <Link key={label} to={to} className="block">
            <Card className="transition-colors hover:border-accent/30">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                  <p className={`mt-2 font-display text-xl font-bold ${valueClass}`}>
                    {formatCurrency(value, currency)}
                  </p>
                </div>
                <div className={`rounded-xl p-2.5 ${iconClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
