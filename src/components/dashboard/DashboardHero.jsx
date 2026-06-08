import { useMemo } from 'react'
import { CloudUpload, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MonthPicker } from '@/components/dashboard/MonthPicker'
import { useSettingsStore } from '@/store/settingsStore'
import { useExpenseStore } from '@/store/expenseStore'
import { useGoogleDriveSync } from '@/hooks/useGoogleDriveSync'
import { formatCurrency, getInitials } from '@/utils/formatters'
import { getWeeklyReport } from '@/utils/weeklyReport'
import { getCurrentMonthStr } from '@/utils/monthlyBalance'
import { cn } from '@/lib/utils'

export function DashboardHero({ snapshot, month, onMonthChange }) {
  const navigate = useNavigate()
  const currency = useSettingsStore((s) => s.currency)
  const userName = useSettingsStore((s) => s.userName)
  const expenses = useExpenseStore((s) => s.expenses)
  const { syncToDrive, syncing, configured, online } = useGoogleDriveSync()
  const { totalBalance } = snapshot
  const isCurrentMonth = month === getCurrentMonthStr()

  const weekHint = useMemo(() => {
    if (!isCurrentMonth) return null
    const current = getWeeklyReport(expenses, 0)
    const previous = getWeeklyReport(expenses, 1)
    const delta = current.net - previous.net
    if (delta === 0) return 'Same as last week'
    const abs = formatCurrency(Math.abs(delta), currency)
    return delta > 0 ? `+${abs} than last week` : `−${abs} than last week`
  }, [expenses, currency, isCurrentMonth])

  const handleSync = async () => {
    if (!configured) {
      navigate('/settings')
      return
    }
    await syncToDrive()
  }

  return (
    <section className="bg-hero-gradient rounded-b-3xl px-4 pb-6 pt-4 text-white lg:rounded-2xl lg:px-6 lg:pt-6">
      <div className="relative flex items-center justify-between gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold ring-2 ring-white/30"
          aria-hidden
        >
          {getInitials(userName || 'You')}
        </div>

        <div className="pointer-events-none absolute inset-x-0 flex justify-center px-14">
          <div className="pointer-events-auto min-w-0 max-w-[11rem]">
            <MonthPicker
              month={month}
              onMonthChange={onMonthChange}
              expenses={expenses}
              variant="hero"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSync}
          disabled={syncing || (configured && !online)}
          className={cn(
            'touch-target flex shrink-0 items-center justify-center rounded-xl bg-white/15 text-white',
            syncing && 'opacity-70',
          )}
          aria-label="Sync to Google Drive"
        >
          {syncing ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <CloudUpload className="h-5 w-5" />
          )}
        </button>
      </div>

      <div className="mt-6 text-center">
        <p className="text-sm font-medium text-white/80">Available balance</p>
        <p className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {formatCurrency(totalBalance, currency)}
        </p>
        {weekHint && (
          <p className="mt-1.5 text-sm text-white/75">{weekHint}</p>
        )}
      </div>
    </section>
  )
}
