import {
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
} from 'date-fns'
import { coerceCategoryName, PEOPLE_CATEGORY } from '@/utils/categories'

export function sumByType(expenses, type) {
  return expenses
    .filter((e) => e.type === type)
    .reduce((sum, e) => sum + Number(e.amount), 0)
}

/** Income, gross expenses, recoveries (repayments), and net figures for a list. */
export function getMoneyTotals(expenses) {
  const income = sumByType(expenses, 'income')
  const expenseGross = sumByType(expenses, 'expense')
  const recovery = sumByType(expenses, 'recovery')
  const expense = expenseGross - recovery
  return {
    income,
    expenseGross,
    recovery,
    expense,
    balance: income - expense,
  }
}

export function getNetBalance(transactions, friendId) {
  const friendTx = transactions.filter(
    (t) => t.friendId === friendId && t.moneyType !== 'gift',
  )
  const gave = friendTx
    .filter((t) => t.type === 'gave')
    .reduce((s, t) => s + Number(t.amount), 0)
  const got = friendTx
    .filter((t) => t.type === 'got')
    .reduce((s, t) => s + Number(t.amount), 0)
  // Positive = you gave more than you got back → friend owes you
  return gave - got
}

export function getBalanceLabel(netBalance) {
  if (netBalance > 0) return { text: 'Owes you', color: 'income' }
  if (netBalance < 0) return { text: 'You owe', color: 'expense' }
  return { text: 'Settled up', color: 'muted' }
}

/** Sum owed to you vs you owe across all people (gifts excluded from balances). */
export function getPeopleNetSummary(friends, transactions) {
  let owedToYou = 0
  let youOwe = 0
  let owingCount = 0
  let owedCount = 0

  for (const friend of friends) {
    const balance = getNetBalance(transactions, friend.id)
    if (balance > 0) {
      owedToYou += balance
      owingCount += 1
    } else if (balance < 0) {
      youOwe += Math.abs(balance)
      owedCount += 1
    }
  }

  return {
    owedToYou,
    youOwe,
    net: owedToYou - youOwe,
    owingCount,
    owedCount,
  }
}

export function filterByMonth(expenses, monthStr) {
  return expenses.filter((e) => e.date?.startsWith(monthStr))
}

export function sortExpensesByLatest(expenses) {
  return [...expenses].sort((a, b) => {
    const dateCompare = (b.date || '').localeCompare(a.date || '')
    if (dateCompare !== 0) return dateCompare
    return (b.createdAt || 0) - (a.createdAt || 0)
  })
}

export function getMonthlyTotals(expenses, monthStr) {
  const monthly = filterByMonth(expenses, monthStr)
  return getMoneyTotals(monthly)
}

export function getDailyTotals(expenses, monthStr) {
  const monthly = filterByMonth(expenses, monthStr)
  const days = eachDayOfInterval({
    start: startOfMonth(parseISO(`${monthStr}-01`)),
    end: endOfMonth(parseISO(`${monthStr}-01`)),
  })

  return days.map((day) => {
    const dateKey = format(day, 'yyyy-MM-dd')
    const dayExpenses = monthly.filter((e) => e.date === dateKey)
    const { income, expense, balance } = getMoneyTotals(dayExpenses)
    return {
      date: dateKey,
      label: format(day, 'd'),
      income,
      expense,
      net: balance,
    }
  })
}

/** @param {'expense' | 'income' | 'recovery'} type */
export function getCategoryBreakdown(expenses, type = 'expense') {
  const map = {}
  expenses
    .filter((e) => e.type === type)
    .forEach((e) => {
      const key = coerceCategoryName(e.category, PEOPLE_CATEGORY)
      if (!map[key]) map[key] = { value: 0, count: 0 }
      map[key].value += Number(e.amount)
      map[key].count += 1
    })
  const items = Object.entries(map).map(([name, { value, count }]) => ({
    name,
    value,
    count,
  }))
  return enrichCategoryPercents(items)
}

function enrichCategoryPercents(items) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  return items
    .map((item) => ({
      ...item,
      percent: total > 0 ? (item.value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value)
}

function previousMonthStr(monthStr) {
  const [y, m] = monthStr.split('-').map(Number)
  const date = new Date(y, m - 2, 1)
  return format(date, 'yyyy-MM')
}

/**
 * Category totals for `monthStr` with month-over-month change.
 * @param {'expense' | 'income'} type
 */
export function getCategoryComparison(expenses, monthStr, type = 'expense') {
  const current = getCategoryBreakdown(filterByMonth(expenses, monthStr), type)
  const previous = getCategoryBreakdown(
    filterByMonth(expenses, previousMonthStr(monthStr)),
    type,
  )
  const prevByName = Object.fromEntries(previous.map((p) => [p.name, p.value]))

  return current.map((item) => {
    const previousValue = prevByName[item.name] ?? 0
    let deltaPercent = 0
    if (previousValue > 0) {
      deltaPercent = Math.round(((item.value - previousValue) / previousValue) * 100)
    } else if (item.value > 0) {
      deltaPercent = 100
    }
    return { ...item, previousValue, deltaPercent }
  })
}

export function getSavingsPercent(income, expense) {
  if (income <= 0) return 0
  return Math.max(0, Math.round(((income - expense) / income) * 100))
}

export function exportToCSV(expenses, currency = '₹') {
  const headers = ['Date', 'Type', 'Category', 'Amount', 'Note']
  const rows = expenses.map((e) => [
    e.date,
    e.type,
    e.category,
    e.amount,
    `"${(e.note || '').replace(/"/g, '""')}"`,
  ])
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
}
