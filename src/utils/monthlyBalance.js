import { format, parseISO, subMonths } from 'date-fns'
import {
  filterMainMoneyEntries,
  getMonthlyTotals,
} from '@/utils/calculations'

/** Net income − expenses for one month (can be negative). */
export function getMonthNet(expenses, monthStr) {
  return getMonthlyTotals(expenses, monthStr).balance
}

/** Saved amount for a month (non-negative), e.g. savings goal progress. */
export function getPositiveSurplus(monthNet) {
  return Math.max(0, monthNet)
}

/** Previous calendar month's net (income − expenses) carried into `monthStr`. */
export function getCarryForward(expenses, monthStr) {
  const previousMonth = shiftMonth(monthStr, -1)
  return getMonthNet(expenses, previousMonth)
}

export function getMonthSnapshot(expenses, monthStr) {
  const { income, expense, balance: monthNet } = getMonthlyTotals(expenses, monthStr)
  const carryForward = getCarryForward(expenses, monthStr)
  const totalBalance = carryForward + monthNet
  const monthSurplus = getPositiveSurplus(monthNet)

  return {
    monthStr,
    income,
    expense,
    monthNet,
    carryForward,
    totalBalance,
    monthSurplus,
  }
}

/** Unique yyyy-MM from expenses, sorted ascending. */
export function getMonthsWithTransactions(expenses) {
  const set = new Set()
  for (const e of filterMainMoneyEntries(expenses)) {
    if (e.date?.length >= 7) set.add(e.date.slice(0, 7))
  }
  return [...set].sort()
}

/** Months from earliest data (or 12 months back) through `endMonth`, inclusive. */
export function listMonthsUpTo(endMonth, expenses) {
  const fromData = getMonthsWithTransactions(expenses)
  const earliest =
    fromData[0] ??
    format(subMonths(parseISO(`${endMonth}-01`), 11), 'yyyy-MM')
  const months = []
  let cursor = earliest
  while (cursor <= endMonth) {
    months.push(cursor)
    const [y, m] = cursor.split('-').map(Number)
    const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
    cursor = next
  }
  return months
}

export function getCurrentMonthStr() {
  return format(new Date(), 'yyyy-MM')
}

export function clampDashboardMonth(monthStr, expenses, allowFuture = false) {
  const current = getCurrentMonthStr()
  if (!allowFuture && monthStr > current) return current
  const months = listMonthsUpTo(current, expenses)
  if (months.length === 0) return current
  if (monthStr < months[0]) return months[0]
  return monthStr
}

export function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number)
  const date = new Date(y, m - 1 + delta, 1)
  return format(date, 'yyyy-MM')
}
