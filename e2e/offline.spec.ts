import { readdir, readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import { expect, test as base, type Page } from '@playwright/test'

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
}
const OLD = /index-[\w-]+\.js/g
const NEW = 'index-NewOne.js'

/** A real site under a sub-path, as on GitHub Pages, that can publish a new version, break, hang or vanish. */
class Site {
  state: 'up' | 'broken' | 'hanging' = 'up'
  released = false
  missing = ''
  private script = ''
  /** The built site, read once: a request only ever picks one of these. */
  private files = new Map<string, Buffer>()
  private server: Server = createServer((request, response) => {
    const found = this.answer((request.url ?? '').replace(/\?.*/, ''))
    if (this.state === 'hanging') return
    if (this.state === 'broken' || !found) response.writeHead(this.state === 'broken' ? 503 : 404).end('Not now')
    else response.writeHead(200, { 'Content-Type': found.type, 'Cache-Control': 'max-age=600' }).end(found.body)
  })
  get url() {
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}/paper-islands/`
  }
  private answer(path: string) {
    let name = path.replace('/paper-islands/', '') || 'index.html'
    if (this.missing && name.includes(this.missing)) return null
    if (this.released && name.endsWith(NEW)) name = `assets/${this.script}`
    const body = this.files.get(name)
    if (!body) return null
    const type = TYPES[extname(name)] ?? 'text/plain'
    if (name !== 'index.html' && name !== 'sw.js') return { type, body }
    const text = body.toString()
    this.script = text.match(OLD)?.[0] ?? this.script
    // A real build changes the version too.
    return { type, body: this.released ? text.replace(OLD, NEW).replace(/"version":"/, '"version":"new-') : text }
  }
  async read() {
    for (const folder of ['', 'assets/']) {
      for (const entry of await readdir(`dist/${folder}`, { withFileTypes: true })) {
        if (entry.isFile()) this.files.set(folder + entry.name, await readFile(`dist/${folder}${entry.name}`))
      }
    }
  }
  open = () => new Promise<void>((done) => this.server.listen(0, '127.0.0.1', done))
  close = () => new Promise<void>((done) => {
    this.server.close(() => done())
    this.server.closeAllConnections()
  })
}

const test = base.extend<{ site: Site }>({
  // eslint-disable-next-line no-empty-pattern
  site: async ({}, use) => {
    const site = new Site()
    await site.read()
    await site.open()
    await use(site)
    await site.close()
  },
})
test.use({ serviceWorkers: 'allow' })

const island = (page: Page) => page.getByRole('button', { name: 'Christmas Village' })
const version = (page: Page) => page.evaluate(() => document.querySelector('script[type=module]')?.getAttribute('src') ?? '')
const copies = (page: Page) => page.evaluate(() => caches.keys())
/** Until the whole app is on the device. */
async function savedWhole(page: Page) {
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state)).toBe('activated')
}

test('opens and plays with no connection, however it is opened', async ({ page, context, site }) => {
  await page.goto(site.url)
  await island(page).waitFor()
  await savedWhole(page)
  // Nothing may lean on the browser's own short-lived copies.
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.clearBrowserCache')
  await page.close()
  const url = site.url
  await site.close()

  const problems: string[] = []
  const again = await context.newPage()
  again.on('pageerror', (error) => problems.push(error.message))
  await again.goto(url)
  await expect(island(again)).toBeVisible()
  expect(await again.evaluate(async () => (await document.fonts.load('700 20px Andika')).length)).toBeGreaterThan(0)
  // Pip's voice comes too.
  expect(await again.evaluate(async () => (await (await caches.open((await caches.keys())[0] ?? '')).keys()).filter(({ url }) => url.endsWith('.mp3')).length)).toBeGreaterThan(90)
  await again.goto(`${url}#/play/snowy-bells`)
  await again.reload()
  await expect(again.getByRole('button', { name: 'Home' })).toBeVisible()
  // It asks about updates, gets no answer, and carries on.
  await again.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')))
  await again.waitForTimeout(500)
  await expect(again.getByRole('button', { name: 'Home' })).toBeVisible()
  expect(problems).toEqual([])
  await site.open()
})

test('a new version still arrives by itself, and then that one works offline', async ({ page, context, site }) => {
  await page.goto(site.url)
  await island(page).waitFor()
  await savedWhole(page)
  const [before] = await copies(page)
  await page.evaluate(() => caches.open('someone-elses'))
  site.released = true
  await page.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')))
  await expect.poll(() => version(page).catch(() => ''), { timeout: 15_000 }).toContain(NEW)
  // The old copy goes, and nothing else at this address does.
  await expect.poll(async () => (await copies(page).catch(() => [])).filter((name) => name !== before && name !== 'someone-elses')).toHaveLength(1)
  await expect.poll(() => copies(page)).toHaveLength(2)
  expect(await copies(page)).not.toContain(before)
  await context.setOffline(true)
  await page.reload()
  await expect(island(page)).toBeVisible()
  expect(await version(page)).toContain(NEW)
})

test('a new version that only half arrives leaves the saved one working', async ({ page, context, site }) => {
  await page.goto(site.url)
  await island(page).waitFor()
  await savedWhole(page)
  site.released = true
  site.missing = NEW
  const failed = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    const found = new Promise<string>((resolve) => registration?.addEventListener('updatefound', () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => resolve(worker.state))
    }))
    await registration?.update().catch(() => undefined)
    return found
  })
  expect(failed).toBe('redundant')
  await context.setOffline(true)
  await page.reload()
  await expect(island(page)).toBeVisible()
  expect(await version(page)).not.toContain(NEW)
})

for (const state of ['broken', 'hanging'] as const) {
  test(`opens the saved copy when the site is ${state}`, async ({ page, site }) => {
    await page.goto(site.url)
    await island(page).waitFor()
    await savedWhole(page)
    site.state = state
    await page.reload()
    await expect(island(page)).toBeVisible({ timeout: 8000 })
  })
}
