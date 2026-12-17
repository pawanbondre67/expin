export const DRIVE_SESSION_EXPIRED_MESSAGE =
  'Your Google sign-in expired. Sign in again, then tap Sync to Drive.'

export const DRIVE_SIGN_IN_CANCELLED_MESSAGE =
  'Google sign-in was cancelled. Sync was not completed.'

export class DriveError extends Error {
  constructor(message, { code, status, cause } = {}) {
    super(message)
    this.name = 'DriveError'
    this.code = code
    this.status = status
    this.cause = cause
  }
}

export function isDriveAuthError(error) {
  if (!error) return false
  if (error.code === 'auth') return true
  if (error.status === 401) return true

  const msg = String(error.message || error).toLowerCase()
  return (
    msg.includes('invalid credentials') ||
    msg.includes('invalid_grant') ||
    msg.includes('unauthorized') ||
    msg.includes('login required') ||
    msg.includes('authentication') ||
    (msg.includes('token') &&
      (msg.includes('expir') || msg.includes('invalid') || msg.includes('revoked')))
  )
}

/** Map technical Google / OAuth errors to plain language for toasts. */
export function toFriendlyDriveError(error) {
  const msg = String(error?.message || '').trim()

  if (error?.code === 'conflict' || msg.includes('changed since it was checked')) {
    return msg || 'The Google Drive backup changed. Tap Sync again to review it.'
  }

  if (msg.includes('VITE_BACKUP_SECRET')) {
    return 'Google Drive backup encryption is not configured in this build. Set VITE_BACKUP_SECRET and rebuild.'
  }

  // These messages name the exact fix (origin, test user, build secret) and
  // must be checked before the generic expired-session mapping below.
  if (msg.includes('VITE_GOOGLE_CLIENT_ID')) {
    return 'Google Drive is not set up for this app yet.'
  }

  if (msg.includes('Failed to load Google sign-in')) {
    return 'Could not load Google sign-in. Check your internet and try again.'
  }

  if (
    msg.includes('Could not decrypt') ||
    msg.includes('different app build') ||
    msg.includes('backup key mismatch') ||
    msg.includes('newer app version')
  ) {
    return msg
  }

  // The origin message names the exact URL Google rejected, so keep it intact
  // instead of collapsing it into the generic fallback below.
  if (msg.includes('Authorized JavaScript origins') || msg.includes('origin_mismatch')) {
    return msg
  }

  if (msg.includes('access_denied') || msg.includes('Testing mode')) {
    return msg
  }

  if (isDriveAuthError(error)) {
    return DRIVE_SESSION_EXPIRED_MESSAGE
  }

  if (error instanceof DriveError && msg) {
    return msg
  }

  if (!msg) {
    return 'Google Drive sync failed. Please try again.'
  }

  if (
    msg.includes('Google Drive error') ||
    msg.length > 100 ||
    msg.includes('Request had') ||
    msg.includes('invalid authentication')
  ) {
    return 'Google Drive sync failed. Please try again.'
  }

  return msg
}
