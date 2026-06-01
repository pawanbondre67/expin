import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Cloud, LogOut, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useSettingsStore } from '@/store/settingsStore'
import {
  getGoogleAccountEmail,
  hasGoogleSession,
  signOutGoogle,
} from '@/services/google/driveAuth'
import { useGoogleDriveSync } from '@/hooks/useGoogleDriveSync'
import { RestoreDriveModal } from '@/components/settings/RestoreDriveModal'

export function GoogleDriveBackupCard() {
  const googleAccountEmail = useSettingsStore((s) => s.googleAccountEmail)
  const lastDriveBackupAt = useSettingsStore((s) => s.lastDriveBackupAt)
  const setGoogleAccountEmail = useSettingsStore((s) => s.setGoogleAccountEmail)
  const clearGoogleDriveMeta = useSettingsStore((s) => s.clearGoogleDriveMeta)

  const { syncToDrive, syncing, configured, online } = useGoogleDriveSync()
  const [signedIn, setSignedIn] = useState(hasGoogleSession())
  const [restoreOpen, setRestoreOpen] = useState(false)

  useEffect(() => {
    if (hasGoogleSession()) {
      const email = getGoogleAccountEmail()
      if (email && !googleAccountEmail) setGoogleAccountEmail(email)
      setSignedIn(true)
    }
  }, [googleAccountEmail, setGoogleAccountEmail])

  const handleSignOut = () => {
    signOutGoogle()
    setSignedIn(false)
    clearGoogleDriveMeta()
    toast.success('Signed out of Google')
  }

  if (!configured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cloud className="h-4 w-4" /> Google Drive sync
          </CardTitle>
        </CardHeader>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Add <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">VITE_GOOGLE_CLIENT_ID</code>{' '}
          to <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">.env.local</code>. See README.
        </p>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cloud className="h-4 w-4" /> Google Drive sync
          </CardTitle>
        </CardHeader>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          One tap syncs an <span className="font-medium">encrypted</span> file to Drive. Data is
          not readable in Google Drive — only this app with your Google account can decrypt it. No
          extra password.
        </p>

        {signedIn && (
          <p className="mb-3 text-sm text-slate-700 dark:text-slate-300">
            {googleAccountEmail || 'Google account'}
          </p>
        )}

        {lastDriveBackupAt && (
          <p className="mb-3 text-xs text-slate-500">
            Last synced: {format(new Date(lastDriveBackupAt), 'd MMM yyyy, h:mm a')}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button
            className="col-span-2"
            onClick={() => syncToDrive()}
            disabled={syncing || !online}
          >
            {syncing ? 'Syncing…' : 'Sync to Drive'}
          </Button>
          {signedIn && (
            <>
              <Button
                variant="outline"
                onClick={() => setRestoreOpen(true)}
                disabled={syncing || !online}
              >
                <RotateCcw className="h-4 w-4" /> Restore
              </Button>
              <Button variant="ghost" onClick={handleSignOut} disabled={syncing}>
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </>
          )}
        </div>
      </Card>

      <RestoreDriveModal
        open={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        onRestored={() => setSignedIn(hasGoogleSession())}
      />
    </>
  )
}
