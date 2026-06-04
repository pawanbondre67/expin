import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { MoneyTrackToggle } from '@/components/friends/MoneyTrackToggle'
import {
  DEFAULT_LEDGER_CATEGORY,
  TransactionCategorySelect,
} from '@/components/friends/TransactionCategorySelect'
import { useFriendStore } from '@/store/friendStore'
import { useExpenseStore } from '@/store/expenseStore'
import { PEOPLE_CATEGORY, coerceCategoryName } from '@/utils/categories'

function resolveMoneyType(transaction) {
  if (transaction.moneyType) return transaction.moneyType
  if (!transaction.expenseId) return 'none'
  const expense = useExpenseStore
    .getState()
    .expenses.find((e) => e.id === transaction.expenseId)
  if (expense?.type === 'recovery') return 'recovery'
  if (transaction.moneyType === 'gift') return 'gift'
  if (expense?.type === 'expense') return 'expense'
  if (expense?.type === 'income') return 'income'
  return expense?.type || 'none'
}

function resolveCategory(transaction) {
  if (transaction.category) {
    return coerceCategoryName(transaction.category, PEOPLE_CATEGORY)
  }
  if (transaction.expenseId) {
    const expense = useExpenseStore
      .getState()
      .expenses.find((e) => e.id === transaction.expenseId)
    if (expense?.category) {
      return coerceCategoryName(expense.category, PEOPLE_CATEGORY)
    }
  }
  return PEOPLE_CATEGORY
}

export function EditFriendTransactionModal({
  open,
  onClose,
  transaction,
  friendName,
}) {
  const updateTransaction = useFriendStore((s) => s.updateTransaction)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState('')
  const [moneyType, setMoneyType] = useState('none')
  const [category, setCategory] = useState(DEFAULT_LEDGER_CATEGORY)

  useEffect(() => {
    if (!open || !transaction) return
    setAmount(transaction.amount?.toString() || '')
    setNote(transaction.note || '')
    setDate(transaction.date || '')
    setMoneyType(resolveMoneyType(transaction))
    setCategory(resolveCategory(transaction))
  }, [open, transaction])

  if (!transaction) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) {
      toast.error('Enter a valid amount')
      return
    }
    updateTransaction(transaction.id, { amount, note, date, moneyType, category })
    toast.success('Transaction updated')
    onClose()
  }

  const label = transaction.type === 'gave' ? 'You gave' : 'You got'

  return (
    <Dialog open={open} onClose={onClose} title={`Edit — ${label} ${friendName}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Amount</Label>
          <Input
            type="number"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <Label>Date</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label>Note</Label>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <MoneyTrackToggle
          flow={transaction.type === 'got' ? 'got' : 'gave'}
          value={moneyType}
          onChange={setMoneyType}
        />
        <TransactionCategorySelect
          value={category}
          onChange={setCategory}
          disabled={moneyType === 'none'}
        />
        <Button
          type="submit"
          variant={transaction.type === 'got' ? 'income' : 'expense'}
          className="w-full touch-target"
          size="lg"
        >
          Update
        </Button>
      </form>
    </Dialog>
  )
}
