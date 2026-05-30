import { useState } from 'react'
import { Plus, Download, Camera } from 'lucide-react'
import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import { ChartContainer } from '@/components/ui/chart-container'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal'
import { ReceiptScannerModal } from '@/components/expenses/ReceiptScannerModal'
import { RecurringSection } from '@/components/expenses/RecurringSection'
import { ExpenseFilters } from '@/components/expenses/ExpenseFilters'
import { ExpenseList } from '@/components/expenses/ExpenseList'
import { useExpenses } from '@/hooks/useExpenses'
import { exportToCSV } from '@/utils/calculations'

const COLORS = ['#6366F1', '#10B981', '#F43F5E', '#F59E0B', '#8B5CF6', '#64748B']

export function Expenses() {
  const [filters, setFilters] = useState({
    search: '',
    type: 'all',
    category: 'all',
  })
  const [modalOpen, setModalOpen] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [modalType, setModalType] = useState('expense')
  const [prefill, setPrefill] = useState(null)
  const { expenses, categoryBreakdown } = useExpenses(filters)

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
    a.download = `expin-export-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exported')
  }

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden">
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

      <RecurringSection />
      <ExpenseList expenses={expenses} />

      {categoryBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">By category</CardTitle>
          </CardHeader>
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
              >
                {categoryBreakdown.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ChartContainer>
        </Card>
      )}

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

      <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-30 flex flex-col gap-2 lg:hidden">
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
