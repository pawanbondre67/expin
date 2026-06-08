import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { MonthPicker } from '@/components/dashboard/MonthPicker'
import { ReportTypeToggle } from '@/components/report/ReportTypeToggle'
import { ReportDonutChart } from '@/components/report/ReportDonutChart'
import { CategoryBreakdownList } from '@/components/report/CategoryBreakdownList'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { useExpenses } from '@/hooks/useExpenses'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { getCategoryComparison } from '@/utils/calculations'
import { getCurrentMonthStr } from '@/utils/monthlyBalance'

export function Report() {
  const [searchParams] = useSearchParams()
  const initialType = searchParams.get('type') === 'income' ? 'income' : 'expense'
  const initialMonth = searchParams.get('month') || getCurrentMonthStr()
  const [month, setMonth] = useState(initialMonth)
  const [reportType, setReportType] = useState(initialType)
  const currency = useSettingsStore((s) => s.currency)

  useEffect(() => {
    const type = searchParams.get('type')
    if (type === 'income' || type === 'expense') setReportType(type)
    const monthParam = searchParams.get('month')
    if (monthParam) setMonth(monthParam)
  }, [searchParams])
  const allExpenses = useExpenseStore((s) => s.expenses)

  const { categoryBreakdown, monthlyTotals } = useExpenses({
    month,
    breakdownType: reportType,
    type: 'all',
  })

  const comparison = useMemo(
    () => getCategoryComparison(allExpenses, month, reportType),
    [allExpenses, month, reportType],
  )

  const total =
    reportType === 'income' ? monthlyTotals.income : monthlyTotals.expense

  const chartLabel =
    reportType === 'income' ? 'Total Income' : 'Total Expenses'

  const breakdownItems =
    comparison.length > 0 ? comparison : categoryBreakdown

  return (
    <div className="space-y-4 pb-2">
      <MonthPicker
        month={month}
        onMonthChange={setMonth}
        expenses={allExpenses}
      />

      <ReportTypeToggle value={reportType} onChange={setReportType} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">
            {reportType === 'income' ? 'Income' : 'Expenses'} report
          </CardTitle>
          <Link
            to={`/expenses?month=${month}&type=${reportType}`}
            className="flex items-center gap-1 text-sm font-medium text-accent hover:underline"
          >
            Transactions <ArrowRight className="h-4 w-4" />
          </Link>
        </CardHeader>
        <ReportDonutChart
          data={categoryBreakdown}
          total={total}
          label={chartLabel}
          currency={currency}
        />
      </Card>

      <CategoryBreakdownList
        items={breakdownItems}
        total={total}
        currency={currency}
        reportType={reportType}
        month={month}
        showComparison
      />
    </div>
  )
}
