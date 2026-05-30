import { useMemo } from 'react'
import { format } from 'date-fns'
import { getMonthlyTotals } from '@/utils/calculations'
import { SummaryCards } from '@/components/dashboard/SummaryCards'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { FriendBalanceStrip } from '@/components/dashboard/FriendBalanceStrip'
import { BudgetAlert } from '@/components/dashboard/BudgetAlert'
import { WeeklyReport } from '@/components/dashboard/WeeklyReport'
import { SavingsGoalCard } from '@/components/dashboard/SavingsGoalCard'
import { useExpenseStore } from '@/store/expenseStore'

export function Dashboard() {
  const currentMonth = format(new Date(), 'yyyy-MM')
  const expenses = useExpenseStore((s) => s.expenses)
  const monthlyTotals = useMemo(
    () => getMonthlyTotals(expenses, currentMonth),
    [expenses, currentMonth],
  )

  return (
    <div className="space-y-4 lg:space-y-6">
      <BudgetAlert />
      <SummaryCards monthlyTotals={monthlyTotals} />
      <WeeklyReport />
      <SavingsGoalCard />
      <FriendBalanceStrip />
      <RecentTransactions />
    </div>
  )
}
