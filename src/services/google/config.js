export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file'
export const DRIVE_API = 'https://www.googleapis.com/drive/v3'
export const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3'
export const BACKUP_FOLDER_NAME = 'Expin Backups'
export const BACKUP_FILE_PREFIX = 'expin-backup-'
/** Single file updated on each sync (no new file per click). */
export const SYNC_FILE_NAME = 'expin-sync.json'

export function getGoogleClientId() {
  return import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || ''
}

export function isGoogleDriveConfigured() {
  return Boolean(getGoogleClientId())
}
