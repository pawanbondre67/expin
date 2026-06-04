import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { TrendingDown, TrendingUp, Users, Wallet } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { formatCurrency } from '@/utils/formatters'
import { getPeopleNetSummary } from '@/utils/calculations'
import { useSettingsStore } from '@/store/settingsStore'
import { useFriendStore } from '@/store/friendStore'
import { cn } from '@/lib/utils'

export function SummaryCards({ snapshot }) {
  const currency = useSettingsStore((s) => s.currency)
  const friends = useFriendStore((s) => s.friends)
  const transactions = useFriendStore((s) => s.transactions)
  const { income, expense, totalBalance } = snapshot

  const peopleNet = useMemo(
    () => getPeopleNetSummary(friends, transactions),
    [friends, transactions],
  )

  const cards = [
    {
      label: 'Available balance',
      value: totalBalance,
      hint: null,
      icon: Wallet,
      color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/50',
      to: null,
    },
    {
      label: 'Monthly Income',
      value: income,
      icon: TrendingUp,
      color: 'text-income bg-emerald-50 dark:bg-emerald-950/50',
      to: null,
    },
    {
      label: 'Monthly Expenses',
      value: expense,
      icon: TrendingDown,
      color: 'text-expense bg-rose-50 dark:bg-rose-950/50',
      to: null,
    },
    {
      label: 'To recover',
      value: peopleNet.owedToYou,
      hint: null,
      icon: Users,
      color: 'text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950/50',
      valueClassName:
        peopleNet.owedToYou > 0
          ? 'text-income'
          : 'text-slate-900 dark:text-white',
      to: '/friends',
    },
  ]

  return (
    <div className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-4 lg:gap-4">
      {cards.map(({ label, value, hint, icon: Icon, color, valueClassName, to }) => {
        const inner = (
          <Card
            className={cn(
              'relative h-full overflow-hidden',
              to && 'transition-colors hover:border-accent/30',
            )}
          >
            <div className="flex h-full items-start justify-between">
              <div className="min-w-0 flex-1">
                <p className="min-h-[2.5rem] text-sm leading-snug text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <p
                  className={cn(
                    'mt-2 font-display text-2xl font-bold',
                    valueClassName ?? 'text-slate-900 dark:text-white',
                  )}
                >
                  {formatCurrency(value, currency)}
                </p>
                {hint && (
                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    {hint}
                  </p>
                )}
              </div>
              <div className={`rounded-xl p-2.5 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </Card>
        )

        return to ? (
          <Link key={label} to={to} className="block h-full min-h-0">
            {inner}
          </Link>
        ) : (
          <div key={label} className="h-full min-h-0">
            {inner}
          </div>
        )
      })}
    </div>
  )
}
