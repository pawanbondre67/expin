import { useCallback, useState } from 'react'
import toast from 'react-hot-toast'
import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'
import { useRecurringStore } from '@/store/recurringStore'
import { useSettingsStore } from '@/store/settingsStore'
import { useConfirm } from '@/context/ConfirmContext'
import { buildBackupPayload } from '@/utils/backup'
import { encryptBackupForDrive } from '@/utils/backupCrypto'
import { confirmDriveSyncSafe } from '@/utils/driveSyncGuard'
import {
  isDriveSignInCancelled,
  runWithGoogleDrive,
} from '@/utils/googleDriveSession'
import { toFriendlyDriveError } from '@/utils/driveErrors'
import { isGoogleDriveConfigured } from '@/services/google/config'
import {
  hasGoogleSession,
  signInGoogle,
} from '@/services/google/driveAuth'
import { syncBackupToDrive } from '@/services/google/driveBackup'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

export function useGoogleDriveSync() {
  const confirm = useConfirm()
  const online = useOnlineStatus()
  const configured = isGoogleDriveConfigured()
  const expenses = useExpenseStore((s) => s.expenses)
  const friends = useFriendStore((s) => s.friends)
  const transactions = useFriendStore((s) => s.transactions)
  const driveSyncFileId = useSettingsStore((s) => s.driveSyncFileId)
  const lastDriveBackupAt = useSettingsStore((s) => s.lastDriveBackupAt)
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

        await runWithGoogleDrive(
          async ({ token, sub }) => {
            const payload = buildBackupPayload({
              expenses,
              friends,
              transactions,
              recurring: useRecurringStore.getState().items,
              settings: useSettingsStore.getState(),
              omitSecrets: true,
            })

            const { allowed, expectedModifiedTime } =
              await confirmDriveSyncSafe({
                confirm,
                localPayload: payload,
                token,
                googleSub: sub,
                driveSyncFileId,
                lastDriveBackupAt,
              })
            if (!allowed) {
              throw new DriveSyncAborted()
            }

            const encryptedJson = await encryptBackupForDrive(
              JSON.stringify(payload),
              sub,
            )
            const file = await syncBackupToDrive(
              token,
              encryptedJson,
              driveSyncFileId,
              { expectedModifiedTime },
            )
            if (file?.id) setDriveSyncFileId(file.id)
            // Use the server timestamp: the next sync compares against it,
            // and the device clock may be off.
            setLastDriveBackup(file?.modifiedTime || new Date().toISOString())
          },
          {
            onSignedIn: (email) => {
              if (email) setGoogleAccountEmail(email)
              if (showToast) {
                toast('Signed in with Google — syncing…', { duration: 2500 })
              }
            },
          },
        )

        if (showToast) toast.success('Synced to Google Drive')
        return true
      } catch (e) {
        if (e instanceof DriveSyncAborted) return false
        if (isDriveSignInCancelled(e)) {
          if (showToast) toast('Sign-in cancelled — sync not completed')
          return false
        }
        if (showToast) {
          toast.error(toFriendlyDriveError(e), { duration: 5000 })
        }
        return false
      } finally {
        setSyncing(false)
      }
    },
    [
      confirm,
      configured,
      online,
      expenses,
      friends,
      transactions,
      driveSyncFileId,
      lastDriveBackupAt,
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

class DriveSyncAborted extends Error {
  constructor() {
    super('Sync cancelled')
    this.name = 'DriveSyncAborted'
  }
}
