import { formatCurrency, formatDate } from '@/utils/formatters'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/utils'

export function FriendLedger({ transactions }) {
  const currency = useSettingsStore((s) => s.currency)

  if (transactions.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        No ledger entries yet. Record a transaction below.
      </p>
    )
  }

  return (
    <ul className="space-y-2">
      {transactions.map((t) => (
        <li
          key={t.id}
          className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-4 py-3"
        >
          <div>
            <p className="text-sm font-medium text-slate-900">
              {t.type === 'gave' ? 'You gave' : 'You got'}
            </p>
            <p className="text-xs text-slate-500">{t.note || '—'}</p>
            <p className="text-xs text-slate-400">{formatDate(t.date)}</p>
          </div>
          <span
            className={cn(
              'font-semibold',
              t.type === 'got' ? 'text-income' : 'text-expense',
            )}
          >
            {t.type === 'got' ? '+' : '-'}
            {formatCurrency(t.amount, currency)}
          </span>
        </li>
      ))}
    </ul>
  )
}
