import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Download, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'

export function AndroidAppPrompt() {
  const [open, setOpen] = useState(!Capacitor.isNativePlatform())
  const apkUrl = `${import.meta.env.BASE_URL}downloads/expin-android.apk`

  if (Capacitor.isNativePlatform()) return null

  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      title="Get Expin for Android"
      className="max-w-md"
    >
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
        >
          <Download className="h-4 w-4" />
          Download Android APK
        </a>
        <Button
          className="w-full"
          variant="outline"
          onClick={() => setOpen(false)}
        >
          Continue in browser
        </Button>
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          APK installation is for Android devices. Only install apps you trust.
        </p>
      </div>
    </Dialog>
  )
}
