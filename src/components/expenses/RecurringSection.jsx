import { useState } from 'react'
import { Repeat, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label, Select } from '@/components/ui/input'
import { useRecurringStore } from '@/store/recurringStore'
import { useCategories } from '@/hooks/useCategories'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency } from '@/utils/formatters'

export function RecurringSection() {
  const items = useRecurringStore((s) => s.items)
  const addRecurring = useRecurringStore((s) => s.addRecurring)
  const removeRecurring = useRecurringStore((s) => s.removeRecurring)
  const toggleRecurring = useRecurringStore((s) => s.toggleRecurring)
  const { categoryNames } = useCategories()
  const currency = useSettingsStore((s) => s.currency)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    category: 'Bills',
    note: '',
    dayOfMonth: '1',
  })

  const handleAdd = (e) => {
    e.preventDefault()
    if (!form.amount) return
    addRecurring(form)
    toast.success('Recurring expense added')
    setOpen(false)
    setForm({ type: 'expense', amount: '', category: 'Bills', note: '', dayOfMonth: '1' })
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Repeat className="h-5 w-5 text-accent" />
            <CardTitle className="text-base">Recurring</CardTitle>
          </div>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            Add
          </Button>
        </CardHeader>
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">Rent, subscriptions, etc.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-3 dark:bg-slate-800/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {item.note || item.category}
                  </p>
                  <p className="text-xs text-slate-500">
                    Day {item.dayOfMonth} ·{' '}
                    {formatCurrency(item.amount, currency)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => toggleRecurring(item.id)}
                    className={`rounded-lg px-2 py-1 text-xs font-medium ${
                      item.active
                        ? 'bg-income/15 text-income'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {item.active ? 'On' : 'Off'}
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeRecurring(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)} title="Add recurring">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Category</Label>
            <Select
              title="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categoryNames.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Runs on day</Label>
            <Input
              type="number"
              min="1"
              max="28"
              value={form.dayOfMonth}
              onChange={(e) => setForm({ ...form, dayOfMonth: e.target.value })}
            />
          </div>
          <div>
            <Label>Note</Label>
            <Input
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Rent, Netflix…"
            />
          </div>
          <Button type="submit" className="w-full touch-target" size="lg">
            Save
          </Button>
        </form>
      </Dialog>
    </>
  )
}
