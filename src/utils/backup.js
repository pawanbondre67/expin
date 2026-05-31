/** Canonical Expin backup payload (local export + future Google Drive). */
export const BACKUP_VERSION = 1

import { APP_VERSION } from '@/utils/appVersion'

export function buildBackupPayload({
  expenses,
  friends,
  transactions,
  recurring,
  settings,
  omitSecrets = false,
}) {
  const {
    isUnlocked,
    pinHash,
    receiptApiKey,
    googleAccountEmail,
    lastDriveBackupAt,
    driveSyncFileId,
    ...rest
  } = settings || {}

  const safeSettings = omitSecrets
    ? {
        ...rest,
        pinHash: '',
        receiptApiKey: '',
        googleAccountEmail: '',
        lastDriveBackupAt: null,
        driveSyncFileId: null,
      }
    : { ...rest, pinHash, receiptApiKey, googleAccountEmail, lastDriveBackupAt, driveSyncFileId }

  return {
    version: BACKUP_VERSION,
    app: 'expin',
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    expenses: expenses ?? [],
    friends: friends ?? [],
    transactions: transactions ?? [],
    recurring: recurring ?? [],
    settings: safeSettings,
  }
}

export function validateBackupPayload(data) {
  if (!data || typeof data !== 'object') return false
  if (data.app && data.app !== 'expin') return false
  return Array.isArray(data.expenses) || Array.isArray(data.friends)
}

export function getBackupCounts(data) {
  return {
    expenses: data?.expenses?.length ?? 0,
    friends: data?.friends?.length ?? 0,
    transactions: data?.transactions?.length ?? 0,
    recurring: data?.recurring?.length ?? 0,
  }
}

export function isBackupPayloadEmpty(data) {
  const counts = getBackupCounts(data)
  return (
    counts.expenses === 0 &&
    counts.friends === 0 &&
    counts.transactions === 0 &&
    counts.recurring === 0
  )
}

export function formatBackupCountsSummary(counts) {
  const parts = []
  if (counts.expenses > 0) {
    parts.push(`${counts.expenses} expense${counts.expenses === 1 ? '' : 's'}`)
  }
  if (counts.friends > 0) {
    parts.push(`${counts.friends} ${counts.friends === 1 ? 'person' : 'people'}`)
  }
  if (counts.transactions > 0) {
    parts.push(
      `${counts.transactions} ledger ${counts.transactions === 1 ? 'entry' : 'entries'}`,
    )
  }
  if (counts.recurring > 0) {
    parts.push(`${counts.recurring} recurring`)
  }
  return parts.length > 0 ? parts.join(', ') : 'no expenses or people'
}
