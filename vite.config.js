import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import path from 'path'
import { env } from 'node:process'
import { fileURLToPath } from 'node:url'
import pkg from './package.json'

const projectRoot = path.dirname(fileURLToPath(import.meta.url))
const useHttps = env.VITE_HTTPS === '1'

export default defineConfig({
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    ...(useHttps ? [basicSsl()] : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(projectRoot, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    strictPort: true,
    allowedHosts: ['.trycloudflare.com'],
  },
  preview: {
    port: 5173,
    host: true,
    strictPort: true,
    allowedHosts: ['.trycloudflare.com'],
    ...(useHttps ? { https: true } : {}),
  },
})
