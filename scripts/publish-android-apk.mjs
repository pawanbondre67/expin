import { copyFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const releaseApk = path.join(
  root,
  'android',
  'app',
  'build',
  'outputs',
  'apk',
  'release',
  'app-release.apk',
)
const destinations = [
  path.join(root, 'public', 'downloads', 'expin-android.apk'),
  path.join(root, 'dist', 'downloads', 'expin-android.apk'),
]

for (const destination of destinations) {
  await mkdir(path.dirname(destination), { recursive: true })
  await copyFile(releaseApk, destination)
}

console.log('Published the Android APK to public/downloads and dist/downloads.')
