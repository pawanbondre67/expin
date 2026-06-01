import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { listBackups, downloadBackup } from '@/services/google/driveBackup'
import { applyBackupPayload } from '@/utils/importBackup'
import {
  formatBackupCountsSummary,
  getBackupCounts,
  validateBackupPayload,
} from '@/utils/backup'
import { parseDriveBackupFile } from '@/utils/backupCrypto'
import { useConfirm } from '@/context/ConfirmContext'
import {
  isDriveSignInCancelled,
  runWithGoogleDrive,
} from '@/utils/googleDriveSession'
import { toFriendlyDriveError } from '@/utils/driveErrors'

export function RestoreDriveModal({ open, onClose, onRestored }) {
  const confirm = useConfirm()
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [restoringId, setRestoringId] = useState(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setFiles([])
    ;(async () => {
      try {
        const list = await runWithGoogleDrive(({ token }) => listBackups(token))
        if (!cancelled) setFiles(list)
      } catch (e) {
        if (!cancelled) {
          if (isDriveSignInCancelled(e)) {
            toast('Sign-in cancelled')
          } else {
            toast.error(toFriendlyDriveError(e), { duration: 5000 })
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open])

  const handleRestore = async (file) => {
    setRestoringId(file.id)
    let data
    try {
      data = await runWithGoogleDrive(async ({ token, sub }) => {
        const text = await downloadBackup(token, file.id)
        const parsed = await parseDriveBackupFile(text, sub)
        if (!validateBackupPayload(parsed)) {
          throw new Error('Invalid backup file')
        }
        return parsed
      })
    } catch (e) {
      if (isDriveSignInCancelled(e)) {
        toast('Sign-in cancelled')
      } else {
        toast.error(toFriendlyDriveError(e), { duration: 5000 })
      }
      return
    } finally {
      setRestoringId(null)
    }

    const summary = formatBackupCountsSummary(getBackupCounts(data))
    const ok = await confirm({
      title: 'Restore from Drive?',
      message: `Replace all data on this device with "${file.name}" (${summary})? This cannot be undone.`,
      confirmLabel: 'Restore',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    if (!ok) return

    setRestoringId(file.id)
    try {
      applyBackupPayload(data)
      toast.success('Restored from Google Drive')
      onRestored?.()
      onClose()
    } catch (e) {
      toast.error(toFriendlyDriveError(e), { duration: 5000 })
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
        {files.map((file) => (
          <div
            key={file.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/50"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                {file.name}
                {file.name?.includes('sync') && (
                  <span className="ml-1 text-xs font-normal text-slate-500">· encrypted</span>
                )}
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
              disabled={restoringId === file.id}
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
