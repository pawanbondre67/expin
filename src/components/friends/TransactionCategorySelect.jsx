import { Label } from '@/components/ui/input'
import { PEOPLE_CATEGORY } from '@/utils/categories'

export function TransactionCategorySelect({ disabled }) {
  if (disabled) return null

  return (
    <div>
      <Label>Category</Label>
      <div className="mt-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
        🤝 {PEOPLE_CATEGORY}
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        People transactions stay separate from your regular Money income and expenses.
      </p>
    </div>
  )
}

export { PEOPLE_CATEGORY as DEFAULT_LEDGER_CATEGORY }
