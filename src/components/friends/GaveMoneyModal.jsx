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
import { todayISO } from '@/utils/formatters'

export function GaveMoneyModal({ open, onClose, friendId, friendName }) {
  const addTransaction = useFriendStore((s) => s.addTransaction)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
  const [moneyType, setMoneyType] = useState('expense')
  const [category, setCategory] = useState(DEFAULT_LEDGER_CATEGORY)

  useEffect(() => {
    if (!open) return
    setAmount('')
    setNote('')
    setDate(todayISO())
    setMoneyType('expense')
    setCategory(DEFAULT_LEDGER_CATEGORY)
  }, [open])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) {
      toast.error('Enter a valid amount')
      return
    }
    addTransaction(friendId, 'gave', amount, note, date, { moneyType, category })
    toast.success(`Recorded payment to ${friendName}`)
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title={`You gave — ${friendName}`}>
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
          <Textarea
            placeholder="Dinner split, loan, etc."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <MoneyTrackToggle flow="gave" value={moneyType} onChange={setMoneyType} />
        <TransactionCategorySelect
          value={category}
          onChange={setCategory}
          disabled={moneyType === 'none'}
        />
        <Button type="submit" variant="expense" className="w-full touch-target" size="lg">
          Save — You Gave
        </Button>
      </form>
    </Dialog>
  )
}
