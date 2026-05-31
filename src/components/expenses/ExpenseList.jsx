import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal'
import { useConfirm } from '@/context/ConfirmContext'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { useCategories } from '@/hooks/useCategories'
import { getExpenseAmountStyle } from '@/utils/expenseDisplay'
import { cn } from '@/lib/utils'

export function ExpenseList({ expenses }) {
  const confirm = useConfirm()
  const deleteExpense = useExpenseStore((s) => s.deleteExpense)
  const currency = useSettingsStore((s) => s.currency)
  const { iconFor } = useCategories()
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const handleEdit = (expense) => {
    setEditing(expense)
    setEditOpen(true)
  }

  const handleDelete = async (expense) => {
    const ok = await confirm({
      title: 'Delete transaction?',
      message: `Remove ${expense.category} (${formatCurrency(expense.amount, currency)})? This cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    if (!ok) return
    deleteExpense(expense.id)
    toast.success('Transaction removed')
  }

  if (expenses.length === 0) {
    return (
      <p className="rounded-2xl bg-slate-50 py-12 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
        No transactions match your filters.
      </p>
    )
  }

  return (
    <>
      <ul className="space-y-2">
        {expenses.map((e) => {
          const style = getExpenseAmountStyle(e.type)
          return (
          <li
            key={e.id}
            className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white px-3 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/50"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-lg dark:bg-slate-800">
                {iconFor(e.category)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900 dark:text-white">
                  {e.category}
                  {style.label && (
                    <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                      · {style.label}
                    </span>
                  )}
                </p>
                <p className="truncate text-sm text-slate-500 dark:text-slate-400">{e.note || '—'}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(e.date)}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span
                className={cn(
                  'whitespace-nowrap text-sm font-semibold',
                  style.className,
                )}
              >
                {style.sign}
                {formatCurrency(e.amount, currency)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleEdit(e)}
                aria-label="Edit"
              >
                <Pencil className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDelete(e)}
                aria-label="Delete"
              >
                <Trash2 className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              </Button>
            </div>
          </li>
        )})}
      </ul>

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
