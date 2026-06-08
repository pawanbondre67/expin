import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Download, Camera } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { useAddTransaction } from '@/context/AddTransactionContext'
import { ExpenseFilters } from '@/components/expenses/ExpenseFilters'
import { ExpenseList } from '@/components/expenses/ExpenseList'
import { ReportPromoCard } from '@/components/expenses/ReportPromoCard'
import { ActiveFilterChips } from '@/components/expenses/ActiveFilterChips'
import { useExpenses } from '@/hooks/useExpenses'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { MonthPicker } from '@/components/dashboard/MonthPicker'
import { exportToCSV } from '@/utils/calculations'
import { getCurrentMonthStr } from '@/utils/monthlyBalance'

function filtersFromSearchParams(searchParams) {
  const type = searchParams.get('type')
  return {
    search: '',
    type: type === 'income' || type === 'expense' || type === 'recovery' ? type : 'all',
    category: searchParams.get('category') || 'all',
    month: searchParams.get('month') || getCurrentMonthStr(),
  }
}

export function Expenses() {
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState(() => filtersFromSearchParams(searchParams))
  const { openAdd, openScan } = useAddTransaction()
  const currency = useSettingsStore((s) => s.currency)
  const allExpenses = useExpenseStore((s) => s.expenses)
  const { expenses, monthlyTotals, viewMonth } = useExpenses(filters)

  useEffect(() => {
    setFilters(filtersFromSearchParams(searchParams))
  }, [searchParams])

  const handleExport = () => {
    const csv = exportToCSV(expenses)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `expin-export-${viewMonth}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exported')
  }

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden">
      <MonthPicker
        month={filters.month}
        onMonthChange={(month) => setFilters((f) => ({ ...f, month }))}
        expenses={allExpenses}
      />

      <ReportPromoCard
        month={filters.month}
        income={monthlyTotals.income}
        expense={monthlyTotals.expense}
        currency={currency}
      />

      <ExpenseFilters filters={filters} onChange={setFilters} />
      <ActiveFilterChips filters={filters} onChange={setFilters} />

      <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Button
          variant="expense"
          className="shrink-0"
          onClick={() => openAdd({ type: 'expense' })}
        >
          <Plus className="h-4 w-4" /> Expense
        </Button>
        <Button
          variant="income"
          className="shrink-0"
          onClick={() => openAdd({ type: 'income' })}
        >
          <Plus className="h-4 w-4" /> Income
        </Button>
        <Button variant="outline" className="shrink-0 lg:hidden" onClick={openScan}>
          <Camera className="h-4 w-4" /> Scan
        </Button>
        <Button variant="outline" className="shrink-0" onClick={handleExport}>
          <Download className="h-4 w-4" /> CSV
        </Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2 px-0.5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Transactions
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {expenses.length} {expenses.length === 1 ? 'item' : 'items'}
          </span>
        </div>
        <ExpenseList expenses={expenses} />
      </div>
    </div>
  )
}
