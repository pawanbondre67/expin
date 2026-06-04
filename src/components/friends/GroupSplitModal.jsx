import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Users } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { CategorySelect } from '@/components/categories/CategorySelect'
import { useFriendStore } from '@/store/friendStore'
import { todayISO } from '@/utils/formatters'
import { cn } from '@/lib/utils'

function round2(n) {
  return Math.round(Number(n) * 100) / 100
}

function equalShares(total, headCount) {
  const base = round2(total / headCount)
  const amounts = Array(headCount).fill(base)
  const diff = round2(total - amounts.reduce((s, a) => s + a, 0))
  if (diff !== 0) amounts[0] = round2(amounts[0] + diff)
  return amounts
}

export function GroupSplitModal({ open, onClose }) {
  const friends = useFriendStore((s) => s.friends)
  const splitBill = useFriendStore((s) => s.splitBill)
  const [total, setTotal] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
  const [selected, setSelected] = useState([])
  const [category, setCategory] = useState('Food')
  const [myShare, setMyShare] = useState('')
  const [friendAmounts, setFriendAmounts] = useState({})

  const applyEqualSplit = (billTotal, ids) => {
    const t = Number(billTotal)
    if (!t || t <= 0 || ids.length === 0) return
    const shares = equalShares(t, ids.length + 1)
    setMyShare(String(shares[0]))
    const next = {}
    ids.forEach((id, i) => {
      next[id] = String(shares[i + 1])
    })
    setFriendAmounts(next)
  }

  useEffect(() => {
    if (!open) return
    setTotal('')
    setNote('')
    setDate(todayISO())
    setSelected([])
    setCategory('Food')
    setMyShare('')
    setFriendAmounts({})
  }, [open])

  useEffect(() => {
    if (!total || selected.length === 0) {
      setMyShare('')
      setFriendAmounts({})
      return
    }
    applyEqualSplit(total, selected)
  }, [total, selected])

  const toggle = (id) => {
    setSelected((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
      return next
    })
  }

  const totals = useMemo(() => {
    const bill = Number(total) || 0
    const mine = Number(myShare) || 0
    const lent = selected.reduce(
      (sum, id) => sum + (Number(friendAmounts[id]) || 0),
      0,
    )
    return {
      bill,
      mine: round2(mine),
      lent: round2(lent),
      assigned: round2(mine + lent),
      remaining: round2(bill - mine - lent),
    }
  }, [total, myShare, friendAmounts, selected])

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
    if (Math.abs(totals.remaining) > 0.01) {
      toast.error('Shares must add up to the bill total')
      return
    }
    if (totals.mine < 0 || selected.some((id) => Number(friendAmounts[id]) <= 0)) {
      toast.error('Enter a positive amount for each person')
      return
    }

    const splits = selected.map((friendId) => ({
      friendId,
      amount: Number(friendAmounts[friendId]),
    }))

    const result = splitBill({
      totalAmount: Number(total),
      note,
      date,
      category,
      myShare: totals.mine,
      splits,
    })
    if (result) {
      toast.success(`Split recorded (${result.count} people)`)
      onClose()
    } else {
      toast.error('Could not save split — check amounts')
    }
  }

  const selectedFriends = friends.filter((f) => selected.includes(f.id))

  return (
    <Dialog open={open} onClose={onClose} title="Split group bill">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Set each person&apos;s share (equal by default). Money: your share +
          one combined lend. People: one row per friend.
        </p>
        <div>
          <Label>Total you paid</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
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
          <Label>Your share category</Label>
          <CategorySelect
            className="mt-1.5"
            title="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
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
          <>
            <div className="flex items-center justify-between gap-2">
              <Label className="mb-0">Amounts</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyEqualSplit(total, selected)}
              >
                Split equally
              </Button>
            </div>
            <div className="space-y-2 rounded-xl border border-slate-100 p-3 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-sm font-medium text-slate-700 dark:text-slate-200">
                  You
                </span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  className="flex-1"
                  value={myShare}
                  onChange={(e) => setMyShare(e.target.value)}
                  required
                />
              </div>
              {selectedFriends.map((f) => (
                <div key={f.id} className="flex items-center gap-3">
                  <span className="flex w-24 shrink-0 items-center gap-1 truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span>{f.avatar}</span>
                    <span className="truncate">{f.name}</span>
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className="flex-1"
                    value={friendAmounts[f.id] ?? ''}
                    onChange={(e) =>
                      setFriendAmounts((prev) => ({
                        ...prev,
                        [f.id]: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              ))}
            </div>
            <p
              className={cn(
                'rounded-xl p-3 text-sm',
                Math.abs(totals.remaining) <= 0.01
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100',
              )}
            >
              Assigned: <strong>{totals.assigned}</strong> / {totals.bill}
              {Math.abs(totals.remaining) > 0.01 && (
                <>
                  {' '}
                  · Remaining: <strong>{totals.remaining}</strong>
                </>
              )}
              {Math.abs(totals.remaining) <= 0.01 && ' · Ready to save'}
            </p>
          </>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={!friends.length}>
          Split bill
        </Button>
      </form>
    </Dialog>
  )
}
