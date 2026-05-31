import { DRIVE_FILE_SCOPE, getGoogleClientId } from './config'

const USERINFO_EMAIL_SCOPE = 'https://www.googleapis.com/auth/userinfo.email'
const OAUTH_SCOPES = `${DRIVE_FILE_SCOPE} ${USERINFO_EMAIL_SCOPE}`

const TOKEN_KEY = 'expin-google-token'
const EMAIL_KEY = 'expin-google-email'
const SUB_KEY = 'expin-google-sub'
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

function formatGoogleAuthError(response) {
  if (response.error === 'access_denied') {
    return (
      'Google blocked sign-in: your app is in Testing mode. Add this Gmail under ' +
      'Google Cloud → OAuth consent screen → Test users (see README).'
    )
  }
  return response.error_description || response.error || 'Sign in failed'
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
  if (!res.ok) return null
  const data = await res.json()
  return { email: data.email || null, sub: data.sub || null }
}

export async function fetchGoogleUserEmail(accessToken) {
  const profile = await fetchGoogleUserProfile(accessToken)
  return profile?.email ?? null
}

/** Stable Google user id — used to derive encryption key (no user password). */
export async function getGoogleUserSub(accessToken) {
  const cached = sessionStorage.getItem(SUB_KEY)
  if (cached) return cached
  const profile = await fetchGoogleUserProfile(accessToken)
  if (profile?.sub) sessionStorage.setItem(SUB_KEY, profile.sub)
  return profile?.sub ?? null
}

function cacheGoogleProfile(profile) {
  if (profile?.email) sessionStorage.setItem(EMAIL_KEY, profile.email)
  if (profile?.sub) sessionStorage.setItem(SUB_KEY, profile.sub)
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
export async function getGoogleAccessToken() {
  const stored = readStoredToken()
  if (stored?.accessToken && stored.expiresAt > Date.now() + 60_000) {
    return stored.accessToken
  }
  await loadGsiScript()
  return requestToken(stored ? '' : 'consent')
}

export function hasGoogleSession() {
  const stored = readStoredToken()
  return Boolean(stored?.accessToken && stored.expiresAt > Date.now())
}

export function getGoogleAccountEmail() {
  return sessionStorage.getItem(EMAIL_KEY) || null
}

export function signOutGoogle() {
  const stored = readStoredToken()
  if (stored?.accessToken && window.google?.accounts?.oauth2?.revoke) {
    window.google.accounts.oauth2.revoke(stored.accessToken, () => {})
  }
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(EMAIL_KEY)
  sessionStorage.removeItem(SUB_KEY)
  sessionStorage.removeItem(FOLDER_KEY)
}
