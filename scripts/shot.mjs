// Takes a screenshot into .shots/ so it can be looked at.
//   PORT=5173 node scripts/shot.mjs <name> [#/play/id] [--size 1024x768] [--wait 800] [--reduced]
// Needs a dev or preview server on PORT.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const args = process.argv.slice(2)
const option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback)
const [name = 'shot', place = '#/'] = args
const [width, height] = option('size', '1024x768').split('x').map(Number)

mkdirSync('.shots', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 1.5,
  reducedMotion: args.includes('--reduced') ? 'reduce' : 'no-preference',
})
page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()))
page.on('pageerror', (e) => console.error('page error:', e.message))
await page.goto(`http://localhost:${process.env.PORT ?? 5173}/${place.startsWith('#') ? place : '#/'}`)
await page.waitForTimeout(Number(option('wait', 800)))
await page.screenshot({ path: `.shots/${name}.png` })
await browser.close()
console.log(`.shots/${name}.png`)
