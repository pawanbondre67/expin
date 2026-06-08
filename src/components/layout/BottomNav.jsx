import { NavLink, useLocation } from 'react-router-dom'
import { BarChart3, LayoutDashboard, Plus, Settings, Users } from 'lucide-react'
import { useAddTransaction } from '@/context/AddTransactionContext'
import { cn } from '@/lib/utils'

const leftLinks = [
  { to: '/', icon: LayoutDashboard, label: 'Home', end: true },
  { to: '/report', icon: BarChart3, label: 'Report', end: false },
]

const rightLinks = [
  { to: '/friends', icon: Users, label: 'People', end: false },
  { to: '/settings', icon: Settings, label: 'Settings', end: false },
]

function FabNotchArc() {
  return (
    <svg
      className="block shrink-0 text-slate-200 dark:text-slate-700"
      style={{
        width: 'var(--fab-notch-width)',
        height: 'var(--fab-notch-radius)',
      }}
      viewBox="0 0 76 38"
      aria-hidden
    >
      <path
        d="M 0 0 A 38 38 0 0 1 76 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function NavItem({ to, icon: Icon, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors',
          isActive ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn('h-6 w-6', isActive && 'fill-current stroke-[2.5]')}
            strokeWidth={isActive ? 2.5 : 1.75}
          />
          {label}
        </>
      )}
    </NavLink>
  )
}

export function BottomNav() {
  const location = useLocation()
  const { openAdd } = useAddTransaction()
  const hideOnFriendDetail = /^\/friends\/[^/]+$/.test(location.pathname)

  if (hideOnFriendDetail) return null

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 lg:hidden"
      aria-label="Main navigation"
    >
      <div className="relative">
        <div
          className="pointer-events-auto absolute left-1/2 z-20"
          style={{
            top: 0,
            transform: 'translateX(-50%) translateY(calc(-50% + var(--fab-offset-y)))',
          }}
        >
          <button
            type="button"
            onClick={() => openAdd({ type: 'expense' })}
            className="flex items-center justify-center rounded-full bg-hero-gradient text-white shadow-[0_6px_20px_rgba(99,102,241,0.4)] transition-transform active:scale-95"
            style={{ width: 'var(--fab-size)', height: 'var(--fab-size)' }}
            aria-label="Add transaction"
          >
            <Plus className="h-7 w-7" strokeWidth={2.5} />
          </button>
        </div>

        {/* White bg only on the bar itself — FAB zone above stays transparent */}
        <div
          className="pointer-events-auto relative bg-white shadow-[0_-8px_30px_rgba(15,23,42,0.08)] dark:bg-slate-900 dark:shadow-[0_-8px_30px_rgba(0,0,0,0.35)]"
          style={{
            paddingTop: 'var(--fab-notch-radius)',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex"
            style={{ height: 'var(--fab-notch-radius)' }}
          >
            <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
            <FabNotchArc />
            <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
          </div>

          <div className="relative flex items-end justify-between px-2 pb-1">
            <div className="flex flex-1 items-stretch justify-around">
              {leftLinks.map((link) => (
                <NavItem key={link.to} {...link} />
              ))}
            </div>

            <div
              className="shrink-0"
              style={{ width: 'var(--fab-notch-width)' }}
              aria-hidden
            />

            <div className="flex flex-1 items-stretch justify-around">
              {rightLinks.map((link) => (
                <NavItem key={link.to} {...link} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
