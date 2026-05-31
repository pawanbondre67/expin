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
