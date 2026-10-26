import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Pencil } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency, formatShortDate } from '@/utils/formatters'
import {
  filterByMonth,
  filterMainMoneyEntries,
  sortExpensesByLatest,
} from '@/utils/calculations'
import { useCategories } from '@/hooks/useCategories'
import { getExpenseAmountStyle } from '@/utils/expenseDisplay'
import { cn } from '@/lib/utils'

export function RecentTransactions({ month, limit = 5 }) {
  const allExpenses = useExpenseStore((s) => s.expenses)
  const expenses = useMemo(
    () =>
      sortExpensesByLatest(
        filterByMonth(filterMainMoneyEntries(allExpenses), month),
      ).slice(0, limit),
    [allExpenses, month, limit],
  )
  const currency = useSettingsStore((s) => s.currency)
  const { iconFor } = useCategories()
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const handleEdit = (expense) => {
    setEditing(expense)
    setEditOpen(true)
  }

  return (
    <>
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
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No transactions this month.
          </p>
        ) : (
          <ul className="space-y-3">
            {expenses.map((e) => {
              const style = getExpenseAmountStyle(e.type)
              return (
              <li
                key={e.id}
                className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">
                    {iconFor(e.category)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {e.category}
                      {style.label && (
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          {' '}
                          · {style.label}
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{e.note || '—'}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <div className="text-right">
                    <p
                      className={cn(
                        'text-sm font-semibold',
                        style.className,
                      )}
                    >
                      {style.sign}
                      {formatCurrency(e.amount, currency)}
                    </p>
                    <Badge variant="default">{formatShortDate(e.date)}</Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(e)}
                    aria-label="Edit"
                  >
                    <Pencil className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </Button>
                </div>
              </li>
            )})}
          </ul>
        )}
      </Card>

      <AddExpenseModal
        open={editOpen}
        onClose={() => {
          setEditOpen(false)
          setEditing(null)
        }}
        editId={editing?.id}
        initialValues={editing}
        defaultType={editing?.type || 'expense'}
      />
    </>
  )
}
