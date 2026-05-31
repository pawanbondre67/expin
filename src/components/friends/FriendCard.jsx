import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/utils/formatters'
import { getBalanceLabel } from '@/utils/calculations'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/utils'

export function FriendCard({ friend, balance }) {
  const currency = useSettingsStore((s) => s.currency)
  const label = getBalanceLabel(balance)

  return (
    <Link to={`/friends/${friend.id}`}>
      <Card className="transition-transform hover:-translate-y-0.5 hover:shadow-lg">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-lg font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {friend.avatar}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold text-slate-900 dark:text-white">
              {friend.name}
            </p>
            {friend.phone && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{friend.phone}</p>
            )}
            <Badge
              className="mt-1"
              variant={
                label.color === 'income'
                  ? 'income'
                  : label.color === 'expense'
                    ? 'expense'
                    : 'default'
              }
            >
              {label.text}
            </Badge>
          </div>
          <p
            className={cn(
              'shrink-0 font-display text-base font-bold',
              balance > 0 && 'text-income',
              balance < 0 && 'text-expense',
              balance === 0 && 'text-slate-400 dark:text-slate-500',
            )}
          >
            {balance === 0
              ? '—'
              : formatCurrency(Math.abs(balance), currency)}
          </p>
        </div>
      </Card>
    </Link>
  )
}
