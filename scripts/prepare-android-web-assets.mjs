import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const apkAssetPaths = [
  path.join(root, 'dist', 'downloads', 'expin-android.apk'),
  path.join(root, 'android', 'app', 'src', 'main', 'assets', 'public', 'downloads', 'expin-android.apk'),
]

for (const apkPath of apkAssetPaths) {
  try {
    await unlink(apkPath)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}
