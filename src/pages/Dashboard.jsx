import { useMemo, useState } from 'react'
import { getMonthSnapshot, getCurrentMonthStr } from '@/utils/monthlyBalance'
import { MonthPicker } from '@/components/dashboard/MonthPicker'
import { SummaryCards } from '@/components/dashboard/SummaryCards'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { FriendBalanceStrip } from '@/components/dashboard/FriendBalanceStrip'
import { BudgetAlert } from '@/components/dashboard/BudgetAlert'
import { WeeklyReport } from '@/components/dashboard/WeeklyReport'
import { SavingsGoalCard } from '@/components/dashboard/SavingsGoalCard'
import { useExpenseStore } from '@/store/expenseStore'

export function Dashboard() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr)
  const expenses = useExpenseStore((s) => s.expenses)
  const snapshot = useMemo(
    () => getMonthSnapshot(expenses, selectedMonth),
    [expenses, selectedMonth],
  )
  const isCurrentMonth = selectedMonth === getCurrentMonthStr()

  return (
    <div className="space-y-4 lg:space-y-6">
      <MonthPicker
        month={selectedMonth}
        onMonthChange={setSelectedMonth}
        expenses={expenses}
      />
      <BudgetAlert month={selectedMonth} />
      <SummaryCards snapshot={snapshot} />
      {isCurrentMonth ? (
        <WeeklyReport />
      ) : (
        <WeeklyReport month={selectedMonth} variant="month" />
      )}
      <SavingsGoalCard snapshot={snapshot} />
      <FriendBalanceStrip />
      <RecentTransactions month={selectedMonth} />
    </div>
  )
}
