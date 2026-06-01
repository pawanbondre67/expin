import {
  getGoogleAccessToken,
  getGoogleUserSub,
  invalidateGoogleSession,
  signInGoogle,
} from '@/services/google/driveAuth'
import { DriveError, isDriveAuthError } from '@/utils/driveErrors'

/**
 * Run a Drive API task with token refresh + one automatic re-sign-in on auth failure.
 */
export async function runWithGoogleDrive(
  task,
  { onSignedIn, allowReauth = true } = {},
) {
  let retried = false

  while (true) {
    try {
      const token = await getGoogleAccessToken({ forceConsent: retried })
      const sub = await getGoogleUserSub(token)
      if (!sub) {
        throw new DriveError(
          'Could not verify your Google account. Sign in again and retry.',
          { code: 'auth' },
        )
      }
      return await task({ token, sub })
    } catch (error) {
      const canRetry =
        allowReauth && !retried && isDriveAuthError(error) && error.code !== 'cancelled'

      if (!canRetry) throw error

      invalidateGoogleSession()
      retried = true

      const { email } = await signInGoogle()
      onSignedIn?.(email)
    }
  }
}

export function isDriveSignInCancelled(error) {
  return error?.code === 'cancelled'
}
