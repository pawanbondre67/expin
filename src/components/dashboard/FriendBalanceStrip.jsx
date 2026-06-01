import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { useFriends } from '@/hooks/useFriends'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency } from '@/utils/formatters'
import { cn } from '@/lib/utils'

export function FriendBalanceStrip() {
  const { balances } = useFriends()
  const currency = useSettingsStore((s) => s.currency)

  if (balances.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>People</CardTitle>
      </CardHeader>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {balances.map(({ friend, balance }) => (
          <Link
            key={friend.id}
            to={`/friends/${friend.id}`}
            className="flex shrink-0 items-center gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-2 transition-colors hover:border-accent/30 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800"
          >
            <span className="text-xl">{friend.avatar}</span>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">{friend.name}</p>
              <p
                className={cn(
                  'text-xs font-semibold',
                  balance > 0 && 'text-income',
                  balance < 0 && 'text-expense',
                  balance === 0 && 'text-slate-400 dark:text-slate-500',
                )}
              >
                {balance > 0 && `+${formatCurrency(balance, currency)}`}
                {balance < 0 && formatCurrency(Math.abs(balance), currency)}
                {balance === 0 && 'Settled'}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  )
}
