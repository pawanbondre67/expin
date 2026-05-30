import { ResponsiveContainer } from 'recharts'
import { cn } from '@/lib/utils'

/**
 * Recharts defaults can force ~400px min width and blow out mobile layouts.
 * Always wrap charts in this container.
 */
export function ChartContainer({ height = 200, className, children }) {
  return (
    <div
      className={cn(
        'w-full min-w-0 max-w-full overflow-hidden',
        '[&_.recharts-sector]:outline-none [&_.recharts-sector:focus]:outline-none',
        className,
      )}
      style={{ height }}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
        {children}
      </ResponsiveContainer>
    </div>
  )
}
