import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.join(__dirname, '..', 'public')
const svg = fs.readFileSync(path.join(publicDir, 'favicon.svg'))

const sizes = [
  { name: 'pwa-192x192.png', size: 192, padding: 0.12 },
  { name: 'pwa-512x512.png', size: 512, padding: 0.12 },
  { name: 'maskable-icon-512x512.png', size: 512, padding: 0.2 },
]

for (const { name, size, padding } of sizes) {
  const inner = Math.round(size * (1 - padding * 2))
  const icon = await sharp(svg).resize(inner, inner, { fit: 'contain' }).png().toBuffer()

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 99, g: 102, b: 241, alpha: 1 },
    },
  })
    .composite([{ input: icon, gravity: 'centre' }])
    .png()
    .toFile(path.join(publicDir, name))

  console.log(`Created ${name}`)
}
