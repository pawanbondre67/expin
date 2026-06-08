import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import { ChartContainer } from '@/components/ui/chart-container'
import { formatCurrency } from '@/utils/formatters'

const COLORS = ['#6366F1', '#10B981', '#F43F5E', '#F59E0B', '#8B5CF6', '#64748B']

export function ReportDonutChart({ data, total, label, currency }) {
  if (!data.length) {
    return (
      <div className="flex h-[220px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No data for this period
      </div>
    )
  }

  return (
    <div className="relative">
      <ChartContainer height={220}>
        <PieChart>
          <Tooltip
            formatter={(value, name) => [
              formatCurrency(Number(value), currency),
              name,
            ]}
          />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={72}
            outerRadius={100}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
          {formatCurrency(total, currency)}
        </p>
      </div>
    </div>
  )
}

export { COLORS as REPORT_CHART_COLORS }
