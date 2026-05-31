import { MoreVertical } from 'lucide-react'

export function AndroidInstallSteps({ swActive, canInstall }) {
  return (
    <div className="space-y-3">
      {!swActive && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
          <p className="font-medium">Security certificate required</p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">
            On your phone, if you see a certificate warning, tap <strong>Advanced</strong>{' '}
            → <strong>Proceed</strong>, then reload this page. Without that, Chrome
            blocks the full app install on mobile.
          </p>
        </div>
      )}

      <ol className="space-y-2 rounded-xl bg-slate-50 px-3 py-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">
        <li className="flex gap-2">
          <span className="font-semibold text-accent">1.</span>
          <span>
            Tap <MoreVertical className="mx-0.5 inline h-4 w-4" />{' '}
            <strong>Menu</strong> (top-right in Chrome)
          </span>
        </li>
        <li className="flex gap-2">
          <span className="font-semibold text-accent">2.</span>
          <span>
            Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>
          </span>
        </li>
        <li className="flex gap-2">
          <span className="font-semibold text-accent">3.</span>
          <span>Confirm — Expin opens full-screen from your home screen</span>
        </li>
      </ol>

      {!canInstall && swActive && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          If you only see &quot;Add shortcut&quot;, remove any old Expin shortcut,
          reload, and try again after visiting the app twice.
        </p>
      )}
    </div>
  )
}
