/**
 * Copy the newest Android build into the web app and write its metadata, so
 * Settings always links to the current APK.
 *
 * Run through `npm run android:publish` after Gradle finishes, or directly:
 *   node scripts/publish-android-apk.mjs
 */

import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputApk = path.join(root, 'public', 'downloads', 'expin-android.apk')
const outputMeta = path.join(root, 'public', 'downloads', 'apk.json')
const extraCopies = [
  path.join(root, 'dist', 'downloads', 'expin-android.apk'),
  path.join(root, 'dist', 'downloads', 'apk.json'),
]

const candidates = [
  {
    file: path.join(
      root,
      'android/app/build/outputs/apk/release/app-release.apk',
    ),
    buildType: 'release',
  },
  {
    file: path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk'),
    buildType: 'debug',
  },
]

function humanSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

async function statOrNull(file) {
  try {
    return await stat(file)
  } catch {
    return null
  }
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return null
  }
}

const found = []
for (const candidate of candidates) {
  const info = await statOrNull(candidate.file)
  if (!info) continue
  // Gradle writes the artifact's real version next to the APK. It is more
  // accurate than build.gradle, which may already describe the next release.
  const gradleMeta = await readJson(
    path.join(path.dirname(candidate.file), 'output-metadata.json'),
  )
  const element = gradleMeta?.elements?.[0]
  found.push({
    ...candidate,
    info,
    versionName: element?.versionName || null,
    versionCode: element?.versionCode ?? null,
  })
}

if (found.length === 0) {
  console.warn(
    '[apk] No APK found. Build it first (npm run android:publish), then re-run this script.',
  )
  process.exit(0)
}

found.sort((a, b) => b.info.mtimeMs - a.info.mtimeMs)
const newest = found[0]

async function readGradleVersionName() {
  try {
    const gradle = await readFile(
      path.join(root, 'android/app/build.gradle'),
      'utf8',
    )
    return gradle.match(/versionName\s+"([^"]+)"/)?.[1] || null
  } catch {
    return null
  }
}

const pkg = JSON.parse(
  await readFile(path.join(root, 'package.json'), 'utf8'),
)
const versionName =
  newest.versionName || (await readGradleVersionName()) || pkg.version

await mkdir(path.dirname(outputApk), { recursive: true })
await copyFile(newest.file, outputApk)

const meta = {
  version: versionName,
  versionCode: newest.versionCode,
  buildType: newest.buildType,
  size: newest.info.size,
  sizeLabel: humanSize(newest.info.size),
  builtAt: newest.info.mtime.toISOString(),
  publishedAt: new Date().toISOString(),
  file: 'downloads/expin-android.apk',
}
await writeFile(outputMeta, `${JSON.stringify(meta, null, 2)}\n`)

for (const destination of extraCopies) {
  await mkdir(path.dirname(destination), { recursive: true })
  await copyFile(
    destination.endsWith('.json') ? outputMeta : outputApk,
    destination,
  )
}

console.log(
  `[apk] Published ${path.relative(root, newest.file)} (${meta.sizeLabel}, v${meta.version} ${meta.buildType}, built ${meta.builtAt.slice(0, 10)})`,
)
