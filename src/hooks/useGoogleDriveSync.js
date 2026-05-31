import { useCallback, useState } from 'react'
import toast from 'react-hot-toast'
import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'
import { useRecurringStore } from '@/store/recurringStore'
import { useSettingsStore } from '@/store/settingsStore'
import { buildBackupPayload } from '@/utils/backup'
import { encryptBackupForDrive } from '@/utils/backupCrypto'
import { isGoogleDriveConfigured } from '@/services/google/config'
import {
  getGoogleAccessToken,
  getGoogleUserSub,
  hasGoogleSession,
  signInGoogle,
} from '@/services/google/driveAuth'
import { syncBackupToDrive } from '@/services/google/driveBackup'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

export function useGoogleDriveSync() {
  const online = useOnlineStatus()
  const configured = isGoogleDriveConfigured()
  const expenses = useExpenseStore((s) => s.expenses)
  const friends = useFriendStore((s) => s.friends)
  const transactions = useFriendStore((s) => s.transactions)
  const driveSyncFileId = useSettingsStore((s) => s.driveSyncFileId)
  const setGoogleAccountEmail = useSettingsStore((s) => s.setGoogleAccountEmail)
  const setLastDriveBackup = useSettingsStore((s) => s.setLastDriveBackup)
  const setDriveSyncFileId = useSettingsStore((s) => s.setDriveSyncFileId)

  const [syncing, setSyncing] = useState(false)

  const syncToDrive = useCallback(
    async ({ promptSignIn = true, showToast = true } = {}) => {
      if (!configured) {
        if (showToast) toast.error('Google Drive is not configured')
        return false
      }
      if (!online) {
        if (showToast) toast.error('You need internet to sync')
        return false
      }

      setSyncing(true)
      try {
        if (!hasGoogleSession() && promptSignIn) {
          const { email } = await signInGoogle()
          if (email) setGoogleAccountEmail(email)
        } else if (!hasGoogleSession()) {
          return false
        }

        const token = await getGoogleAccessToken()
        const sub = await getGoogleUserSub(token)
        if (!sub) throw new Error('Could not verify Google account for encryption')

        const payload = buildBackupPayload({
          expenses,
          friends,
          transactions,
          recurring: useRecurringStore.getState().items,
          settings: useSettingsStore.getState(),
          omitSecrets: true,
        })
        const encryptedJson = await encryptBackupForDrive(JSON.stringify(payload), sub)
        const file = await syncBackupToDrive(token, encryptedJson, driveSyncFileId)
        if (file?.id) setDriveSyncFileId(file.id)
        setLastDriveBackup(new Date().toISOString())
        if (showToast) toast.success('Synced to Google Drive')
        return true
      } catch (e) {
        if (showToast) toast.error(e.message || 'Sync failed')
        return false
      } finally {
        setSyncing(false)
      }
    },
    [
      configured,
      online,
      expenses,
      friends,
      transactions,
      driveSyncFileId,
      setGoogleAccountEmail,
      setLastDriveBackup,
      setDriveSyncFileId,
    ],
  )

  return {
    syncToDrive,
    syncing,
    configured,
    signedIn: hasGoogleSession(),
    online,
  }
}
