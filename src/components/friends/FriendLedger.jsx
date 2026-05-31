import { useState } from 'react'
import { Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { EditFriendTransactionModal } from '@/components/friends/EditFriendTransactionModal'
import { useConfirm } from '@/context/ConfirmContext'
import { useFriendStore } from '@/store/friendStore'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { useSettingsStore } from '@/store/settingsStore'
import { getFriendLedgerEntryStyle } from '@/utils/friendMoney'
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
        {transactions.map((t) => {
          const style = getFriendLedgerEntryStyle(t)
          return (
          <li
            key={t.id}
            className={cn(
              'flex items-center justify-between rounded-xl border px-4 py-3',
              t.moneyType === 'gift'
                ? 'border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30'
                : 'border-slate-100 bg-white',
            )}
          >
            <div>
              <p className="text-sm font-medium text-slate-900">
                {t.type === 'gave' ? 'You gave' : 'You got'}
                {t.moneyType === 'gift' && (
                  <span className="ml-1.5 text-xs font-normal text-amber-700 dark:text-amber-400">
                    (gift)
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500">{t.note || '—'}</p>
              <p className="text-xs text-slate-400">
                {formatDate(t.date)}
                {style.tag && ` · ${style.tag}`}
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
