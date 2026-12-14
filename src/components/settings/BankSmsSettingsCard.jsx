import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { MessageSquareText } from 'lucide-react'
import { BankSms, isBankSmsAvailable } from '@/native/bankSms'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'

export function BankSmsSettingsCard() {
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const available = isBankSmsAvailable()

  useEffect(() => {
    if (!available) return undefined
    let active = true
    const refreshStatus = () => {
      BankSms.getStatus()
      .then((result) => {
        if (active) setStatus(result)
      })
      .catch(() => toast.error('Could not read SMS import permissions'))
    }
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshStatus()
    }
    refreshStatus()
    window.addEventListener('focus', refreshStatus)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      active = false
      window.removeEventListener('focus', refreshStatus)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [available])

  const handleToggle = async () => {
    setBusy(true)
    try {
      if (status?.enabled) {
        setStatus(await BankSms.setEnabled({ enabled: false }))
        toast.success('Bank SMS import paused')
        return
      }

      const permissions = await BankSms.requestAccess()
      if (!permissions.smsGranted) {
        setStatus(permissions)
        toast.error('Allow SMS access to enable bank alert import')
        return
      }

      setStatus(await BankSms.setEnabled({ enabled: true }))
      if (!permissions.notificationsGranted) {
        toast.success('SMS import enabled; review notifications are disabled')
      } else {
        toast.success('Bank SMS import enabled')
      }
    } catch {
      toast.error('Could not update bank SMS import settings')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquareText className="h-4 w-4" />
          Bank SMS import
        </CardTitle>
      </CardHeader>
      <div className="space-y-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          On this Android device, Expin checks incoming messages for transaction alerts.
          Clear matches are added to Money when Expin is open. Uncertain matches wait
          for your confirmation. Raw message text is processed on-device and is not
          retained. Parsed transactions follow your existing optional backup settings.
        </p>
        {!available ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            This feature is available only in the Android app, not in the browser.
          </p>
        ) : (
          <>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {status?.enabled
                ? `Import is on${status.notificationsGranted ? '' : '; Android notifications are off'}.`
                : 'Import is off. SMS access is required; notifications are optional.'}
            </p>
            <Button
              className="w-full"
              variant={status?.enabled ? 'outline' : 'default'}
              disabled={busy || status === null}
              onClick={handleToggle}
            >
              {busy ? 'Updating…' : status?.enabled ? 'Pause SMS import' : 'Enable SMS import'}
            </Button>
          </>
        )}
      </div>
    </Card>
  )
}
