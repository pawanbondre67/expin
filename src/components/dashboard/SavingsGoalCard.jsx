import { useMemo } from 'react'
import { Target } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { getMonthlyTotals } from '@/utils/calculations'
import { formatCurrency } from '@/utils/formatters'
import { format } from 'date-fns'

export function SavingsGoalCard() {
  const target = useSettingsStore((s) => s.savingsGoalTarget)
  const currency = useSettingsStore((s) => s.currency)
  const expenses = useExpenseStore((s) => s.expenses)
  const month = format(new Date(), 'yyyy-MM')

  const saved = useMemo(() => {
    const { income, expense } = getMonthlyTotals(expenses, month)
    return Math.max(0, income - expense)
  }, [expenses, month])

  if (!target || target <= 0) return null

  const pct = Math.min(100, Math.round((saved / target) * 100))

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <Target className="h-5 w-5 text-accent" />
        <CardTitle className="text-base">Savings goal</CardTitle>
      </CardHeader>
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(saved, currency)}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            of {formatCurrency(target, currency)} this month
          </p>
        </div>
        <span className="text-2xl font-bold text-accent">{pct}%</span>
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-indigo-400 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </Card>
  )
}
