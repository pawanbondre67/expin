import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { listBackups, downloadBackup } from '@/services/google/driveBackup'
import { getGoogleAccessToken, getGoogleUserSub } from '@/services/google/driveAuth'
import { applyBackupPayload } from '@/utils/importBackup'
import { validateBackupPayload } from '@/utils/backup'
import { parseDriveBackupFile } from '@/utils/backupCrypto'
import { useConfirm } from '@/context/ConfirmContext'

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
        const token = await getGoogleAccessToken()
        const list = await listBackups(token)
        if (!cancelled) setFiles(list)
      } catch (e) {
        if (!cancelled) toast.error(e.message || 'Could not load backups')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open])

  const handleRestore = async (file) => {
    const ok = await confirm({
      title: 'Restore from Drive?',
      message: `Replace all data on this device with "${file.name}"? This cannot be undone.`,
      confirmLabel: 'Restore',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    if (!ok) return

    setRestoringId(file.id)
    try {
      const token = await getGoogleAccessToken()
      const sub = await getGoogleUserSub(token)
      const text = await downloadBackup(token, file.id)
      const data = await parseDriveBackupFile(text, sub)
      if (!validateBackupPayload(data)) {
        toast.error('Invalid backup file')
        return
      }
      applyBackupPayload(data)
      toast.success('Restored from Google Drive')
      onRestored?.()
      onClose()
    } catch (e) {
      toast.error(e.message || 'Restore failed')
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
