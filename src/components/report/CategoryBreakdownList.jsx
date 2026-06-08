import { Link } from 'react-router-dom'
import { formatCurrency } from '@/utils/formatters'
import { useCategories } from '@/hooks/useCategories'
import { REPORT_CHART_COLORS } from '@/components/report/ReportDonutChart'
import { cn } from '@/lib/utils'

export function CategoryBreakdownList({
  items,
  total,
  currency,
  reportType,
  month,
  showComparison = false,
}) {
  const { iconFor } = useCategories()
  const title = reportType === 'income' ? 'All Income' : 'All Expenses'

  if (!items.length) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        No {reportType === 'income' ? 'income' : 'expense'} data this month.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        <span className="text-sm font-bold text-slate-900 dark:text-white">
          {formatCurrency(total, currency)}
        </span>
      </div>
      <ul className="space-y-3">
        {items.map((item, i) => {
          const color = REPORT_CHART_COLORS[i % REPORT_CHART_COLORS.length]
          const pctLabel =
            item.percent >= 10
              ? `${Math.round(item.percent)}%`
              : `${item.percent.toFixed(1)}%`

          return (
            <li key={item.name}>
              <Link
                to={`/expenses?category=${encodeURIComponent(item.name)}&month=${month}&type=${reportType}`}
                className="block rounded-2xl border border-slate-100 bg-white p-3 transition-colors hover:border-accent/30 dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                      style={{ backgroundColor: `${color}22` }}
                    >
                      {iconFor(item.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {pctLabel} of total
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(item.value, currency)}
                    </p>
                    {showComparison && item.deltaPercent != null && (
                      <p
                        className={cn(
                          'text-xs font-medium',
                          item.deltaPercent > 0
                            ? 'text-expense'
                            : item.deltaPercent < 0
                              ? 'text-income'
                              : 'text-slate-400',
                        )}
                      >
                        {item.deltaPercent > 0 ? '+' : ''}
                        {item.deltaPercent}% vs last month
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, item.percent)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
