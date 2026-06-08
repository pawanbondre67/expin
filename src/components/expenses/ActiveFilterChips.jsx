import { X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export function ActiveFilterChips({ filters, onChange }) {
  const chips = []

  if (filters.category && filters.category !== 'all') {
    chips.push({ key: 'category', label: filters.category })
  }
  if (filters.type && filters.type !== 'all') {
    const typeLabels = {
      income: 'Income',
      expense: 'Expenses',
      recovery: 'Recovery',
    }
    chips.push({
      key: 'type',
      label: typeLabels[filters.type] ?? filters.type,
    })
  }

  if (chips.length === 0) return null

  const clear = (key) => {
    if (key === 'category') onChange({ ...filters, category: 'all' })
    if (key === 'type') onChange({ ...filters, type: 'all' })
  }

  const clearAll = () => {
    onChange({ ...filters, category: 'all', type: 'all' })
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map(({ key, label }) => (
        <Badge key={key} variant="default" className="gap-1 pr-1">
          {label}
          <button
            type="button"
            onClick={() => clear(key)}
            className="rounded-full p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700"
            aria-label={`Clear ${label} filter`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      {chips.length > 1 && (
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          Clear filters
        </Button>
      )}
    </div>
  )
}
