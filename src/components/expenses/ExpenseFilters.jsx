import { Search } from 'lucide-react'
import { Input, Select } from '@/components/ui/input'
import { useCategories } from '@/hooks/useCategories'

export function ExpenseFilters({ filters, onChange }) {
  const { categoryNames } = useCategories()

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-9"
          placeholder="Search…"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Select
          title="Transaction type"
          value={filters.type}
          onChange={(e) => onChange({ ...filters, type: e.target.value })}
        >
          <option value="all">All types</option>
          <option value="expense">Expenses</option>
          <option value="recovery">Recovery</option>
          <option value="income">Income</option>
        </Select>
        <Select
          title="Category"
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value })}
        >
          <option value="all">All categories</option>
          {categoryNames.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>
    </div>
  )
}
