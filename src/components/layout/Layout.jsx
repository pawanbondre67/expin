import { Outlet, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'
import { OfflineBanner } from '@/components/pwa/OfflineBanner'
import { InstallFab } from '@/components/pwa/InstallFab'

const titles = {
  '/': 'Dashboard',
  '/report': 'Report',
  '/expenses': 'Transactions',
  '/friends': 'People',
  '/settings': 'Settings',
}

export function Layout() {
  const location = useLocation()

  const title =
    location.pathname.startsWith('/friends/') && location.pathname !== '/friends'
      ? 'Ledger'
      : titles[location.pathname] || 'Expin'

  const isFriendDetail = /^\/friends\/[^/]+$/.test(location.pathname)
  const isHome = location.pathname === '/'

  const mainPadding = isFriendDetail ? 'pb-36' : 'page-shell-nav-fab lg:page-shell'

  return (
    <div className="flex min-h-[100dvh] w-full max-w-[100vw] overflow-x-hidden bg-surface">
      <Sidebar />
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col overflow-x-hidden">
        <OfflineBanner />
        {!isHome && <TopBar title={title} />}
        <main
          className={cn(
            'min-w-0 flex-1 overflow-x-hidden px-4 lg:px-8 lg:pt-6',
            isHome ? 'pt-0' : 'pt-3',
            mainPadding,
          )}
        >
          <div className="mx-auto w-full min-w-0 max-w-6xl">
            <Outlet />
          </div>
        </main>
        <BottomNav />
        <InstallFab />
      </div>
    </div>
  )
}
