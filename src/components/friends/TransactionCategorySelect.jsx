import { Label } from '@/components/ui/input'
import { CategorySelect } from '@/components/categories/CategorySelect'
import { coerceCategoryName, PEOPLE_CATEGORY } from '@/utils/categories'

export function TransactionCategorySelect({ value, onChange, disabled }) {
  if (disabled) return null

  const categoryValue = coerceCategoryName(value, PEOPLE_CATEGORY)

  return (
    <div>
      <Label>Category</Label>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
        Shown on the Money page when this entry is synced.
      </p>
      <CategorySelect
        className="mt-1.5"
        title="Category"
        value={categoryValue}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export { PEOPLE_CATEGORY as DEFAULT_LEDGER_CATEGORY }
