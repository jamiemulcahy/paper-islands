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

export default defineConfig({
  base: './',
  plugins: [react(), siteIdentity()],
  // Reachable from the iPad on the home network.
  server: { host: true },
  preview: { host: true },
  // Old iPads may be on iPadOS 14.0. scripts/check-compat.mjs checks the result.
  build: { target: 'safari14', cssTarget: 'safari14' },
  test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'node' },
})
