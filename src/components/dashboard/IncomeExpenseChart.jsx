import { useMemo, useState } from 'react'
import { getDailyTotals, getMonthlyTotals } from '@/utils/calculations'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer } from '@/components/ui/chart-container'
import { Button } from '@/components/ui/button'
import { useExpenseStore } from '@/store/expenseStore'
import { format } from 'date-fns'

export function IncomeExpenseChart() {
  const [mode, setMode] = useState('daily')
  const currentMonth = format(new Date(), 'yyyy-MM')
  const expenses = useExpenseStore((s) => s.expenses)

  const dailyData = useMemo(
    () => getDailyTotals(expenses, currentMonth),
    [expenses, currentMonth],
  )

  const monthlyData = useMemo(() => {
    const months = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = format(d, 'yyyy-MM')
      const totals = getMonthlyTotals(expenses, key)
      months.push({
        month: format(d, 'MMM'),
        income: totals.income,
        expense: totals.expense,
      })
    }
    return months
  }, [expenses])

  const chartData = mode === 'daily' ? dailyData.filter((d) => d.income || d.expense) : monthlyData

  return (
    <Card className="min-w-0 overflow-hidden">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">Income vs Expense</CardTitle>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={mode === 'daily' ? 'default' : 'outline'}
            onClick={() => setMode('daily')}
          >
            Daily
          </Button>
          <Button
            size="sm"
            variant={mode === 'monthly' ? 'default' : 'outline'}
            onClick={() => setMode('monthly')}
          >
            Monthly
          </Button>
        </div>
      </CardHeader>
      <ChartContainer height={240}>
        {mode === 'daily' ? (
          <BarChart data={chartData} margin={{ left: -16, right: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10 }} width={36} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="income" fill="#10B981" name="Income" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" fill="#F43F5E" name="Expense" radius={[4, 4, 0, 0]} />
          </BarChart>
        ) : (
          <LineChart data={chartData} margin={{ left: -16, right: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} width={36} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2} name="Income" />
            <Line type="monotone" dataKey="expense" stroke="#F43F5E" strokeWidth={2} name="Expense" />
          </LineChart>
        )}
      </ChartContainer>
    </Card>
  )
}
