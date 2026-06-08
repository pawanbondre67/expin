import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, List } from 'lucide-react'
import { getMonthSnapshot, getCurrentMonthStr } from '@/utils/monthlyBalance'
import { DashboardHero } from '@/components/dashboard/DashboardHero'
import { YourMoneyCards } from '@/components/dashboard/YourMoneyCards'
import { ToRecoverChip } from '@/components/dashboard/ToRecoverChip'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { FriendBalanceStrip } from '@/components/dashboard/FriendBalanceStrip'
import { BudgetAlert } from '@/components/dashboard/BudgetAlert'
import { SavingsGoalCard } from '@/components/dashboard/SavingsGoalCard'
import { useExpenseStore } from '@/store/expenseStore'

export function Dashboard() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr)
  const expenses = useExpenseStore((s) => s.expenses)
  const snapshot = useMemo(
    () => getMonthSnapshot(expenses, selectedMonth),
    [expenses, selectedMonth],
  )

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="-mx-4 lg:mx-0">
        <DashboardHero
          snapshot={snapshot}
          month={selectedMonth}
          onMonthChange={setSelectedMonth}
        />
      </div>

      <BudgetAlert month={selectedMonth} />
      <YourMoneyCards snapshot={snapshot} />

      {/* <Link
        to={`/expenses?month=${selectedMonth}`}
        className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-accent/30 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200"
      >
        <span className="flex items-center gap-2">
          <List className="h-4 w-4 text-accent" />
          All transactions
        </span>
        <ArrowRight className="h-4 w-4 text-slate-400" />
      </Link> */}

      <ToRecoverChip />
      <SavingsGoalCard snapshot={snapshot} />
      <FriendBalanceStrip />
      <RecentTransactions month={selectedMonth} />
    </div>
  )
}
