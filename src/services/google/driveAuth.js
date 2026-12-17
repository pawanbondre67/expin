import { DRIVE_FILE_SCOPE, getGoogleClientId } from './config'
import {
  DRIVE_SIGN_IN_CANCELLED_MESSAGE,
  DriveError,
} from '@/utils/driveErrors'

const USERINFO_EMAIL_SCOPE = 'https://www.googleapis.com/auth/userinfo.email'
const OAUTH_SCOPES = `${DRIVE_FILE_SCOPE} ${USERINFO_EMAIL_SCOPE}`

const TOKEN_KEY = 'expin-google-token'
const EMAIL_KEY = 'expin-google-email'
const FOLDER_KEY = 'expin-drive-folder-id'

function loadGsiScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve()
      return
    }
    const existing = document.querySelector('script[data-expin-gsi]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Google sign-in')), {
        once: true,
      })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.dataset.expinGsi = '1'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google sign-in'))
    document.head.appendChild(script)
  })
}

function readStoredToken() {
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeStoredToken(accessToken, expiresAt) {
  sessionStorage.setItem(
    TOKEN_KEY,
    JSON.stringify({ accessToken, expiresAt }),
  )
}

/** Drop cached token so the next request prompts a fresh sign-in. */
export function invalidateGoogleSession() {
  sessionStorage.removeItem(TOKEN_KEY)
}

/** The origin Google is being asked to trust: https://localhost in the APK. */
function currentOrigin() {
  try {
    return window.location.origin
  } catch {
    return 'this app'
  }
}

function formatGoogleAuthError(response) {
  if (
    response.error === 'origin_mismatch' ||
    response.error_description?.toLowerCase().includes('origin_mismatch')
  ) {
    return (
      'Google Drive sign-in is not configured for this app. In Google Cloud, ' +
      'open the Web OAuth client used by VITE_GOOGLE_CLIENT_ID and add ' +
      `${currentOrigin()} to Authorized JavaScript origins, then try again.`
    )
  }
  if (response.error === 'access_denied') {
    return (
      'Google blocked sign-in: your app is in Testing mode. Add this Gmail under ' +
      'Google Cloud → OAuth consent screen → Test users (see README).'
    )
  }
  if (
    response.error === 'popup_closed' ||
    response.error === 'popup_closed_by_user'
  ) {
    return DRIVE_SIGN_IN_CANCELLED_MESSAGE
  }
  const raw = response.error_description || response.error || ''
  const lower = String(raw).toLowerCase()
  if (
    lower.includes('invalid_grant') ||
    lower.includes('expired') ||
    lower.includes('revoked')
  ) {
    return 'Your Google sign-in expired. Please sign in again.'
  }
  return raw || 'Sign in failed'
}

function requestToken(prompt) {
  const clientId = getGoogleClientId()
  if (!clientId) {
    return Promise.reject(
      new Error('Add VITE_GOOGLE_CLIENT_ID to .env.local (see README)'),
    )
  }

  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: OAUTH_SCOPES,
      callback: (response) => {
        if (response.error) {
          reject(new Error(formatGoogleAuthError(response)))
          return
        }
        const expiresAt = Date.now() + (response.expires_in || 3600) * 1000
        writeStoredToken(response.access_token, expiresAt)
        // A new token may belong to another Google account; its Drive folder
        // id is not interchangeable with the previous account's.
        sessionStorage.removeItem(FOLDER_KEY)
        resolve(response.access_token)
      },
    })
    client.requestAccessToken({ prompt })
  })
}

export async function fetchGoogleUserProfile(accessToken) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (res.status === 401 || res.status === 403) {
    invalidateGoogleSession()
    return null
  }
  if (!res.ok) return null
  const data = await res.json()
  return { email: data.email || null, sub: data.sub || null }
}

export async function fetchGoogleUserEmail(accessToken) {
  const profile = await fetchGoogleUserProfile(accessToken)
  return profile?.email ?? null
}

/**
 * Stable Google user id — used to derive the encryption key (no user
 * password). Always resolve it with the current token: a cached value can
 * belong to a different account after a silent re-auth, and the key must
 * match the token that actually writes the file.
 */
export async function getGoogleUserSub(accessToken) {
  const profile = await fetchGoogleUserProfile(accessToken)
  return profile?.sub ?? null
}

function cacheGoogleProfile(profile) {
  if (profile?.email) sessionStorage.setItem(EMAIL_KEY, profile.email)
}

/** Sign in (shows Google account picker / consent). */
export async function signInGoogle() {
  await loadGsiScript()
  const accessToken = await requestToken('consent')
  const profile = await fetchGoogleUserProfile(accessToken)
  cacheGoogleProfile(profile)
  return { accessToken, email: profile?.email ?? null, sub: profile?.sub ?? null }
}

/** Get a valid access token (silent refresh when possible). */
export async function getGoogleAccessToken({ forceConsent = false } = {}) {
  const stored = readStoredToken()
  const stillValid =
    stored?.accessToken && stored.expiresAt > Date.now() + 60_000

  if (!forceConsent && stillValid) {
    return stored.accessToken
  }

  await loadGsiScript()

  try {
    const prompt = forceConsent || !stored ? 'consent' : ''
    return await requestToken(prompt)
  } catch (e) {
    invalidateGoogleSession()
    const message = e instanceof Error ? e.message : 'Sign in failed'
    if (message === DRIVE_SIGN_IN_CANCELLED_MESSAGE) {
      throw new DriveError(message, { code: 'cancelled' })
    }
    throw new DriveError(message, { code: 'auth', cause: e })
  }
}

export function hasGoogleSession() {
  const stored = readStoredToken()
  return Boolean(
    stored?.accessToken && stored.expiresAt > Date.now() + 60_000,
  )
}

export function getGoogleAccountEmail() {
  return sessionStorage.getItem(EMAIL_KEY) || null
}

export function signOutGoogle() {
  const stored = readStoredToken()
  if (stored?.accessToken && window.google?.accounts?.oauth2?.revoke) {
    window.google.accounts.oauth2.revoke(stored.accessToken, () => {})
  }
  invalidateGoogleSession()
  sessionStorage.removeItem(EMAIL_KEY)
  sessionStorage.removeItem(FOLDER_KEY)
}
