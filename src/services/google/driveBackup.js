import {
  BACKUP_FILE_PREFIX,
  BACKUP_FOLDER_NAME,
  DRIVE_API,
  DRIVE_UPLOAD_API,
  SYNC_FILE_NAME,
} from './config'
import { DriveError } from '@/utils/driveErrors'

const FOLDER_KEY = 'expin-drive-folder-id'

function throwDriveApiError(res, errBody = {}) {
  const message = errBody.error?.message || `Google Drive error (${res.status})`
  throw new DriveError(message, {
    code: res.status === 401 || res.status === 403 ? 'auth' : 'api',
    status: res.status,
  })
}

async function driveJson(path, accessToken, options = {}) {
  const res = await fetch(`${DRIVE_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throwDriveApiError(res, err)
  }
  if (res.status === 204) return null
  return res.json()
}

export function backupFileName() {
  const iso = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  return `${BACKUP_FILE_PREFIX}${iso}.json`
}

export async function ensureBackupFolder(accessToken) {
  const cached = sessionStorage.getItem(FOLDER_KEY)
  if (cached) return cached

  const q = encodeURIComponent(
    `mimeType='application/vnd.google-apps.folder' and name='${BACKUP_FOLDER_NAME}' and trashed=false`,
  )
  const list = await driveJson(
    `/files?q=${q}&fields=files(id)&pageSize=1`,
    accessToken,
  )
  if (list.files?.[0]?.id) {
    sessionStorage.setItem(FOLDER_KEY, list.files[0].id)
    return list.files[0].id
  }

  const created = await driveJson('/files', accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: BACKUP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  })
  sessionStorage.setItem(FOLDER_KEY, created.id)
  return created.id
}

async function findSyncFile(accessToken, folderId) {
  const q = encodeURIComponent(
    `'${folderId}' in parents and name='${SYNC_FILE_NAME}' and trashed=false`,
  )
  const data = await driveJson(
    `/files?q=${q}&fields=files(id,name,modifiedTime)&pageSize=1`,
    accessToken,
  )
  return data.files?.[0] || null
}

async function createSyncFile(accessToken, folderId, jsonText) {
  const metadata = {
    name: SYNC_FILE_NAME,
    parents: [folderId],
    mimeType: 'application/json',
  }
  const boundary = `expin_${Date.now()}`
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: application/json\r\n\r\n' +
    `${jsonText}\r\n` +
    `--${boundary}--`

  const res = await fetch(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,modifiedTime`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  )
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throwDriveApiError(res, err)
  }
  return res.json()
}

async function updateSyncFile(accessToken, fileId, jsonText) {
  const res = await fetch(
    `${DRIVE_UPLOAD_API}/files/${fileId}?uploadType=media&fields=id,name,modifiedTime`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: jsonText,
    },
  )
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throwDriveApiError(res, err)
  }
  return res.json()
}

/** Update one cloud file (create on first sync). No password — plain JSON. */
export async function syncBackupToDrive(accessToken, jsonText, knownFileId) {
  const folderId = await ensureBackupFolder(accessToken)
  let fileId = knownFileId

  if (fileId) {
    try {
      return await updateSyncFile(accessToken, fileId, jsonText)
    } catch (e) {
      if (e instanceof DriveError && e.code === 'auth') throw e
      fileId = null
    }
  }

  const existing = await findSyncFile(accessToken, folderId)
  if (existing?.id) {
    return updateSyncFile(accessToken, existing.id, jsonText)
  }

  return createSyncFile(accessToken, folderId, jsonText)
}

/** @deprecated Use syncBackupToDrive — kept for legacy timestamped backups if needed */
export async function uploadBackup(accessToken, jsonText) {
  const folderId = await ensureBackupFolder(accessToken)
  const name = backupFileName()
  const metadata = {
    name,
    parents: [folderId],
    mimeType: 'application/json',
  }

  const boundary = `expin_${Date.now()}`
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: application/json\r\n\r\n' +
    `${jsonText}\r\n` +
    `--${boundary}--`

  const res = await fetch(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,modifiedTime`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  )

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || 'Backup upload failed')
  }
  return res.json()
}

export async function listBackups(accessToken, pageSize = 25) {
  const folderId = await ensureBackupFolder(accessToken)
  const q = encodeURIComponent(
    `'${folderId}' in parents and (name='${SYNC_FILE_NAME}' or name contains '${BACKUP_FILE_PREFIX}') and trashed=false`,
  )
  const data = await driveJson(
    `/files?q=${q}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc&pageSize=${pageSize}`,
    accessToken,
  )
  const files = data.files || []
  return files.sort((a, b) => {
    if (a.name === SYNC_FILE_NAME) return -1
    if (b.name === SYNC_FILE_NAME) return 1
    return 0
  })
}

export async function downloadBackup(accessToken, fileId) {
  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throwDriveApiError(res, err)
  }
  return res.text()
}

export async function getLatestSyncFile(accessToken, knownFileId) {
  if (knownFileId) {
    try {
      return await driveJson(
        `/files/${knownFileId}?fields=id,name,modifiedTime`,
        accessToken,
      )
    } catch {
      /* fall through */
    }
  }
  const folderId = await ensureBackupFolder(accessToken)
  return findSyncFile(accessToken, folderId)
}
