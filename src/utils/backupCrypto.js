/** Encrypted cloud backup wrapper (stored on Google Drive). */
export const BACKUP_WRAPPER_VERSION = 3
export const BACKUP_FORMAT = 'expin-backup'

const KDF_ITERATIONS = 310_000
const PBKDF2_SALT_BYTES = 16
const GCM_IV_BYTES = 12

function getAppSecret() {
  const fromEnv = import.meta.env.VITE_BACKUP_SECRET?.trim()
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return 'expin-dev-backup-secret'
  // A fixed fallback here would make every production backup decryptable with
  // a constant that is published in the source. Refuse instead of pretending
  // the file is encrypted.
  throw new Error(
    'Google Drive backup encryption is not configured in this build. Set VITE_BACKUP_SECRET and rebuild.',
  )
}

/**
 * Short fingerprint of the app secret, stored in the wrapper so a backup made
 * by a different build is reported as a key mismatch instead of a confusing
 * "wrong Google account" error. It is a hash, not the secret itself.
 */
async function appSecretKeyId() {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(getAppSecret()),
  )
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function toBase64(bytes) {
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary)
}

function fromBase64(b64) {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function deriveKey(googleSub, saltBytes, iterations = KDF_ITERATIONS) {
  const rounds =
    Number.isInteger(iterations) && iterations > 0 ? iterations : KDF_ITERATIONS
  const material = `${googleSub}:${getAppSecret()}`
  const enc = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(material),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: rounds,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** Wrap + encrypt inner JSON for Google Drive (not human-readable). */
export async function encryptBackupForDrive(innerJson, googleSub) {
  if (!googleSub) throw new Error('Google account required for encrypted sync')

  const salt = crypto.getRandomValues(new Uint8Array(PBKDF2_SALT_BYTES))
  const iv = crypto.getRandomValues(new Uint8Array(GCM_IV_BYTES))
  const key = await deriveKey(googleSub, salt)
  const enc = new TextEncoder()
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(innerJson),
  )

  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_WRAPPER_VERSION,
    encrypted: true,
    algorithm: 'AES-256-GCM',
    kdf: 'PBKDF2',
    kdfIterations: KDF_ITERATIONS,
    keyId: await appSecretKeyId(),
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
    exportedAt: new Date().toISOString(),
  })
}

export async function decryptBackupFromDrive(wrapper, googleSub) {
  if (!wrapper?.encrypted) return wrapper
  if (wrapper.format !== BACKUP_FORMAT) {
    throw new Error('Unknown backup format')
  }
  if (wrapper.version != null && wrapper.version > BACKUP_WRAPPER_VERSION) {
    throw new Error(
      'This backup was created by a newer app version. Update the app and try again.',
    )
  }
  if (!googleSub) throw new Error('Sign in with the same Google account to decrypt')

  // Detect a different build secret (e.g. web vs APK built with another
  // VITE_BACKUP_SECRET) before attempting GCM and blaming the account.
  if (wrapper.keyId) {
    const keyId = await appSecretKeyId()
    if (keyId !== wrapper.keyId) {
      throw new Error(
        'This backup was encrypted with a different app build or VITE_BACKUP_SECRET. Use the same build that created it.',
      )
    }
  }

  const salt = fromBase64(wrapper.salt)
  const iv = fromBase64(wrapper.iv)
  const ciphertext = fromBase64(wrapper.ciphertext)
  const key = await deriveKey(googleSub, salt, wrapper.kdfIterations)

  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
    return JSON.parse(new TextDecoder().decode(plain))
  } catch {
    throw new Error(
      'Could not decrypt — sign in with the Google account that created this backup',
    )
  }
}

/** Parse Drive file: encrypted wrapper or legacy plain JSON. */
export async function parseDriveBackupFile(text, googleSub) {
  const parsed = JSON.parse(text)
  if (parsed?.encrypted && parsed?.format === BACKUP_FORMAT) {
    return decryptBackupFromDrive(parsed, googleSub)
  }
  return parsed
}

export function isEncryptedBackupWrapper(parsed) {
  return parsed?.encrypted === true && parsed?.format === BACKUP_FORMAT
}
