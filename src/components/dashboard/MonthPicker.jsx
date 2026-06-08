import { useEffect, useState } from 'react'
import { parseISO, format } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getCurrentMonthStr } from '@/utils/monthlyBalance'

function monthStr(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}

function MonthCalendarDialog({ open, onClose, month, onMonthChange }) {
  const current = getCurrentMonthStr()
  const [viewYear, setViewYear] = useState(() => Number(month.slice(0, 4)))

  useEffect(() => {
    if (open) setViewYear(Number(month.slice(0, 4)))
  }, [open, month])

  const pickMonth = (monthIndex) => {
    onMonthChange(monthStr(viewYear, monthIndex))
    onClose()
  }

  const months = Array.from({ length: 12 }, (_, i) => i)

  return (
    <Dialog open={open} onClose={onClose} title="Choose month" centered>
      <div className="flex items-center justify-between pb-4">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setViewYear((y) => y - 1)}
          aria-label="Previous year"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          {viewYear}
        </p>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setViewYear((y) => y + 1)}
          aria-label="Next year"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {months.map((monthIndex) => {
          const value = monthStr(viewYear, monthIndex)
          const selected = value === month
          const isNow = value === current

          return (
            <button
              key={value}
              type="button"
              onClick={() => pickMonth(monthIndex)}
              className={cn(
                'rounded-xl px-2 py-3 text-sm font-medium transition-colors',
                selected
                  ? 'bg-accent text-white shadow-sm'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
                isNow && !selected && 'ring-1 ring-accent/40',
              )}
            >
              {format(parseISO(`${value}-01`), 'MMM')}
            </button>
          )
        })}
      </div>
    </Dialog>
  )
}

export function MonthPicker({ month, onMonthChange, expenses, variant = 'default' }) {
  const [open, setOpen] = useState(false)
  const isHero = variant === 'hero'
  const current = getCurrentMonthStr()
  const label = format(parseISO(`${month}-01`), 'MMMM yyyy')

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'w-full min-w-0 text-center transition-opacity hover:opacity-90',
          isHero ? 'text-white' : 'text-slate-900 dark:text-white',
        )}
        aria-label={`Selected month ${label}. Tap to change month.`}
      >
        <p
          className={
            isHero
              ? 'truncate font-display text-base font-semibold sm:text-lg'
              : 'font-display text-lg font-semibold'
          }
        >
          {label}
        </p>
        {!isHero && month === current && (
          <p className="text-xs text-slate-500 dark:text-slate-400">This month</p>
        )}
      </button>

      <MonthCalendarDialog
        open={open}
        onClose={() => setOpen(false)}
        month={month}
        onMonthChange={onMonthChange}
      />
    </>
  )
}
