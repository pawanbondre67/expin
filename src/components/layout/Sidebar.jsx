import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Receipt,
  Users,
  Settings,
  Moon,
  Sun,
} from 'lucide-react'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/utils'

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/expenses', icon: Receipt, label: 'Expenses' },
  { to: '/friends', icon: Users, label: 'People' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

/** Desktop-only sidebar; mobile uses bottom navigation. */
export function Sidebar() {
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)

  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-white lg:flex">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-6">
        <img
          src="/favicon.svg"
          alt=""
          className="h-10 w-10 rounded-xl"
          aria-hidden="true"
        />
        <div>
          <p className="font-display text-lg font-bold">Expin</p>
          <p className="text-xs text-slate-400">Expense Tracker</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-accent text-white shadow-lg shadow-indigo-500/30'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
              )
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <button
        type="button"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="mx-4 mb-2 flex items-center gap-2 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {theme === 'dark' ? 'Light mode' : 'Dark mode'}
      </button>
      <p className="border-t border-white/10 p-4 text-xs text-slate-500">
        Offline · Data saved locally
      </p>
    </aside>
  )
}
