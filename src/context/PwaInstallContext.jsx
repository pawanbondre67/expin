import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import {
  checkServiceWorkerActive,
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  isAndroidDevice,
  isIosDevice,
  isStandaloneDisplayMode,
  subscribeInstallPrompt,
} from '@/pwa/installPrompt'

const DISMISS_KEY = 'expin-install-prompt-dismissed'
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000

function isDismissedRecently() {
  const raw = localStorage.getItem(DISMISS_KEY)
  if (!raw) return false
  return Date.now() - Number(raw) < DISMISS_MS
}

function markDismissed() {
  localStorage.setItem(DISMISS_KEY, String(Date.now()))
}

const PwaInstallContext = createContext(null)

export function PwaInstallProvider({ children }) {
  const [canInstall, setCanInstall] = useState(() => !!getDeferredInstallPrompt())
  const [installed, setInstalled] = useState(isStandaloneDisplayMode)
  const [showPrompt, setShowPrompt] = useState(false)
  const [swActive, setSwActive] = useState(false)
  const ios = isIosDevice()
  const android = isAndroidDevice()

  const openPrompt = useCallback(() => {
    if (installed) return
    setShowPrompt(true)
  }, [installed])

  const closePrompt = useCallback((dismiss = false) => {
    if (dismiss) markDismissed()
    setShowPrompt(false)
  }, [])

  useEffect(() => {
    let cancelled = false

    const refreshSwStatus = async () => {
      const active = await checkServiceWorkerActive()
      if (!cancelled) setSwActive(active)
    }

    refreshSwStatus()
    const interval = window.setInterval(refreshSwStatus, 2500)

    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    if (installed) return undefined

    return subscribeInstallPrompt((update) => {
      if (update.type === 'installed') {
        setInstalled(true)
        setCanInstall(false)
        setShowPrompt(false)
        return
      }

      setCanInstall(true)
      if (!isDismissedRecently()) {
        window.setTimeout(() => setShowPrompt(true), 1200)
      }
    })
  }, [installed])

  // Mobile Chrome often skips beforeinstallprompt (cert / engagement).
  // Still show install help on Android so users get manual steps.
  useEffect(() => {
    if (installed || isDismissedRecently() || !android) return undefined

    const timer = window.setTimeout(() => {
      setShowPrompt(true)
    }, 2800)

    return () => window.clearTimeout(timer)
  }, [installed, android])

  const install = useCallback(async () => {
    const deferred = getDeferredInstallPrompt()
    if (!deferred) {
      setCanInstall(false)
      return false
    }

    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    clearDeferredInstallPrompt()
    setCanInstall(false)

    if (outcome === 'accepted') {
      setInstalled(true)
      setShowPrompt(false)
      return true
    }
    markDismissed()
    return false
  }, [])

  const value = {
    canInstall,
    install,
    installed,
    isIos: ios,
    isAndroid: android,
    swActive,
    showPrompt,
    openPrompt,
    closePrompt,
  }

  return (
    <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>
  )
}

export function usePwaInstall() {
  const ctx = useContext(PwaInstallContext)
  if (!ctx) {
    throw new Error('usePwaInstall must be used within PwaInstallProvider')
  }
  return ctx
}
