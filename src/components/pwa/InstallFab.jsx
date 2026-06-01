import { Download } from 'lucide-react'
import { usePwaInstall } from '@/context/PwaInstallContext'

export function InstallFab() {
  const { installed, isIos, isAndroid, canInstall, openPrompt } = usePwaInstall()

  if (installed || isIos) return null
  if (!isAndroid && !canInstall) return null

  return (
    <button
      type="button"
      onClick={openPrompt}
      className="mobile-fab-bottom fixed left-4 z-30 flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 lg:bottom-8"
      aria-label="Install Expin app"
    >
      <Download className="h-4 w-4" />
      Install app
    </button>
  )
}
