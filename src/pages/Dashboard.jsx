import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { getMonthlyTotals } from '@/utils/calculations'
import { SummaryCards } from '@/components/dashboard/SummaryCards'
import { IncomeExpenseChart } from '@/components/dashboard/IncomeExpenseChart'
import { CalendarView } from '@/components/dashboard/CalendarView'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { FriendBalanceStrip } from '@/components/dashboard/FriendBalanceStrip'
import { BudgetAlert } from '@/components/dashboard/BudgetAlert'
import { WeeklyReport } from '@/components/dashboard/WeeklyReport'
import { SavingsGoalCard } from '@/components/dashboard/SavingsGoalCard'
import { Skeleton } from '@/components/ui/skeleton'
import { useExpenseStore } from '@/store/expenseStore'

export function Dashboard() {
  const [loading, setLoading] = useState(true)
  const currentMonth = format(new Date(), 'yyyy-MM')
  const expenses = useExpenseStore((s) => s.expenses)
  const monthlyTotals = useMemo(
    () => getMonthlyTotals(expenses, currentMonth),
    [expenses, currentMonth],
  )

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(t)
  }, [])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-48" />
      </div>
    )
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      <BudgetAlert />
      <SummaryCards monthlyTotals={monthlyTotals} />
      <WeeklyReport />
      <SavingsGoalCard />
      <FriendBalanceStrip />
      <IncomeExpenseChart />
      <CalendarView />
      <RecentTransactions />
    </div>
  )
}
