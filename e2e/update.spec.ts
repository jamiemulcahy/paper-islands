import type { Page } from '@playwright/test'
import { expect, seed, test, timeUp } from './helpers.ts'

const island = (page: Page) => page.getByRole('button', { name: 'Christmas Village' })
const cottage = (page: Page) => page.getByRole('button', { name: 'Trim the Tree' })
const curtain = (page: Page) => page.locator('.curtain[data-shut]')
const NEW = 'index-NewOne.js'

/** Stands in for the site: a new version is out from the moment `out` is true. */
async function site(page: Page) {
  const state = { out: false, stale: false, loads: 0, checks: 0 }
  let script = ''
  await page.route((url) => url.pathname === '/', async (route) => {
    const loading = route.request().isNavigationRequest()
    if (loading) state.loads++
    else state.checks++
    const answer = await route.fetch()
    const html = await answer.text()
    script = /index-[^"]+\.js/.exec(html)?.[0] ?? ''
    const fresh = state.out && !(loading && state.stale)
    await route.fulfill({ response: answer, body: fresh ? html.replace(script, NEW) : html })
  })
  await page.route(`**/${NEW}`, async (route) => {
    await route.fulfill({ response: await route.fetch({ url: route.request().url().replace(NEW, script) }) })
  })
  return state
}
const version = (page: Page) => page.evaluate(() => document.querySelector('script[type=module]')?.getAttribute('src') ?? '')
/** What the page notices when the iPad is unlocked or the app is opened again. */
const comeBack = (page: Page) => page.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')))
async function release(page: Page, state: { out: boolean }) {
  state.out = true
  const fetched = page.waitForResponse(`**/${NEW}`)
  await comeBack(page)
  await (await fetched).finished()
}

test('an old copy opened from the icon turns into the new one by itself', async ({ page }) => {
  const state = await site(page)
  state.stale = true
  await page.goto('/')
  await island(page).waitFor()
  state.stale = false
  state.out = true
  await comeBack(page)
  await expect.poll(() => version(page).catch(() => '')).toContain(NEW)
  await expect(island(page)).toBeVisible()
  await expect(curtain(page)).toHaveCount(0)
  expect(state.loads).toBe(2)
})

test('never interrupts a game, and arrives behind the curtain on the way out', async ({ page, hand }) => {
  const state = await site(page)
  await page.goto('/#/play/snowy-bells')
  const home = page.getByRole('button', { name: 'Home' })
  await home.waitFor()
  await release(page, state)
  await page.waitForTimeout(2500)
  expect(state.loads).toBe(1)
  await (hand.touch ? home.tap() : home.click())
  await expect.poll(() => version(page).catch(() => '')).toContain(NEW)
  await expect(page).toHaveURL(/#\/world\/christmas$/)
  await expect(cottage(page)).toBeVisible()
  await expect(curtain(page)).toHaveCount(0)
})

test('waits while a grown-up has the settings open', async ({ page }) => {
  const state = await site(page)
  await page.goto('/')
  await page.getByRole('button', { name: /Grown-ups/ }).focus()
  await page.keyboard.down('Enter')
  await page.getByRole('dialog').waitFor()
  await page.keyboard.up('Enter')
  await release(page, state)
  await page.waitForTimeout(6000)
  expect(state.loads).toBe(1)
  await page.getByRole('button', { name: 'Back' }).click()
  await expect.poll(() => state.loads, { timeout: 10_000 }).toBe(2)
})

test('stays asleep through an update', async ({ page }) => {
  const state = await site(page)
  await seed(page, timeUp())
  await page.goto('/')
  await page.getByRole('button', { name: /Grown-ups/ }).waitFor()
  await release(page, state)
  await expect.poll(() => version(page).catch(() => '')).toContain(NEW)
  await expect(curtain(page)).toHaveCount(0)
  await expect(island(page)).toHaveCount(0)
})

test('a reload that brings back the old page is not tried again and again', async ({ page }) => {
  const state = await site(page)
  await page.goto('/')
  await island(page).waitFor()
  state.stale = true
  state.out = true
  await comeBack(page)
  await expect.poll(() => state.loads).toBe(2)
  await island(page).waitFor()
  const before = state.checks
  await comeBack(page)
  await expect.poll(() => state.checks).toBeGreaterThan(before)
  await page.waitForTimeout(2500)
  expect(state.loads).toBe(2)
  await expect(curtain(page)).toHaveCount(0)
})

test('an update that can't be reached after all leaves her playing', async ({ page, hand }) => {
  const state = await site(page)
  await page.goto('/#/world/christmas')
  await cottage(page).waitFor()
  await release(page, state)
  await page.waitForTimeout(300)
  // The site answers, but not with the new version any more.
  state.out = false
  const boat = page.getByRole('button', { name: 'All the worlds' })
  await (hand.touch ? boat.tap() : boat.click())
  await expect(island(page)).toBeVisible()
  await expect(curtain(page)).toHaveCount(0)
  expect(state.loads).toBe(1)
})
