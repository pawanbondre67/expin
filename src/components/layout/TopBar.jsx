import { CloudUpload, Loader2, Moon, Sun } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useSettingsStore } from '@/store/settingsStore'
import { useGoogleDriveSync } from '@/hooks/useGoogleDriveSync'
import { cn } from '@/lib/utils'

export function TopBar({ title }) {
  const navigate = useNavigate()
  const userName = useSettingsStore((s) => s.userName)
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)
  const { syncToDrive, syncing, configured, online } = useGoogleDriveSync()

  const handleCloudSync = async () => {
    if (!configured) {
      navigate('/settings')
      return
    }
    await syncToDrive()
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg font-bold text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">Hi, {userName}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCloudSync}
            disabled={syncing || (configured && !online)}
            className={cn(
              'touch-target flex items-center justify-center rounded-xl bg-slate-100 text-sky-600 dark:bg-slate-800 dark:text-sky-400',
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
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="touch-target flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5 text-amber-400" />
            ) : (
              <Moon className="h-5 w-5 text-slate-600" />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
