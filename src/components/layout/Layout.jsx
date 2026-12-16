import { Outlet, useLocation } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'
import { OfflineBanner } from '@/components/pwa/OfflineBanner'
import { useAppRefresh } from '@/hooks/useAppRefresh'
import {
  PULL_ACTIVATION_DISTANCE,
  usePullToRefresh,
} from '@/hooks/usePullToRefresh'
import { cn } from '@/lib/utils'

const titles = {
  '/': 'Dashboard',
  '/expenses': 'Expenses',
  '/friends': 'People',
  '/settings': 'Settings',
}

export function Layout() {
  const location = useLocation()
  const refresh = useAppRefresh()
  const { distance, refreshing, ready } = usePullToRefresh(refresh)

  const title =
    location.pathname.startsWith('/friends/') && location.pathname !== '/friends'
      ? 'Ledger'
      : titles[location.pathname] || 'Expin'

  const isFriendDetail = /^\/friends\/[^/]+$/.test(location.pathname)
  const isExpenses = location.pathname === '/expenses'

  const mainPadding = isFriendDetail
    ? 'pb-36'
    : isExpenses
      ? 'page-shell-fab'
      : 'page-shell'

  return (
    <div className="flex min-h-[100dvh] w-full max-w-[100vw] overflow-x-hidden bg-surface">
      {(distance > 0 || refreshing) && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center"
          style={{
            transform: `translateY(${refreshing ? 12 : Math.max(0, distance - 40)}px)`,
            opacity: refreshing ? 1 : Math.min(1, distance / PULL_ACTIVATION_DISTANCE),
          }}
        >
          <div className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-md dark:bg-slate-800 dark:text-slate-200">
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5',
                refreshing && 'animate-spin',
                ready && !refreshing && 'text-accent',
              )}
            />
            {refreshing ? 'Checking bank alerts…' : ready ? 'Release to refresh' : 'Pull to refresh'}
          </div>
        </div>
      )}
      <Sidebar />
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col overflow-x-hidden">
        <OfflineBanner />
        <TopBar title={title} />
        <main
          className={`min-w-0 flex-1 overflow-x-hidden px-4 pt-3 lg:px-8 lg:pt-6 ${mainPadding}`}
        >
          <div className="mx-auto w-full min-w-0 max-w-6xl">
            <Outlet />
          </div>
        </main>
        <BottomNav />
      </div>
    </div>
  )
}
