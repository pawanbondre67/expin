import {
  endOfWeek,
  format,
  parseISO,
  startOfWeek,
  subWeeks,
} from 'date-fns'
import { filterMainMoneyEntries, getMoneyTotals } from './calculations'

export function getWeeklyReport(expenses, weekOffset = 0) {
  const ref = subWeeks(new Date(), weekOffset)
  const start = startOfWeek(ref, { weekStartsOn: 1 })
  const end = endOfWeek(ref, { weekStartsOn: 1 })
  const startKey = format(start, 'yyyy-MM-dd')
  const endKey = format(end, 'yyyy-MM-dd')

  const weekExpenses = filterMainMoneyEntries(expenses).filter(
    (e) => e.date >= startKey && e.date <= endKey,
  )

  const { income, expense, balance } = getMoneyTotals(weekExpenses)

  return {
    label: `${format(start, 'd MMM')} – ${format(end, 'd MMM')}`,
    income,
    expense,
    net: balance,
    count: weekExpenses.length,
    isCurrentWeek: weekOffset === 0,
  }
}
