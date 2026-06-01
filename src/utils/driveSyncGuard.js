import {
  downloadBackup,
  getLatestSyncFile,
} from '@/services/google/driveBackup'
import {
  formatBackupCountsSummary,
  getBackupCounts,
  isBackupPayloadEmpty,
} from '@/utils/backup'
import { parseDriveBackupFile } from '@/utils/backupCrypto'

export async function fetchRemoteBackupPayload(token, googleSub, driveSyncFileId) {
  const file = await getLatestSyncFile(token, driveSyncFileId)
  if (!file?.id) return null

  const text = await downloadBackup(token, file.id)
  return parseDriveBackupFile(text, googleSub)
}

/**
 * Ask before uploading when local data could wipe a non-empty Drive backup.
 * @returns {Promise<boolean>} true if sync should proceed
 */
export async function confirmDriveSyncSafe({
  confirm,
  localPayload,
  token,
  googleSub,
  driveSyncFileId,
}) {
  if (!isBackupPayloadEmpty(localPayload)) {
    return true
  }

  let remotePayload = null
  try {
    remotePayload = await fetchRemoteBackupPayload(token, googleSub, driveSyncFileId)
  } catch {
    return confirm({
      title: 'Could not read Drive backup',
      message:
        'This device is empty and the existing cloud backup could not be checked. Syncing may overwrite your Drive file. Continue only if you are sure.',
      confirmLabel: 'Sync anyway',
      cancelLabel: 'Cancel',
      destructive: true,
    })
  }

  if (remotePayload && !isBackupPayloadEmpty(remotePayload)) {
    const summary = formatBackupCountsSummary(getBackupCounts(remotePayload))
    return confirm({
      title: 'Drive still has your data',
      message: `This device is empty, but Google Drive has ${summary}. Syncing now will replace that backup with empty data. Use Restore from Drive instead, or confirm only if you want to wipe the cloud copy.`,
      confirmLabel: 'Overwrite Drive',
      cancelLabel: 'Cancel',
      destructive: true,
    })
  }

  return confirm({
    title: 'Sync empty backup?',
    message:
      'This device has no expenses or people. Syncing will save an empty backup to Google Drive.',
    confirmLabel: 'Sync anyway',
    cancelLabel: 'Cancel',
  })
}
