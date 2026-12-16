import { useEffect } from 'react'
import toast from 'react-hot-toast'
import { Capacitor } from '@capacitor/core'

const TOAST_ID = 'expin-update-available'

/**
 * After a deploy, a browser can keep serving the bundle it already has — the
 * page then looks out of date or "broken" even though the new build is live.
 * `vite.config.js` writes `version.json` with the id of the build it belongs to,
 * so a running bundle can compare and offer a reload.
 *
 * Only the web build needs this: the APK ships its own bundle.
 */
export function useVersionCheck() {
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return undefined

    const buildId = import.meta.env.VITE_BUILD_ID
    if (!buildId) return undefined

    let cancelled = false

    const check = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}version.json`, {
          cache: 'no-store',
        })
        if (!response.ok) return
        const data = await response.json()
        if (cancelled || !data?.buildId || data.buildId === buildId) return

        toast(
          (item) => (
            <span className="flex items-center gap-3 text-sm">
              <span>A newer version is available.</span>
              <button
                type="button"
                className="rounded-lg bg-slate-900/10 px-2 py-1 text-xs font-semibold dark:bg-white/15"
                onClick={() => {
                  toast.dismiss(item.id)
                  window.location.reload()
                }}
              >
                Reload
              </button>
            </span>
          ),
          { id: TOAST_ID, duration: Infinity },
        )
      } catch {
        // Offline or blocked: try again the next time the tab is opened.
      }
    }

    check()

    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
}
