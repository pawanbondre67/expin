import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { CalendarClock, MessageSquareText } from 'lucide-react'
import { BankSms, isBankSmsAvailable } from '@/native/bankSms'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { BANK_SMS_SYNC_EVENT } from '@/hooks/useBankSmsSync'
import { syncBankSmsTransactions } from '@/utils/bankSmsImport'
import { todayISO } from '@/utils/formatters'

export function BankSmsSettingsCard() {
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [syncing, setSyncing] = useState(false)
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

  /** Read today's inbox, then run the AI + import pass over what was queued. */
  const handleSyncToday = async () => {
    setSyncing(true)
    try {
      let current = status
      if (!current?.inboxGranted) {
        current = await BankSms.requestInboxAccess()
        setStatus(current)
      }
      if (!current?.inboxGranted) {
        toast.error('Allow message access to read today’s alerts')
        return
      }

      const scanned = await BankSms.syncToday({ date: todayISO() })
      const result = await syncBankSmsTransactions()
      window.dispatchEvent(new CustomEvent(BANK_SMS_SYNC_EVENT, { detail: result }))

      const added = result.imported + result.autoAdded
      const parts = [`Read ${scanned.scanned} message${scanned.scanned === 1 ? '' : 's'}`]
      if (added > 0) parts.push(`${added} added`)
      if (result.reviewed > 0) parts.push(`${result.reviewed} to review`)
      if (added === 0 && result.reviewed === 0) parts.push('nothing new')
      toast.success(parts.join(' · '), { duration: 4000 })
    } catch (error) {
      toast.error(
        error?.message?.includes('message access')
          ? 'Allow message access to read today’s alerts'
          : 'Could not read today’s messages',
      )
    } finally {
      setSyncing(false)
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
          On this Android device, Expin reads each incoming alert with AI once you
          open the app. With AI off, its built-in parser is used instead. Alerts
          that are clearly not transactions are discarded; anything unclear waits
          for your confirmation. Bank alerts never create People ledger entries.
          Only redacted text leaves the device, and it is deleted after analysis.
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
            <Button
              className="w-full"
              variant="outline"
              disabled={syncing || status === null || !status?.enabled}
              onClick={handleSyncToday}
            >
              <CalendarClock className="h-4 w-4" />
              {syncing ? 'Reading today’s messages…' : 'Sync today’s messages'}
            </Button>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reads messages from today in your SMS inbox. Asks for message access
              the first time; nothing older is imported.
              {!status?.enabled && ' Enable import first.'}
            </p>
          </>
        )}
      </div>
    </Card>
  )
}
