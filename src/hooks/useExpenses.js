import { useMemo } from 'react'
import { useExpenseStore } from '@/store/expenseStore'
import {
  filterByMonth,
  getCategoryBreakdown,
  getDailyTotals,
  getMonthlyTotals,
  sortExpensesByLatest,
} from '@/utils/calculations'
import { getCurrentMonthStr } from '@/utils/monthlyBalance'

export function useExpenses(filters = {}) {
  const expenses = useExpenseStore((s) => s.expenses)
  const currentMonth = getCurrentMonthStr()
  const viewMonth = filters.month || currentMonth

  const filtered = useMemo(() => {
    let list = filterByMonth(expenses, viewMonth)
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
  }, [expenses, filters, viewMonth])

  const monthlyTotals = useMemo(
    () => getMonthlyTotals(expenses, viewMonth),
    [expenses, viewMonth],
  )
  const dailyTotals = useMemo(
    () => getDailyTotals(expenses, viewMonth),
    [expenses, viewMonth],
  )
  const breakdownType =
    filters.breakdownType ??
    (filters.type === 'income' ? 'income' : 'expense')

  const monthlyForBreakdown = useMemo(
    () => filterByMonth(expenses, viewMonth),
    [expenses, viewMonth],
  )

  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(monthlyForBreakdown, breakdownType),
    [monthlyForBreakdown, breakdownType],
  )

  return {
    expenses: filtered,
    allExpenses: expenses,
    monthlyTotals,
    dailyTotals,
    categoryBreakdown,
    breakdownType,
    currentMonth,
    viewMonth,
  }
}
