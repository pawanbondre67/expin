import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  downloadBackup,
  listBackups,
  uploadBackup,
} from '@/services/google/driveBackup'
import { applyBackupPayload } from '@/utils/importBackup'
import {
  buildBackupPayload,
  formatBackupCountsSummary,
  getBackupCounts,
  isBackupPayloadEmpty,
  validateBackupPayload,
} from '@/utils/backup'
import {
  encryptBackupForDrive,
  parseDriveBackupFile,
} from '@/utils/backupCrypto'
import { useConfirm } from '@/context/ConfirmContext'
import {
  isDriveSignInCancelled,
  runWithGoogleDrive,
} from '@/utils/googleDriveSession'
import { toFriendlyDriveError } from '@/utils/driveErrors'
import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'
import { useRecurringStore } from '@/store/recurringStore'
import { useSettingsStore } from '@/store/settingsStore'

export function RestoreDriveModal({ open, onClose }) {
  const confirm = useConfirm()
  // null means "not loaded yet" so opening the dialog shows the loading state
  // without setting state synchronously inside the effect.
  const [files, setFiles] = useState(null)
  const [restoringId, setRestoringId] = useState(null)
  const loading = files === null

  useEffect(() => {
    if (!open) return
    let cancelled = false
    ;(async () => {
      try {
        const list = await runWithGoogleDrive(({ token }) => listBackups(token))
        if (!cancelled) setFiles(list)
      } catch (e) {
        if (!cancelled) {
          setFiles([])
          if (isDriveSignInCancelled(e)) {
            toast('Sign-in cancelled')
          } else {
            toast.error(toFriendlyDriveError(e), { duration: 5000 })
          }
        }
      }
    })()
    return () => {
      cancelled = true
      setFiles(null)
    }
  }, [open])

  const handleRestore = async (file) => {
    setRestoringId(file.id)
    try {
      const data = await runWithGoogleDrive(async ({ token, sub }) => {
        const text = await downloadBackup(token, file.id)
        const parsed = await parseDriveBackupFile(text, sub)
        if (!validateBackupPayload(parsed)) {
          throw new Error('Invalid backup file')
        }
        return parsed
      })

      const summary = formatBackupCountsSummary(getBackupCounts(data))
      const ok = await confirm({
        title: 'Restore from Drive?',
        message: `Replace this device's expenses, people ledger, and recurring entries with "${file.name}" (${summary})? Your app PIN stays as it is on this device. A safety copy of the current data is saved to Google Drive first unless this device is empty. This cannot be undone from the app.`,
        confirmLabel: 'Restore',
        cancelLabel: 'Cancel',
        destructive: true,
      })
      if (!ok) return

      // Keep an undo point: the single sync file is overwritten by the next
      // upload, and replacing local data has no other recovery path.
      const localPayload = buildBackupPayload({
        expenses: useExpenseStore.getState().expenses,
        friends: useFriendStore.getState().friends,
        transactions: useFriendStore.getState().transactions,
        recurring: useRecurringStore.getState().items,
        settings: useSettingsStore.getState(),
        omitSecrets: true,
      })

      if (!isBackupPayloadEmpty(localPayload)) {
        try {
          await runWithGoogleDrive(async ({ token, sub }) => {
            const snapshotJson = await encryptBackupForDrive(
              JSON.stringify(localPayload),
              sub,
            )
            return uploadBackup(token, snapshotJson)
          })
        } catch (snapshotError) {
          if (isDriveSignInCancelled(snapshotError)) {
            toast('Sign-in cancelled — restore not applied')
            return
          }
          const proceed = await confirm({
            title: 'Safety copy failed',
            message: `Could not save a copy of this device's current data first (${toFriendlyDriveError(
              snapshotError,
            )}). Restoring will replace it with no way back. Continue?`,
            confirmLabel: 'Restore anyway',
            cancelLabel: 'Cancel',
            destructive: true,
          })
          if (!proceed) return
        }
      }

      if (!applyBackupPayload(data)) {
        throw new Error('Invalid backup file')
      }
      // The restore just aligned this device with the cloud file, so the next
      // sync should not warn about overwriting a "newer" backup.
      useSettingsStore
        .getState()
        .setLastDriveBackup(file.modifiedTime || new Date().toISOString())
      toast.success('Restored from Google Drive')
      onClose()
    } catch (e) {
      if (isDriveSignInCancelled(e)) {
        toast('Sign-in cancelled — restore not applied')
        return
      }
      toast.error(toFriendlyDriveError(e), { duration: 6000 })
    } finally {
      setRestoringId(null)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title="Restore from Google Drive">
      <div className="max-h-[60vh] space-y-2 overflow-y-auto">
        {loading && (
          <p className="py-6 text-center text-sm text-slate-500">Loading backups…</p>
        )}
        {!loading && files.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-500">
            No backups found. Sync to Drive first.
          </p>
        )}
        {(files || []).map((file) => (
          <div
            key={file.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/50"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                {file.name}
              </p>
              {file.modifiedTime && (
                <p className="text-xs text-slate-500">
                  {format(new Date(file.modifiedTime), 'd MMM yyyy, h:mm a')}
                </p>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={restoringId !== null}
              onClick={() => handleRestore(file)}
            >
              {restoringId === file.id ? '…' : 'Restore'}
            </Button>
          </div>
        ))}
      </div>
    </Dialog>
  )
}
