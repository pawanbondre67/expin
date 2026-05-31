import { useState } from 'react'
import { Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { EditFriendTransactionModal } from '@/components/friends/EditFriendTransactionModal'
import { useConfirm } from '@/context/ConfirmContext'
import { useFriendStore } from '@/store/friendStore'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { useSettingsStore } from '@/store/settingsStore'
import { useCategories } from '@/hooks/useCategories'
import { useExpenseStore } from '@/store/expenseStore'
import { getFriendLedgerEntryStyle } from '@/utils/friendMoney'
import { coerceCategoryName, PEOPLE_CATEGORY } from '@/utils/categories'
import { cn } from '@/lib/utils'

function ledgerCategoryLabel(transaction) {
  if (transaction.moneyType === 'none' || (!transaction.expenseId && !transaction.category)) {
    return null
  }
  if (transaction.category) {
    return coerceCategoryName(transaction.category, PEOPLE_CATEGORY)
  }
  if (transaction.expenseId) {
    const expense = useExpenseStore
      .getState()
      .expenses.find((e) => e.id === transaction.expenseId)
    return coerceCategoryName(expense?.category, PEOPLE_CATEGORY)
  }
  return PEOPLE_CATEGORY
}

export function FriendLedger({ transactions, friendName }) {
  const confirm = useConfirm()
  const deleteTransaction = useFriendStore((s) => s.deleteTransaction)
  const currency = useSettingsStore((s) => s.currency)
  const { iconFor } = useCategories()
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const handleEdit = (transaction) => {
    setEditing(transaction)
    setEditOpen(true)
  }

  const handleClear = async (transaction) => {
    const ok = await confirm({
      title: 'Clear transaction?',
      message: `Remove this ${transaction.type === 'gave' ? 'you gave' : 'you got'} entry (${formatCurrency(transaction.amount, currency)})? This cannot be undone.`,
      confirmLabel: 'Clear',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    if (!ok) return
    deleteTransaction(transaction.id)
    toast.success('Transaction cleared')
  }

  if (transactions.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
        No ledger entries yet. Record a transaction below.
      </p>
    )
  }

  return (
    <>
      <ul className="space-y-2">
        {transactions.map((t) => {
          const style = getFriendLedgerEntryStyle(t)
          const categoryLabel = ledgerCategoryLabel(t)
          return (
          <li
            key={t.id}
            className={cn(
              'flex items-center justify-between rounded-xl border px-4 py-3',
              t.moneyType === 'gift'
                ? 'border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30'
                : 'border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900/50',
            )}
          >
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {t.type === 'gave' ? 'You gave' : 'You got'}
                {t.moneyType === 'gift' && (
                  <span className="ml-1.5 text-xs font-normal text-amber-700 dark:text-amber-400">
                    (gift)
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.note || '—'}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                {formatDate(t.date)}
                {style.tag && ` · ${style.tag}`}
                {categoryLabel && ` · ${iconFor(categoryLabel)} ${categoryLabel}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span
                className={cn('font-semibold', style.className)}
              >
                {style.sign}
                {formatCurrency(t.amount, currency)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleEdit(t)}
                aria-label="Edit transaction"
              >
                <Pencil className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleClear(t)}
                aria-label="Clear transaction"
              >
                Clear
              </Button>
            </div>
          </li>
        )})}
      </ul>

      <EditFriendTransactionModal
        open={editOpen}
        onClose={() => {
          setEditOpen(false)
          setEditing(null)
        }}
        transaction={editing}
        friendName={friendName}
      />
    </>
  )
}
