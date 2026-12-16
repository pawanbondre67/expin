import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Download, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'

const DISMISS_KEY = 'expin:apk-prompt-dismissed-at'
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

/**
 * The install prompt is a nudge, not a gate. It opens at most once a week and
 * the Settings → Android app card is the permanent download entry.
 */
function shouldPrompt() {
  if (Capacitor.isNativePlatform()) return false
  try {
    const last = Number(localStorage.getItem(DISMISS_KEY) || 0)
    return !last || Date.now() - last > SNOOZE_MS
  } catch {
    return true
  }
}

export function AndroidAppPrompt() {
  const [open, setOpen] = useState(shouldPrompt)
  const apkUrl = `${import.meta.env.BASE_URL}downloads/expin-android.apk`

  if (Capacitor.isNativePlatform()) return null

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {
      // Private mode: the prompt simply reappears next launch.
    }
    setOpen(false)
  }

  return (
    <Dialog open={open} onClose={dismiss} title="Get Expin for Android" className="max-w-md">
      <div className="space-y-4 pb-6">
        <div className="flex items-start gap-3 rounded-xl bg-indigo-50 p-4 dark:bg-indigo-950/30">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300" />
          <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">
            The browser version cannot read bank SMS. Download the Android app to
            automatically track transaction alerts and review uncertain matches.
          </p>
        </div>
        <a
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          href={apkUrl}
          download="expin-android.apk"
          onClick={dismiss}
        >
          <Download className="h-4 w-4" />
          Download Android APK
        </a>
        <Button className="w-full" variant="outline" onClick={dismiss}>
          Continue in browser
        </Button>
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          You can always download it later from Settings → Android app.
        </p>
      </div>
    </Dialog>
  )
}
