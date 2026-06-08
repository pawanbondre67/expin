import { Link } from 'react-router-dom'
import { BarChart3, ChevronRight } from 'lucide-react'
import { formatCurrency } from '@/utils/formatters'

export function ReportPromoCard({ month, income, expense, currency }) {
  return (
    <Link
      to={`/report?month=${month}`}
      className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/80 px-4 py-3 transition-colors hover:border-accent/40 dark:border-indigo-900/50 dark:bg-indigo-950/30"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <BarChart3 className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            View report
          </p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            Income {formatCurrency(income, currency)} · Expenses{' '}
            {formatCurrency(expense, currency)}
          </p>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
    </Link>
  )
}
