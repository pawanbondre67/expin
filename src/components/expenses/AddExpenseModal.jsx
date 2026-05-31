import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, Select, Textarea } from '@/components/ui/input'
import { useExpenseStore } from '@/store/expenseStore'
import { useCategories } from '@/hooks/useCategories'
import { todayISO } from '@/utils/formatters'

export function AddExpenseModal({
  open,
  onClose,
  defaultType = 'expense',
  initialValues = null,
  editId = null,
}) {
  const addExpense = useExpenseStore((s) => s.addExpense)
  const updateExpense = useExpenseStore((s) => s.updateExpense)
  const { categoryNames } = useCategories()
  const [type, setType] = useState(defaultType)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
  const isEdit = Boolean(editId)

  useEffect(() => {
    if (!open) return
    setType(initialValues?.type || defaultType)
    setAmount(initialValues?.amount?.toString() || '')
    setCategory(initialValues?.category || 'Food')
    setNote(initialValues?.note || '')
    setDate(initialValues?.date || todayISO())
  }, [open, initialValues, defaultType])

  const reset = () => {
    setAmount('')
    setNote('')
    setDate(todayISO())
    setCategory('Food')
    setType(defaultType)
  }

  const isRecoveryEdit = isEdit && initialValues?.type === 'recovery'

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) {
      toast.error('Enter a valid amount')
      return
    }
    const payload = {
      type: isRecoveryEdit ? 'recovery' : type,
      amount,
      category,
      note,
      date,
    }
    if (isEdit) {
      updateExpense(editId, payload)
      toast.success('Transaction updated')
    } else {
      addExpense(payload)
      toast.success(type === 'income' ? 'Income added' : 'Expense added')
      reset()
    }
    onClose()
  }

  const title = isEdit
    ? 'Edit transaction'
    : type === 'income'
      ? 'Add Income'
      : 'Add Expense'

  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {isRecoveryEdit ? (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Friend repayment — reduces monthly expenses. Change type from the friend
            ledger.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={type === 'expense' ? 'expense' : 'outline'}
              onClick={() => setType('expense')}
            >
              Expense
            </Button>
            <Button
              type="button"
              variant={type === 'income' ? 'income' : 'outline'}
              onClick={() => setType('income')}
            >
              Income
            </Button>
          </div>
        )}
        <div>
          <Label>Amount</Label>
          <Input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <Label>Category</Label>
          <Select
            title="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categoryNames.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Date</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label>Note</Label>
          <Textarea
            placeholder="What was this for?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full touch-target" size="lg">
          {isEdit ? 'Update' : 'Save'}
        </Button>
      </form>
    </Dialog>
  )
}
