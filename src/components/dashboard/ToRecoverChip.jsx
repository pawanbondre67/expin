import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Users } from 'lucide-react'
import { getPeopleNetSummary } from '@/utils/calculations'
import { useFriendStore } from '@/store/friendStore'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency } from '@/utils/formatters'

export function ToRecoverChip() {
  const currency = useSettingsStore((s) => s.currency)
  const friends = useFriendStore((s) => s.friends)
  const transactions = useFriendStore((s) => s.transactions)

  const { owedToYou } = useMemo(
    () => getPeopleNetSummary(friends, transactions),
    [friends, transactions],
  )

  if (owedToYou <= 0) return null

  return (
    <Link
      to="/friends"
      className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 transition-colors hover:border-violet-300 dark:border-violet-900/50 dark:bg-violet-950/40"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/50 dark:text-violet-300">
          <Users className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-white">To recover</p>
          <p className="text-lg font-bold text-income">
            {formatCurrency(owedToYou, currency)}
          </p>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
    </Link>
  )
}
