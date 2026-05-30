import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency, formatShortDate } from '@/utils/formatters'
import { sortExpensesByLatest } from '@/utils/calculations'
import { useCategories } from '@/hooks/useCategories'
import { cn } from '@/lib/utils'

export function RecentTransactions({ limit = 5 }) {
  const allExpenses = useExpenseStore((s) => s.expenses)
  const expenses = useMemo(
    () => sortExpensesByLatest(allExpenses).slice(0, limit),
    [allExpenses, limit],
  )
  const currency = useSettingsStore((s) => s.currency)
  const { iconFor } = useCategories()

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Transactions</CardTitle>
        <Link
          to="/expenses"
          className="flex items-center gap-1 text-sm font-medium text-accent hover:underline"
        >
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </CardHeader>
      {expenses.length === 0 ? (
        <p className="text-sm text-slate-500">No transactions yet. Add your first expense!</p>
      ) : (
        <ul className="space-y-3">
          {expenses.map((e) => (
            <li
              key={e.id}
              className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-lg">
                  {iconFor(e.category)}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900">{e.category}</p>
                  <p className="text-xs text-slate-500">{e.note || '—'}</p>
                </div>
              </div>
              <div className="text-right">
                <p
                  className={cn(
                    'text-sm font-semibold',
                    e.type === 'income' ? 'text-income' : 'text-expense',
                  )}
                >
                  {e.type === 'income' ? '+' : '-'}
                  {formatCurrency(e.amount, currency)}
                </p>
                <Badge variant="default">{formatShortDate(e.date)}</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
