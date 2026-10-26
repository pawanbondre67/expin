import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.join(__dirname, '..', 'public')
const svg = fs.readFileSync(path.join(publicDir, 'favicon.svg'))

const sizes = [
  { name: 'pwa-192x192.png', size: 192 },
  { name: 'pwa-512x512.png', size: 512 },
  { name: 'maskable-icon-512x512.png', size: 512 },
]

for (const { name, size } of sizes) {
  await sharp(svg)
    .resize(size, size, { fit: 'contain' })
    .png()
    .toFile(path.join(publicDir, name))

  console.log(`Created ${name}`)
}
