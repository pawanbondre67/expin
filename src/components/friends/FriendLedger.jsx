import { useState } from 'react'
import { Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { EditFriendTransactionModal } from '@/components/friends/EditFriendTransactionModal'
import { useConfirm } from '@/context/ConfirmContext'
import { useFriendStore } from '@/store/friendStore'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/utils'

export function FriendLedger({ transactions, friendName }) {
  const confirm = useConfirm()
  const deleteTransaction = useFriendStore((s) => s.deleteTransaction)
  const currency = useSettingsStore((s) => s.currency)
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
      <p className="py-8 text-center text-sm text-slate-500">
        No ledger entries yet. Record a transaction below.
      </p>
    )
  }

  return (
    <>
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
            <div className="flex shrink-0 items-center gap-1">
              <span
                className={cn(
                  'font-semibold',
                  t.type === 'got' ? 'text-income' : 'text-expense',
                )}
              >
                {t.type === 'got' ? '+' : '-'}
                {formatCurrency(t.amount, currency)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleEdit(t)}
                aria-label="Edit transaction"
              >
                <Pencil className="h-4 w-4 text-slate-400" />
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
        ))}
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
