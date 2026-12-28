// Renders src/art/Icon.tsx to the PNGs in public/, using the installed Chrome. Only needed when the icon changes.
import { chromium } from '@playwright/test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { Icon } = await vite.ssrLoadModule('/src/art/Icon.tsx')
const svg = renderToStaticMarkup(createElement(Icon))
await vite.close()

const browser = await chromium.launch({ channel: 'chrome' })
for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0}</style>${svg}`)
  await page.screenshot({ path: `public/${name}.png` })
  await page.close()
}
await browser.close()
