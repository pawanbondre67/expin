import { Moon, Sun, Menu } from 'lucide-react'
import { useSettingsStore } from '@/store/settingsStore'

export function TopBar({ title, onMenuClick }) {
  const userName = useSettingsStore((s) => s.userName)
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            className="touch-target flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 lg:hidden"
            onClick={onMenuClick}
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold text-slate-900 dark:text-white">
              {title}
            </h1>
            <p className="truncate text-xs text-slate-500">Hi, {userName}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="touch-target flex shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5 text-amber-400" />
          ) : (
            <Moon className="h-5 w-5 text-slate-600" />
          )}
        </button>
      </div>
    </header>
  )
}
