import { format } from 'date-fns'
import {
  downloadBackup,
  getLatestSyncFile,
} from '@/services/google/driveBackup'
import {
  formatBackupCountsSummary,
  getBackupCounts,
} from '@/utils/backup'
import { parseDriveBackupFile } from '@/utils/backupCrypto'
import {
  decideDriveSyncAction,
  DRIVE_SYNC_CONFIRM_EMPTY,
  DRIVE_SYNC_CONFIRM_OVERWRITE,
  DRIVE_SYNC_CONFIRM_UNREADABLE,
} from '@/utils/driveSyncDecision'
import { toFriendlyDriveError } from '@/utils/driveErrors'

/** Latest sync file plus its decrypted payload, or null when none exists. */
export async function fetchRemoteBackup(token, googleSub, driveSyncFileId) {
  const file = await getLatestSyncFile(token, driveSyncFileId)
  if (!file?.id) return null

  const text = await downloadBackup(token, file.id)
  return { file, payload: await parseDriveBackupFile(text, googleSub) }
}

function expectedTime(remote) {
  if (!remote) return null
  return remote.file?.modifiedTime || undefined
}

/**
 * Ask before uploading when the cloud copy could be newer, larger, or
 * unreadable. Returns the server timestamp that the upload must still match,
 * so a change between this check and the PATCH is not silently clobbered.
 *
 * @returns {Promise<{ allowed: boolean, expectedModifiedTime: string|null|undefined }>}
 */
export async function confirmDriveSyncSafe({
  confirm,
  localPayload,
  token,
  googleSub,
  driveSyncFileId,
  lastDriveBackupAt,
}) {
  let remote = null
  let remoteError = null
  try {
    remote = await fetchRemoteBackup(token, googleSub, driveSyncFileId)
  } catch (error) {
    remoteError = error
  }

  const localCounts = getBackupCounts(localPayload)
  const remoteCounts = getBackupCounts(remote?.payload)
  const remoteModifiedTime = remote?.file?.modifiedTime || null
  const action = decideDriveSyncAction({
    localCounts,
    remoteCounts,
    remoteModifiedTime,
    lastDriveBackupAt,
    remoteUnreadable: Boolean(remoteError),
  })

  if (action === DRIVE_SYNC_CONFIRM_UNREADABLE) {
    const allowed = await confirm({
      title: 'Could not read Drive backup',
      message: `The existing Drive backup could not be checked (${toFriendlyDriveError(
        remoteError,
      )}). Syncing will overwrite it. Continue only if you are sure.`,
      confirmLabel: 'Sync anyway',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    // Unknown state: skip the pre-upload timestamp check, the user accepted
    // that the cloud copy cannot be verified.
    return { allowed, expectedModifiedTime: undefined }
  }

  if (action === DRIVE_SYNC_CONFIRM_EMPTY) {
    const summary = formatBackupCountsSummary(remoteCounts)
    const allowed = await confirm({
      title: 'Drive still has your data',
      message: `This device is empty, but Google Drive has ${summary}. Syncing now will replace that backup with empty data. Use Restore from Drive instead, or confirm only if you want to wipe the cloud copy.`,
      confirmLabel: 'Overwrite Drive',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    return { allowed, expectedModifiedTime: expectedTime(remote) }
  }

  if (action === DRIVE_SYNC_CONFIRM_OVERWRITE) {
    const when = remoteModifiedTime
      ? format(new Date(remoteModifiedTime), 'd MMM yyyy, h:mm a')
      : 'an unknown date'
    const allowed = await confirm({
      title: 'Overwrite Google Drive backup?',
      message: `Google Drive already has a backup from ${when} (${formatBackupCountsSummary(
        remoteCounts,
      )}), and this device has ${formatBackupCountsSummary(
        localCounts,
      )}. Syncing will replace the Drive copy. Restore from Drive first if the cloud copy is the one you want.`,
      confirmLabel: 'Overwrite Drive',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    return { allowed, expectedModifiedTime: expectedTime(remote) }
  }

  return { allowed: true, expectedModifiedTime: expectedTime(remote) }
}
