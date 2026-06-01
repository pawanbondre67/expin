import { Target } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency } from '@/utils/formatters'
import { parseISO, format } from 'date-fns'

export function SavingsGoalCard({ snapshot }) {
  const target = useSettingsStore((s) => s.savingsGoalTarget)
  const currency = useSettingsStore((s) => s.currency)
  const { monthStr, totalBalance, carryForward } = snapshot
  const monthLabel = format(parseISO(`${monthStr}-01`), 'MMMM')
  const saved = totalBalance

  if (!target || target <= 0) return null

  const pct = Math.min(100, Math.max(0, Math.round((saved / target) * 100)))

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <Target className="h-5 w-5 text-accent" />
        <CardTitle className="text-base">Savings goal</CardTitle>
      </CardHeader>
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(saved, currency)}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            of {formatCurrency(target, currency)} goal · {monthLabel}
          </p>
        </div>
        <span className="text-2xl font-bold text-accent">{pct}%</span>
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-indigo-400 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </Card>
  )
}
