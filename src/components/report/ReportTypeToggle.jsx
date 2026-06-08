import { cn } from '@/lib/utils'

export function ReportTypeToggle({ value, onChange }) {
  return (
    <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
      {['expense', 'income'].map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => onChange(type)}
          className={cn(
            'flex-1 rounded-xl py-2.5 text-sm font-semibold capitalize transition-colors',
            value === type
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
              : 'text-slate-500 dark:text-slate-400',
          )}
        >
          {type === 'expense' ? 'Expenses' : 'Income'}
        </button>
      ))}
    </div>
  )
}
