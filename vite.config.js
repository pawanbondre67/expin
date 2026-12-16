import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import path from 'path'
import { createReadStream, statSync } from 'node:fs'
import { env } from 'node:process'
import { fileURLToPath } from 'node:url'
import pkg from './package.json'

const projectRoot = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.join(projectRoot, 'public')
const useHttps = env.VITE_HTTPS === '1'

const APK_MIME = 'application/vnd.android.package-archive'

/**
 * Vite has no MIME mapping for `.apk`, so it serves the file with no
 * Content-Type at all. Browsers then fall back to sniffing and, because an APK
 * is a ZIP container, save it as `<name>.zip`. Android will not open that.
 *
 * Serving the file ourselves with the real APK type (and a filename) makes the
 * download arrive as an installable `.apk` on both `vite` and `vite preview`.
 */
function apkDownload() {
  const middleware = (req, res, next) => {
    const pathname = decodeURIComponent((req.url || '').split('?')[0])
    if (!pathname.toLowerCase().endsWith('.apk')) return next()

    const file = path.join(publicDir, pathname)
    if (!file.startsWith(`${publicDir}${path.sep}`)) return next()

    let stats
    try {
      stats = statSync(file)
    } catch {
      return next()
    }
    if (!stats.isFile()) return next()

    res.setHeader('Content-Type', APK_MIME)
    res.setHeader('Content-Length', stats.size)
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${path.basename(file)}"`,
    )
    res.setHeader('Cache-Control', 'no-cache')

    if (req.method === 'HEAD') {
      res.end()
      return
    }
    createReadStream(file).pipe(res)
  }

  return {
    name: 'expin-apk-download',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, projectRoot, '')
  const aiToken = fileEnv.VITE_CLOUDFLARE_AI_TOKEN?.trim()

  return {
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version),
    },
    plugins: [
      react(),
      tailwindcss(),
      apkDownload(),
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
      allowedHosts: ['.trycloudflare.com', '.lhr.life', '.serveo.net'],
      // Dev-only bridge to Workers AI. The app itself calls Cloudflare with the
      // native HTTP client; browsers are blocked by CORS, so `npm run dev` goes
      // through this proxy and the token stays on the Vite process.
      proxy: {
        '/cf-ai': {
          target: 'https://api.cloudflare.com',
          changeOrigin: true,
          rewrite: (requestPath) =>
            requestPath.replace(/^\/cf-ai/, '/client/v4'),
          ...(aiToken ? { headers: { Authorization: `Bearer ${aiToken}` } } : {}),
        },
      },
    },
    preview: {
      port: 5173,
      host: true,
      strictPort: true,
      allowedHosts: ['.trycloudflare.com', '.lhr.life', '.serveo.net'],
      ...(useHttps ? { https: true } : {}),
    },
  }
})
