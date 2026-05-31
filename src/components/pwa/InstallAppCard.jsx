import toast from 'react-hot-toast'
import { Download, Smartphone } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { usePwaInstall } from '@/context/PwaInstallContext'

export function InstallAppCard() {
  const { canInstall, install, installed, isIos, isAndroid, openPrompt } = usePwaInstall()

  const handleInstall = async () => {
    if (canInstall) {
      const ok = await install()
      if (ok) toast.success('Expin installed')
      return
    }
    openPrompt()
  }

  if (installed) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Smartphone className="h-4 w-4" /> Installed app
          </CardTitle>
        </CardHeader>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Expin is installed on this device and works offline.
        </p>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Download className="h-4 w-4" /> Install app
        </CardTitle>
      </CardHeader>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
        Install Expin on your home screen for quick access and full offline support.
      </p>
      {canInstall || isIos || isAndroid ? (
        <Button className="w-full" onClick={handleInstall}>
          Install Expin
        </Button>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Open in Chrome or Edge on your phone, then use the browser menu to install.
        </p>
      )}
    </Card>
  )
}
