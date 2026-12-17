/**
 * Pure decision for whether a sync is safe to upload without asking.
 *
 * `drive.file` + a single sync file means whichever device writes last wins,
 * so a manual sync must not silently replace a cloud copy that is newer or
 * larger than what this device holds. All inputs are plain values to keep
 * this testable outside the browser.
 */
export const DRIVE_SYNC_ALLOW = 'allow'
export const DRIVE_SYNC_CONFIRM_EMPTY = 'confirm-empty'
export const DRIVE_SYNC_CONFIRM_OVERWRITE = 'confirm-overwrite'
export const DRIVE_SYNC_CONFIRM_UNREADABLE = 'confirm-unreadable'

/** Google's server timestamp vs the device clock may differ by a few seconds. */
export const DRIVE_SYNC_TOLERANCE_MS = 5 * 60 * 1000

function count(value) {
  return Number.isFinite(value) ? value : 0
}

export function totalBackupEntries(counts) {
  return (
    count(counts?.expenses) +
    count(counts?.friends) +
    count(counts?.transactions) +
    count(counts?.recurring)
  )
}

function sameCounts(a, b) {
  return (
    count(a?.expenses) === count(b?.expenses) &&
    count(a?.friends) === count(b?.friends) &&
    count(a?.transactions) === count(b?.transactions) &&
    count(a?.recurring) === count(b?.recurring)
  )
}

function toMs(value) {
  if (!value) return 0
  const ms = new Date(value).getTime()
  return Number.isFinite(ms) ? ms : 0
}

export function decideDriveSyncAction({
  localCounts,
  remoteCounts,
  remoteModifiedTime = null,
  lastDriveBackupAt = null,
  remoteUnreadable = false,
}) {
  if (remoteUnreadable) return DRIVE_SYNC_CONFIRM_UNREADABLE

  const localTotal = totalBackupEntries(localCounts)
  const remoteTotal = totalBackupEntries(remoteCounts)

  // Both sides empty: nothing can be lost.
  if (localTotal === 0 && remoteTotal === 0) return DRIVE_SYNC_ALLOW

  // An empty device must never wipe a non-empty cloud backup.
  if (localTotal === 0 && remoteTotal > 0) return DRIVE_SYNC_CONFIRM_EMPTY

  // A cloud copy with more rows than this device is likely the one to keep.
  if (remoteTotal > localTotal) return DRIVE_SYNC_CONFIRM_OVERWRITE

  const remoteMs = toMs(remoteModifiedTime)
  const lastMs = toMs(lastDriveBackupAt)
  if (remoteMs > 0) {
    if (lastMs > 0) {
      // Another device wrote since this device last synced (even if it
      // deleted rows or only edited values).
      if (remoteMs > lastMs + DRIVE_SYNC_TOLERANCE_MS) {
        return DRIVE_SYNC_CONFIRM_OVERWRITE
      }
    } else if (remoteTotal > 0 && !sameCounts(localCounts, remoteCounts)) {
      // This device has never synced (fresh install / imported file) and the
      // cloud copy has a different shape, so ask before replacing it.
      return DRIVE_SYNC_CONFIRM_OVERWRITE
    }
  }

  return DRIVE_SYNC_ALLOW
}
