import { useState } from 'react'
import toast from 'react-hot-toast'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { CategorySelect } from '@/components/categories/CategorySelect'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { useCategories } from '@/hooks/useCategories'
import { defaultCategoryForType, PEOPLE_CATEGORY } from '@/utils/categories'
import { todayISO, yesterdayISO } from '@/utils/formatters'
import { cn } from '@/lib/utils'

const TYPE_OPTIONS = [
  {
    value: 'expense',
    label: 'Expense',
    hint: 'Money you spent',
    icon: ArrowUpRight,
    selected:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200',
  },
  {
    value: 'income',
    label: 'Income',
    hint: 'Money you received',
    icon: ArrowDownLeft,
    selected:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200',
  },
]

function ExpenseForm({
  onClose,
  defaultType,
  initialValues,
  editId,
}) {
  const addExpense = useExpenseStore((s) => s.addExpense)
  const updateExpense = useExpenseStore((s) => s.updateExpense)
  const currency = useSettingsStore((s) => s.currency)
  const { categoryNames, iconFor } = useCategories()
  const usableCategories = categoryNames.filter((name) => name !== PEOPLE_CATEGORY)

  const initialType = initialValues?.type || defaultType
  const [type, setType] = useState(initialType)
  const [amount, setAmount] = useState(initialValues?.amount?.toString() || '')
  const [category, setCategory] = useState(
    initialValues?.category || defaultCategoryForType(initialType, usableCategories),
  )
  const [note, setNote] = useState(initialValues?.note || '')
  const [date, setDate] = useState(initialValues?.date || todayISO())

  const isEdit = Boolean(editId)
  const isRecoveryEdit = isEdit && initialValues?.type === 'recovery'

  const changeType = (nextType) => {
    if (nextType === type) return
    setType(nextType)
    // Keep the chosen category unless it only makes sense for the other type.
    const currentIsDefaultForOldType =
      (type === 'expense' && category === 'Food') ||
      (type === 'income' && category === 'Other')
    if (currentIsDefaultForOldType) {
      setCategory(defaultCategoryForType(nextType, usableCategories))
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) {
      toast.error('Enter an amount greater than zero')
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
    }
    onClose()
  }

  const notePlaceholder =
    type === 'income'
      ? 'e.g. October salary, refund from Amazon'
      : 'e.g. Lunch at Swiggy, cab to office'

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-6">
      {isRecoveryEdit ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Person repayment — reduces monthly expenses. Change type from the people
          ledger.
        </p>
      ) : (
        <div
          role="group"
          aria-label="Transaction type"
          className="grid grid-cols-2 gap-2"
        >
          {TYPE_OPTIONS.map((option) => {
            const Icon = option.icon
            const selected = type === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => changeType(option.value)}
                className={cn(
                  'flex min-h-14 items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-colors',
                  selected
                    ? option.selected
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">
                    {option.label}
                  </span>
                  <span className="block text-xs font-normal opacity-80">
                    {option.hint}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div>
        <Label htmlFor="entry-amount">Amount</Label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base font-medium text-slate-400">
            {currency}
          </span>
          <Input
            id="entry-amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="pl-9 text-lg font-semibold tabular-nums"
            autoFocus
            required
          />
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {type === 'income'
            ? 'The total amount you received.'
            : 'The total amount you paid.'}
        </p>
      </div>

      <div>
        <Label htmlFor="entry-category">Category</Label>
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-lg dark:bg-slate-800"
          >
            {iconFor(category)}
          </span>
          <CategorySelect
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Used for budgets and reports. Choose Other if nothing fits.
        </p>
      </div>

      <div>
        <Label htmlFor="entry-date">Date</Label>
        <div className="flex gap-2">
          <Input
            id="entry-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="flex-1"
          />
          <Button
            type="button"
            variant={date === todayISO() ? 'default' : 'outline'}
            className="shrink-0"
            onClick={() => setDate(todayISO())}
          >
            Today
          </Button>
          <Button
            type="button"
            variant={date === yesterdayISO() ? 'default' : 'outline'}
            className="shrink-0"
            onClick={() => setDate(yesterdayISO())}
          >
            Yesterday
          </Button>
        </div>
      </div>

      <div>
        <Label htmlFor="entry-note">
          Note{' '}
          <span className="font-normal text-slate-400 dark:text-slate-500">
            (optional)
          </span>
        </Label>
        <Textarea
          id="entry-note"
          placeholder={notePlaceholder}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <Button type="submit" className="w-full touch-target" size="lg">
        {isEdit ? 'Save changes' : type === 'income' ? 'Add income' : 'Add expense'}
      </Button>
    </form>
  )
}

export function AddExpenseModal({
  open,
  onClose,
  defaultType = 'expense',
  initialValues = null,
  editId = null,
}) {
  const isEdit = Boolean(editId)
  const formKey = `${editId || 'new'}:${initialValues?.id || ''}:${defaultType}`

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit transaction' : 'Add transaction'}
    >
      <ExpenseForm
        key={formKey}
        onClose={onClose}
        defaultType={defaultType}
        initialValues={initialValues}
        editId={editId}
      />
    </Dialog>
  )
}
