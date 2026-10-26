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

export function isPeopleMoneyEntry(expense) {
  if (expense?.linkedFriendId || expense?.linkedPeople === true) return true
  if (expense?.linkedPeople === false) return false
  return coerceCategoryName(expense?.category, '') === PEOPLE_CATEGORY
}

export function filterMainMoneyEntries(expenses) {
  return expenses.filter((expense) => !isPeopleMoneyEntry(expense))
}

/** Income, gross expenses, recoveries (repayments), and net figures for a list. */
export function getMoneyTotals(expenses) {
  const mainEntries = filterMainMoneyEntries(expenses)
  const income = sumByType(mainEntries, 'income')
  const expenseGross = sumByType(mainEntries, 'expense')
  const recovery = sumByType(mainEntries, 'recovery')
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

export function getCategoryBreakdown(expenses) {
  const map = {}
  filterMainMoneyEntries(expenses)
    .filter((e) => e.type === 'expense')
    .forEach((e) => {
      const key = coerceCategoryName(e.category, PEOPLE_CATEGORY)
      if (!map[key]) map[key] = { value: 0, count: 0 }
      map[key].value += Number(e.amount)
      map[key].count += 1
    })
  return Object.entries(map).map(([name, { value, count }]) => ({
    name,
    value,
    count,
  }))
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
