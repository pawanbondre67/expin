import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/utils/formatters'
import { getBalanceLabel } from '@/utils/calculations'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/utils'

function balanceAmountClass(balance) {
  return cn(
    'font-display text-base font-bold',
    balance > 0 && 'text-income',
    balance < 0 && 'text-expense',
    balance === 0 && 'text-slate-400 dark:text-slate-500',
  )
}

export function FriendCard({
  friend,
  balance,
  isDragging = false,
  className,
  sortable = false,
  dragHandleRef,
  dragListeners,
  dragAttributes,
  onOpen,
}) {
  const currency = useSettingsStore((s) => s.currency)
  const label = getBalanceLabel(balance)
  const amount =
    balance === 0 ? '—' : formatCurrency(Math.abs(balance), currency)
  const balanceClass = balanceAmountClass(balance)

  const balanceHandle = sortable ? (
    <button
      type="button"
      ref={dragHandleRef}
      className={cn(
        balanceClass,
        'flex shrink-0 touch-none cursor-grab items-center self-stretch',
        'border-l border-slate-100 px-3 py-2.5 active:cursor-grabbing',
        'hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/50',
      )}
      aria-label={`Drag to reorder ${friend.name}`}
      onClick={(e) => e.preventDefault()}
      {...dragAttributes}
      {...dragListeners}
    >
      {amount}
    </button>
  ) : (
    <p className={cn(balanceClass, 'shrink-0 px-3 py-2.5')}>{amount}</p>
  )

  return (
    <Card
      className={cn(
        'flex min-w-0 items-stretch overflow-hidden p-0 transition-shadow',
        !isDragging && 'shadow-sm',
        isDragging && 'shadow-lg ring-2 ring-accent/40',
        className,
      )}
    >
      {onOpen ? (
        <button
          type="button"
          className={cn(
            'flex min-w-0 flex-1 items-center gap-2.5 p-3 text-left',
            'touch-pan-y transition-transform hover:-translate-y-0.5',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
          )}
          onClick={onOpen}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {friend.avatar}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold text-slate-900 dark:text-white">
              {friend.name}
            </p>
            {friend.phone && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {friend.phone}
              </p>
            )}
            <Badge
              className="mt-0.5"
              variant={
                label.color === 'income'
                  ? 'income'
                  : label.color === 'expense'
                    ? 'expense'
                    : 'default'
              }
            >
              {label.text}
            </Badge>
          </div>
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2.5 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {friend.avatar}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold text-slate-900 dark:text-white">
              {friend.name}
            </p>
            {friend.phone && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {friend.phone}
              </p>
            )}
            <Badge className="mt-0.5" variant="default">
              {label.text}
            </Badge>
          </div>
        </div>
      )}
      {balanceHandle}
    </Card>
  )
}
