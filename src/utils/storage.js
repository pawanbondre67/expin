import { openDB } from 'idb'

const DB_NAME = 'expin-db'
const DB_VERSION = 1

export async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('backups')) {
        db.createObjectStore('backups', { keyPath: 'id', autoIncrement: true })
      }
    },
  })
}

export async function saveBackup(data) {
  const db = await getDB()
  await db.add('backups', { data, createdAt: Date.now() })
}
