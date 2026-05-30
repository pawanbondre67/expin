import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { useCalendar } from '@/hooks/useCalendar'
import { useExpenseStore } from '@/store/expenseStore'
import { formatCurrency, formatDate } from '@/utils/formatters'
import { useCategories } from '@/hooks/useCategories'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/utils'

export function CalendarView() {
  const { monthLabel, dailyTotals, goPrev, goNext } = useCalendar()
  const [selectedDate, setSelectedDate] = useState(null)
  const currency = useSettingsStore((s) => s.currency)
  const { iconFor } = useCategories()
  const expenses = useExpenseStore((s) => s.expenses)
  const dayExpenses = useMemo(
    () =>
      selectedDate ? expenses.filter((e) => e.date === selectedDate) : [],
    [expenses, selectedDate],
  )

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Calendar</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={goPrev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium text-slate-600">{monthLabel}</span>
            <Button variant="ghost" size="icon" onClick={goNext}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1 font-medium">
              {d}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {dailyTotals.map((day) => {
            const hasActivity = day.income > 0 || day.expense > 0
            const dotColor =
              day.net > 0
                ? 'bg-income'
                : day.net < 0
                  ? 'bg-expense'
                  : hasActivity
                    ? 'bg-slate-300'
                    : 'bg-transparent'

            return (
              <button
                key={day.date}
                type="button"
                onClick={() => hasActivity && setSelectedDate(day.date)}
                className={cn(
                  'flex flex-col items-center rounded-lg py-2 text-sm transition-colors',
                  hasActivity && 'hover:bg-slate-100',
                  selectedDate === day.date && 'bg-indigo-50 ring-1 ring-accent',
                )}
              >
                <span className="text-slate-700">{day.label}</span>
                <span className={cn('mt-1 h-1.5 w-1.5 rounded-full', dotColor)} />
              </button>
            )
          })}
        </div>
      </Card>

      <Dialog
        open={!!selectedDate}
        onClose={() => setSelectedDate(null)}
        title={selectedDate ? formatDate(selectedDate) : ''}
      >
        {dayExpenses.length === 0 ? (
          <p className="text-sm text-slate-500">No transactions this day.</p>
        ) : (
          <ul className="space-y-3">
            {dayExpenses.map((e) => (
              <li
                key={e.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span>{iconFor(e.category)}</span>
                  <div>
                    <p className="text-sm font-medium">{e.category}</p>
                    <p className="text-xs text-slate-500">{e.note}</p>
                  </div>
                </div>
                <span
                  className={cn(
                    'text-sm font-semibold',
                    e.type === 'income' ? 'text-income' : 'text-expense',
                  )}
                >
                  {e.type === 'income' ? '+' : '-'}
                  {formatCurrency(e.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  )
}
