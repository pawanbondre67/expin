import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Download, Smartphone } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { APP_VERSION } from '@/utils/appVersion'

function formatPublished(meta) {
  if (!meta?.builtAt) return ''
  const date = new Date(meta.builtAt)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Permanent download entry for the sideloaded Android build. The APK and its
 * metadata are published by `npm run android:publish`.
 */
export function AndroidAppCard() {
  const [meta, setMeta] = useState(null)
  const [status, setStatus] = useState('loading')
  const apkUrl = `${import.meta.env.BASE_URL}downloads/expin-android.apk`

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return undefined
    let active = true

    fetch(`${import.meta.env.BASE_URL}downloads/apk.json`, {
      cache: 'no-store',
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!active) return
        setMeta(data)
        setStatus(data ? 'ready' : 'missing')
      })
      .catch(() => {
        if (active) setStatus('missing')
      })

    return () => {
      active = false
    }
  }, [])

  if (Capacitor.isNativePlatform()) return null

  const isStale = meta?.version && meta.version !== APP_VERSION
  const builtOn = formatPublished(meta)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Smartphone className="h-4 w-4" /> Android app
        </CardTitle>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Install the app to read bank SMS automatically. The browser version
          cannot access messages.
        </p>
      </CardHeader>

      <div className="space-y-3">
        {status === 'ready' && (
          <dl className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Version
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                v{meta.version}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Size
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                {meta.sizeLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Built
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                {builtOn || '—'}
              </dd>
            </div>
          </dl>
        )}

        {status === 'missing' && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            No APK has been published yet. Build it with{' '}
            <code className="font-mono">npm run android:publish</code>, then
            reload this page.
          </p>
        )}

        {isStale && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            The published APK is v{meta.version}, but this build is v{APP_VERSION}.
            Rebuild it before installing so the app matches these features.
          </p>
        )}

        <a
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          href={apkUrl}
          download="expin-android.apk"
        >
          <Download className="h-4 w-4" />
          Download latest APK
        </a>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Android may ask you to allow installs from your browser the first time.
          Only install builds you produced from this repository.
        </p>
      </div>
    </Card>
  )
}
