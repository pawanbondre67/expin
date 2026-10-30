import { parseISO, format } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  clampDashboardMonth,
  getCurrentMonthStr,
  shiftMonth,
} from '@/utils/monthlyBalance'

export function MonthPicker({
  month,
  onMonthChange,
  expenses,
  allowFuture = false,
}) {
  const current = getCurrentMonthStr()
  const clamped = clampDashboardMonth(month, expenses, allowFuture)
  const label = format(parseISO(`${clamped}-01`), 'MMMM yyyy')
  const atCurrent = !allowFuture && clamped >= current
  const prevMonth = clampDashboardMonth(
    shiftMonth(clamped, -1),
    expenses,
    allowFuture,
  )
  const atEarliest = prevMonth === clamped

  const go = (delta) => {
    const next = clampDashboardMonth(
      shiftMonth(clamped, delta),
      expenses,
      allowFuture,
    )
    onMonthChange(next)
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => go(-1)}
        disabled={atEarliest}
        aria-label="Previous month"
      >
        <ChevronLeft className="h-5 w-5" />
      </Button>
      <div className="min-w-0 flex-1 text-center">
        <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          {label}
        </p>
        {clamped === current && (
          <p className="text-xs text-slate-500 dark:text-slate-400">This month</p>
        )}
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => go(1)}
        disabled={atCurrent}
        aria-label="Next month"
      >
        <ChevronRight className="h-5 w-5" />
      </Button>
    </div>
  )
}
