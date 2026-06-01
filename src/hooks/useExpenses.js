import { useMemo } from 'react'
import { format } from 'date-fns'
import { useExpenseStore } from '@/store/expenseStore'
import {
  getCategoryBreakdown,
  getDailyTotals,
  getMonthlyTotals,
  sortExpensesByLatest,
} from '@/utils/calculations'

export function useExpenses(filters = {}) {
  const expenses = useExpenseStore((s) => s.expenses)
  const currentMonth = format(new Date(), 'yyyy-MM')

  const filtered = useMemo(() => {
    let list = [...expenses]
    if (filters.type && filters.type !== 'all') {
      list = list.filter((e) => e.type === filters.type)
    }
    if (filters.category && filters.category !== 'all') {
      list = list.filter((e) => e.category === filters.category)
    }
    if (filters.search) {
      const q = filters.search.toLowerCase()
      list = list.filter(
        (e) =>
          e.note?.toLowerCase().includes(q) ||
          String(e.category ?? '').toLowerCase().includes(q),
      )
    }
    if (filters.dateFrom) {
      list = list.filter((e) => e.date >= filters.dateFrom)
    }
    if (filters.dateTo) {
      list = list.filter((e) => e.date <= filters.dateTo)
    }
    return sortExpensesByLatest(list)
  }, [expenses, filters])

  const monthlyTotals = useMemo(
    () => getMonthlyTotals(expenses, currentMonth),
    [expenses, currentMonth],
  )
  const dailyTotals = useMemo(
    () => getDailyTotals(expenses, currentMonth),
    [expenses, currentMonth],
  )
  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(filtered),
    [filtered],
  )

  return {
    expenses: filtered,
    allExpenses: expenses,
    monthlyTotals,
    dailyTotals,
    categoryBreakdown,
    currentMonth,
  }
}
