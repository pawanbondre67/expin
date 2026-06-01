import { useState } from 'react'
import toast from 'react-hot-toast'
import { Users } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { useFriendStore } from '@/store/friendStore'
import { todayISO } from '@/utils/formatters'
import { cn } from '@/lib/utils'

export function GroupSplitModal({ open, onClose }) {
  const friends = useFriendStore((s) => s.friends)
  const splitBill = useFriendStore((s) => s.splitBill)
  const [total, setTotal] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
  const [selected, setSelected] = useState([])

  const toggle = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!total || Number(total) <= 0) {
      toast.error('Enter bill total')
      return
    }
    if (selected.length === 0) {
      toast.error('Select at least one person')
      return
    }
    const result = splitBill({
      totalAmount: Number(total),
      friendIds: selected,
      note,
      date,
    })
    if (result) {
      toast.success(
        `Split among ${result.count} people (${result.share} each)`,
      )
      setTotal('')
      setNote('')
      setSelected([])
      onClose()
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title="Split group bill">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          You paid the full amount. Each person&apos;s share is recorded as
          money they owe you.
        </p>
        <div>
          <Label>Total you paid</Label>
          <Input
            type="number"
            min="0"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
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
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Dinner, trip…"
          />
        </div>
        <div>
          <Label className="flex items-center gap-2">
            <Users className="h-4 w-4" /> Split with
          </Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {friends.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => toggle(f.id)}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors',
                  selected.includes(f.id)
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200',
                )}
              >
                <span>{f.avatar}</span>
                {f.name}
              </button>
            ))}
          </div>
          {friends.length === 0 && (
            <p className="text-sm text-slate-500 dark:text-slate-400">Add people first</p>
          )}
        </div>
        {total && selected.length > 0 && (
          <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            Each person pays:{' '}
            <strong>
              {(Number(total) / (selected.length + 1)).toFixed(2)}
            </strong>{' '}
            (including you)
          </p>
        )}
        <Button type="submit" className="w-full" size="lg" disabled={!friends.length}>
          Split bill
        </Button>
      </form>
    </Dialog>
  )
}
