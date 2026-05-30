import { format } from 'date-fns'
import { AlertTriangle, X } from 'lucide-react'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { getMonthlyTotals } from '@/utils/calculations'
import { formatCurrency } from '@/utils/formatters'

export function BudgetAlert() {
  const month = format(new Date(), 'yyyy-MM')
  const monthlyBudget = useSettingsStore((s) => s.monthlyBudget)
  const dismissed = useSettingsStore((s) => s.budgetAlertDismissedMonth)
  const dismiss = useSettingsStore((s) => s.dismissBudgetAlert)
  const currency = useSettingsStore((s) => s.currency)
  const expenses = useExpenseStore((s) => s.expenses)

  if (!monthlyBudget || monthlyBudget <= 0 || dismissed === month) return null

  const { expense } = getMonthlyTotals(expenses, month)
  if (expense < monthlyBudget) return null

  const over = expense - monthlyBudget

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/40"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
          Over monthly budget
        </p>
        <p className="mt-0.5 text-sm text-amber-800/90 dark:text-amber-200/80">
          Spent {formatCurrency(expense, currency)} of{' '}
          {formatCurrency(monthlyBudget, currency)} (
          {formatCurrency(over, currency)} over)
        </p>
      </div>
      <button
        type="button"
        onClick={() => dismiss(month)}
        className="shrink-0 rounded-lg p-1 text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/50"
        aria-label="Dismiss"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  )
}
