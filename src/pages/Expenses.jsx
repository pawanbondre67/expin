import { useState } from 'react'
import { Plus, Download, Camera } from 'lucide-react'
import { Cell, Pie, PieChart } from 'recharts'
import { ChartContainer } from '@/components/ui/chart-container'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal'
import { ReceiptScannerModal } from '@/components/expenses/ReceiptScannerModal'
import { RecurringSection } from '@/components/expenses/RecurringSection'
import { ExpenseFilters } from '@/components/expenses/ExpenseFilters'
import { ExpenseList } from '@/components/expenses/ExpenseList'
import { AddCustomCategoryModal } from '@/components/categories/AddCustomCategoryModal'
import { useExpenses } from '@/hooks/useExpenses'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { MonthPicker } from '@/components/dashboard/MonthPicker'
import { formatCurrency } from '@/utils/formatters'
import { exportToCSV } from '@/utils/calculations'
import { getCurrentMonthStr } from '@/utils/monthlyBalance'
import { BankSmsReviewQueue } from '@/components/expenses/BankSmsReviewQueue'

const COLORS = ['#6366F1', '#10B981', '#F43F5E', '#F59E0B', '#8B5CF6', '#64748B']

function renderSlicePercent({ cx, cy, midAngle, innerRadius, outerRadius, percent }) {
  if (percent < 0.06) return null
  const radius = innerRadius + (outerRadius - innerRadius) * 0.55
  const x = cx + radius * Math.cos((-midAngle * Math.PI) / 180)
  const y = cy + radius * Math.sin((-midAngle * Math.PI) / 180)
  return (
    <text
      x={x}
      y={y}
      fill="#fff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight={600}
    >
      {`${Math.round(percent * 100)}%`}
    </text>
  )
}

export function Expenses() {
  const [filters, setFilters] = useState({
    search: '',
    type: 'all',
    category: 'all',
    month: getCurrentMonthStr(),
  })
  const [modalOpen, setModalOpen] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [modalType, setModalType] = useState('expense')
  const [prefill, setPrefill] = useState(null)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const currency = useSettingsStore((s) => s.currency)
  const allExpenses = useExpenseStore((s) => s.expenses)
  const { expenses, categoryBreakdown, viewMonth } = useExpenses(filters)

  const openModal = (type, data = null) => {
    setModalType(type)
    setPrefill(data)
    setModalOpen(true)
  }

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
      <BankSmsReviewQueue />
      <MonthPicker
        month={filters.month}
        onMonthChange={(month) => setFilters((f) => ({ ...f, month }))}
        expenses={allExpenses}
        allowFuture
      />
      <ExpenseFilters filters={filters} onChange={setFilters} />

      <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Button
          variant="expense"
          className="shrink-0"
          onClick={() => openModal('expense')}
        >
          <Plus className="h-4 w-4" /> Expense
        </Button>
        <Button
          variant="income"
          className="shrink-0"
          onClick={() => openModal('income')}
        >
          <Plus className="h-4 w-4" /> Income
        </Button>
        
        <Button variant="outline" className="shrink-0" onClick={handleExport}>
          <Download className="h-4 w-4" /> CSV
        </Button>
      </div>

      {/* <RecurringSection /> */}

      <div className="space-y-2">
        {expenses.length > 0 && (
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Transactions
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {expenses.length} {expenses.length === 1 ? 'item' : 'items'}
            </span>
          </div>
        )}
        <div className="max-h-[min(26rem,52vh)] overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] [scrollbar-width:thin]">
          <ExpenseList expenses={expenses} />
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">By category</CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCategoryModalOpen(true)}
          >
            <Plus className="h-4 w-4" /> Add category
          </Button>
        </CardHeader>
        {categoryBreakdown.length > 0 ? (
          <>
            <ChartContainer height={200}>
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={2}
                  stroke="none"
                  activeShape={false}
                  label={renderSlicePercent}
                  labelLine={false}
                >
                  {categoryBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <ul className="mt-3 space-y-2">
              {categoryBreakdown.map((item, i) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="truncate font-medium text-slate-900 dark:text-white">
                      {item.name}
                    </span>
                    <span className="shrink-0 text-slate-400 dark:text-slate-500">
                      {item.count} {item.count === 1 ? 'txn' : 'txns'}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold text-slate-700 dark:text-slate-200">
                    {formatCurrency(item.value, currency)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No category data yet. Add expenses or create a custom category.
          </p>
        )}
      </Card>

      <AddCustomCategoryModal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
      />

      <AddExpenseModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setPrefill(null)
        }}
        defaultType={modalType}
        initialValues={prefill}
      />

      <ReceiptScannerModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onExtracted={(data) => openModal('expense', data)}
      />

      <div className="mobile-fab-bottom fixed right-4 z-30 flex flex-col gap-2 lg:hidden">
        <Button
          size="icon"
          variant="outline"
          className="h-12 w-12 rounded-full border-2 bg-white shadow-lg dark:bg-slate-800"
          onClick={() => setScanOpen(true)}
          aria-label="Scan receipt"
        >
          <Camera className="h-5 w-5" />
        </Button>
        <Button
          size="icon"
          variant="expense"
          className="h-14 w-14 rounded-full shadow-lg"
          onClick={() => openModal('expense')}
          aria-label="Add expense"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </div>
    </div>
  )
}
