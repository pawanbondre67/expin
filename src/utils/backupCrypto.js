/** Encrypted cloud backup wrapper (stored on Google Drive). */
export const BACKUP_WRAPPER_VERSION = 2
export const BACKUP_FORMAT = 'expin-backup'

const KDF_ITERATIONS = 310_000
const PBKDF2_SALT_BYTES = 16
const GCM_IV_BYTES = 12

function getAppSecret() {
  const fromEnv = import.meta.env.VITE_BACKUP_SECRET?.trim()
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return 'expin-dev-backup-secret'
  console.warn('Expin: set VITE_BACKUP_SECRET in production for stronger Drive encryption')
  return 'expin-prod-fallback-set-VITE_BACKUP_SECRET'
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

async function deriveKey(googleSub, saltBytes) {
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
      iterations: KDF_ITERATIONS,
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

  let meta = {}
  try {
    const parsed = JSON.parse(innerJson)
    meta = {
      expenseCount: parsed.expenses?.length ?? 0,
      friendCount: parsed.friends?.length ?? 0,
    }
  } catch {
    /* ignore */
  }

  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_WRAPPER_VERSION,
    encrypted: true,
    algorithm: 'AES-256-GCM',
    kdf: 'PBKDF2',
    kdfIterations: KDF_ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
    exportedAt: new Date().toISOString(),
    meta,
  })
}

export async function decryptBackupFromDrive(wrapper, googleSub) {
  if (!wrapper?.encrypted) return wrapper
  if (wrapper.format !== BACKUP_FORMAT) {
    throw new Error('Unknown backup format')
  }
  if (!googleSub) throw new Error('Sign in with the same Google account to decrypt')

  const salt = fromBase64(wrapper.salt)
  const iv = fromBase64(wrapper.iv)
  const ciphertext = fromBase64(wrapper.ciphertext)
  const key = await deriveKey(googleSub, salt)

  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
    return JSON.parse(new TextDecoder().decode(plain))
  } catch {
    throw new Error('Could not decrypt — sign in with the Google account that created this backup')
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
