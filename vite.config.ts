import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vitest/config'
import { config as site } from './src/config.ts'

/** Fills the title into index.html and serves/emits the web app manifest, so the name lives only in src/config.ts. */
function siteIdentity(): Plugin {
  const manifest = JSON.stringify(
    {
      name: site.siteTitle,
      short_name: site.shortTitle,
      start_url: './',
      scope: './',
      display: 'standalone',
      orientation: 'landscape',
      background_color: '#27395c',
      theme_color: '#27395c',
      icons: [
        { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: './icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2,
  )
  return {
    name: 'site-identity',
    transformIndexHtml: (html) =>
      html.replaceAll('%SITE_TITLE%', site.siteTitle).replaceAll('%SHORT_TITLE%', site.shortTitle),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.endsWith('/manifest.webmanifest')) return next()
        res.setHeader('Content-Type', 'application/manifest+json')
        res.end(manifest)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest })
    },
  }
}

/** Emits sw.js, which holds the finished page and the names of its files, so the app opens offline. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post', // After index.html has been written.
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (html?.type !== 'asset') this.error('offline: no index.html to save')
      const page = String(html.source)
      // Every browser that has service workers reads woff2, so the older woff copies are left out.
      const files = Object.keys(bundle).filter((name) => /^assets\/.+\.(js|css|woff2|mp3)$/.test(name)).sort()
      const worker = readFileSync(new URL('./src/app/sw.js', import.meta.url), 'utf8')
      const version = createHash('sha256').update(JSON.stringify([page, files, worker])).digest('hex').slice(0, 12)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const SAVED = ${JSON.stringify({ version, page, files })}\n${worker}`,
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), siteIdentity(), offline()],
  // Reachable from the iPad on the home network.
  server: { host: true },
  preview: { host: true },
  // Old iPads may be on iPadOS 14.0. scripts/check-compat.mjs checks the result.
  build: { target: 'safari14', cssTarget: 'safari14' },
  test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'node' },
})
