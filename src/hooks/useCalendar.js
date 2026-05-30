import { useMemo, useState } from 'react'
import { format, subMonths, addMonths } from 'date-fns'
import { useExpenseStore } from '@/store/expenseStore'
import { getDailyTotals } from '@/utils/calculations'

export function useCalendar(initialMonth) {
  const [viewMonth, setViewMonth] = useState(
    initialMonth || format(new Date(), 'yyyy-MM'),
  )
  const expenses = useExpenseStore((s) => s.expenses)
  const dailyTotals = useMemo(
    () => getDailyTotals(expenses, viewMonth),
    [expenses, viewMonth],
  )

  const monthLabel = useMemo(() => {
    const [y, m] = viewMonth.split('-').map(Number)
    return format(new Date(y, m - 1, 1), 'MMMM yyyy')
  }, [viewMonth])

  const goPrev = () => {
    const d = subMonths(new Date(`${viewMonth}-01`), 1)
    setViewMonth(format(d, 'yyyy-MM'))
  }

  const goNext = () => {
    const d = addMonths(new Date(`${viewMonth}-01`), 1)
    setViewMonth(format(d, 'yyyy-MM'))
  }

  return { viewMonth, monthLabel, dailyTotals, goPrev, goNext, setViewMonth }
}
