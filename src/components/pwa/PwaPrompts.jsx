import { useEffect } from 'react'
import toast from 'react-hot-toast'
import PWAPrompt from 'react-ios-pwa-prompt'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { InstallPromptModal } from '@/components/pwa/InstallPromptModal'
import { usePwaInstall } from '@/context/PwaInstallContext'

export function PwaPrompts() {
  const { installed, isIos } = usePwaInstall()

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisterError() {
      toast.error(
        'Offline mode blocked on this device — accept the security certificate, then reload.',
        { duration: 6000 },
      )
    },
  })

  useEffect(() => {
    if (!offlineReady) return
    toast.success('Expin is ready to use offline', { duration: 3500 })
    setOfflineReady(false)
  }, [offlineReady, setOfflineReady])

  useEffect(() => {
    if (!needRefresh) return

    toast(
      (t) => (
        <div className="flex items-center gap-3">
          <span>Update available</span>
          <button
            type="button"
            className="rounded-lg bg-white/20 px-2 py-1 text-sm font-medium"
            onClick={() => {
              updateServiceWorker(true)
              toast.dismiss(t.id)
              setNeedRefresh(false)
            }}
          >
            Reload
          </button>
        </div>
      ),
      { duration: Infinity },
    )
  }, [needRefresh, setNeedRefresh, updateServiceWorker])

  return (
    <>
      {!installed && isIos && (
        <PWAPrompt
          promptOnVisit={1}
          timesToShow={5}
          delay={2000}
          appIconPath="/pwa-192x192.png"
          copyTitle="Install Expin"
          copySubtitle="Personal expense tracker"
          copyDescription="Add Expin to your home screen for full-screen mode and offline access to your expenses."
          copyShareStep="Tap the Share button in Safari's menu bar"
          copyAddToHomescreenStep="Tap Add to Home Screen"
          copyClosePrompt="Not now"
        />
      )}
      {!isIos && <InstallPromptModal />}
    </>
  )
}
