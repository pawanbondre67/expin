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
      // On a retry the catch block has already signed in explicitly, so this
      // must reuse that fresh token. Passing forceConsent again opened a
      // second Google consent popup.
      const token = await getGoogleAccessToken()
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
