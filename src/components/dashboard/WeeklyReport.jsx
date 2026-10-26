import { useMemo } from 'react'
import { parseISO, format } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { getWeeklyReport } from '@/utils/weeklyReport'
import {
  filterByMonth,
  filterMainMoneyEntries,
  getMoneyTotals,
} from '@/utils/calculations'
import { formatCurrency } from '@/utils/formatters'
import { cn } from '@/lib/utils'

export function WeeklyReport({ month, variant = 'week' }) {
  const expenses = useExpenseStore((s) => s.expenses)
  const currency = useSettingsStore((s) => s.currency)
  const report = useMemo(() => {
    if (variant === 'month' && month) {
      const monthly = filterMainMoneyEntries(filterByMonth(expenses, month))
      const { income, expense, balance } = getMoneyTotals(monthly)
      return {
        label: format(parseISO(`${month}-01`), 'MMMM yyyy'),
        income,
        expense,
        net: balance,
        count: monthly.length,
        title: 'Month summary',
      }
    }
    const week = getWeeklyReport(expenses, 0)
    return { ...week, title: 'This week' }
  }, [expenses, month, variant])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <CalendarDays className="h-5 w-5 text-accent" />
        <div>
          <CardTitle className="text-base">{report.title}</CardTitle>
          <p className="text-xs text-slate-500 dark:text-slate-400">{report.label}</p>
        </div>
      </CardHeader>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <p className="text-xs text-slate-500 dark:text-slate-400">Income</p>
          <p className="mt-1 text-sm font-bold text-income">
            {formatCurrency(report.income, currency)}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <p className="text-xs text-slate-500 dark:text-slate-400">Spent</p>
          <p className="mt-1 text-sm font-bold text-expense">
            {formatCurrency(report.expense, currency)}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <p className="text-xs text-slate-500 dark:text-slate-400">Net</p>
          <p
            className={cn(
              'mt-1 text-sm font-bold',
              report.net >= 0 ? 'text-income' : 'text-expense',
            )}
          >
            {formatCurrency(report.net, currency)}
          </p>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
        {report.count} transaction{report.count !== 1 ? 's' : ''}{' '}
        {variant === 'month' ? 'this month' : 'this week'}
      </p>
    </Card>
  )
}
