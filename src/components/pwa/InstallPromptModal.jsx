import { Download, Smartphone } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AndroidInstallSteps } from '@/components/pwa/AndroidInstallSteps'
import { usePwaInstall } from '@/context/PwaInstallContext'

export function InstallPromptModal() {
  const {
    showPrompt,
    closePrompt,
    install,
    canInstall,
    isAndroid,
    swActive,
    installed,
  } = usePwaInstall()

  if (installed) return null

  const handleInstall = async () => {
    const ok = await install()
    if (ok) return
    // Native prompt unavailable — keep modal open with manual steps
  }

  return (
    <Dialog
      open={showPrompt}
      onClose={() => closePrompt(true)}
      title="Install Expin"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-950/40">
          <img
            src="/pwa-192x192.png"
            alt=""
            className="h-16 w-16 rounded-2xl shadow-md"
          />
          <div>
            <p className="font-display font-semibold text-slate-900 dark:text-white">
              Expin
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Expense tracker with offline support
            </p>
          </div>
        </div>

        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
          <li className="flex items-start gap-2">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            Opens full-screen like a native app
          </li>
          <li className="flex items-start gap-2">
            <Download className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            Works offline — data stays on your phone
          </li>
        </ul>

        {canInstall ? (
          <>
            <Button className="w-full" size="lg" onClick={handleInstall}>
              Install app
            </Button>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Chrome will show the native install dialog
            </p>
          </>
        ) : isAndroid ? (
          <>
            <AndroidInstallSteps swActive={swActive} canInstall={canInstall} />
            <Button
              variant="outline"
              className="w-full"
              onClick={() => closePrompt(true)}
            >
              Got it
            </Button>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Use Chrome menu → <strong>Install app</strong> or{' '}
              <strong>Add to Home screen</strong>.
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => closePrompt(true)}
            >
              Maybe later
            </Button>
          </div>
        )}

        {canInstall && (
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => closePrompt(true)}
          >
            Not now
          </Button>
        )}
      </div>
    </Dialog>
  )
}
