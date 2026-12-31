import type { Page } from '@playwright/test'
import type { Sim } from '../src/games/dragon-skies/sim/sim.ts'
import { expect, pointings, saved, seed, test, timeUp } from './helpers.ts'

interface Probe {
  sim: Sim
  scene: { pads: Record<'wing' | 'flame', { x: number; y: number }> }
}
type Watched = Window & { skiesProbe: Probe }

const button = (page: Page, name: string) => page.getByRole('button', { name })
/** The game tells this what it's up to, if it's there when a flight begins. */
const watch = (page: Page) => page.addInitScript(() => Object.assign(window, { skiesProbe: {} }))
const toast = (page: Page) =>
  page.evaluate(() => {
    const { sim } = (window as unknown as Watched).skiesProbe
    return { x: sim.x, up: sim.up, vx: sim.vx, breath: sim.breath, mode: sim.mode, time: sim.time, start: sim.flight.start, panes: [...sim.panes] }
  })
const speed = async (page: Page) => (await toast(page)).vx
const up = async (page: Page) => (await toast(page)).up
async function begin(page: Page, name = 'The lantern valley') {
  await button(page, name).press('Enter')
  await expect(page.locator('[data-flight]')).toBeVisible()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
}
/** Where the pads really are, in screen pixels. */
const pads = (page: Page) =>
  page.evaluate(() => {
    const { wing, flame } = (window as unknown as Watched).skiesProbe.scene.pads
    return { wing, flame }
  })
/** Hurries to where the great lantern comes into sight, as fast as the computer can work it out. */
const hurry = (page: Page) =>
  page.evaluate(() => {
    const { sim } = (window as unknown as Watched).skiesProbe
    for (let i = 0; i < 120 * 300 && (sim.mode === 'ready' || sim.mode === 'fly'); i++) sim.step({ wing: sim.time % 1.4 < 0.7, flame: sim.time % 2 < 0.5 })
  })
const waiting = (page: Page) => expect.poll(async () => (await toast(page)).mode, { timeout: 20_000 }).toBe('wait')
/** Raw fingers, in screen pixels: any number, anywhere. An end names the fingers that lift; with none named, they all do. */
async function fingers(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  return (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
}

test('from the start page through a whole flight and all the way back', async ({ page, hand }) => {
  test.setTimeout(260_000)
  await watch(page)
  await page.goto('/')
  const press = async (name: string) => {
    await expect(button(page, name)).toBeEnabled()
    await (hand.touch ? button(page, name).tap() : button(page, name).click())
  }
  await press('Dragon Skies')
  await expect(page).toHaveURL(/#\/play\/dragon-skies$/)
  await press('The lantern valley')
  await expect(page.locator('[data-flight="valley"]')).toBeVisible()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)

  // The whole flight, at its real speed, holding one pad or one key and never once puffing. Toast sneezes at the end.
  const { wing } = await pads(page)
  const touch = hand.touch ? await fingers(page) : null
  if (touch) await touch('touchStart', { ...wing, id: 0 })
  else await page.keyboard.down('ArrowUp')
  await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 200_000 })
  if (touch) await touch('touchEnd')
  else await page.keyboard.up('ArrowUp')
  await expect(button(page, 'Home')).toHaveCount(1)
  await press('Home')
  await expect(page.locator('[data-lamp]')).toHaveCount(1)
  await press('All the worlds')
  await expect(page).toHaveURL(/#\/$/)
  await expect(button(page, 'Christmas Village')).toBeVisible()
})

test.describe('fingers', () => {
  test.skip(({ hasTouch }) => !hasTouch)
  test.beforeEach(async ({ page }) => {
    await watch(page)
    await page.goto('/#/play/dragon-skies')
    await begin(page)
  })

  test('one thumb flies while the other puffs', async ({ page }) => {
    const touch = await fingers(page)
    const pad = await pads(page)
    const [wing, flame] = [{ ...pad.wing, id: 0 }, { ...pad.flame, id: 1 }]
    await touch('touchStart', wing)
    await expect.poll(() => up(page)).toBeGreaterThan(200)
    await touch('touchStart', wing, flame)
    await expect.poll(async () => (await toast(page)).breath).toBeGreaterThan(0.8)
    await touch('touchEnd', flame)
    await expect.poll(async () => (await toast(page)).breath).toBeLessThan(0.1)
    expect(await up(page)).toBeGreaterThan(200) // Still climbing with the other.
    await touch('touchEnd')
    await expect.poll(() => up(page), { timeout: 10_000 }).toBeLessThan(80)
  })

  test('a cancelled touch, or the app put away with a finger down, never leaves her flying', async ({ page }) => {
    const touch = await fingers(page)
    const wing = { ...(await pads(page)).wing, id: 0 }
    for (const stop of [() => touch('touchCancel'), () => page.evaluate(() => void window.dispatchEvent(new Event('blur')))]) {
      await touch('touchStart', wing)
      await expect.poll(() => up(page)).toBeGreaterThan(200)
      await stop()
      await expect.poll(() => speed(page), { timeout: 15_000 }).toBe(0)
    }
  })
})

test('nothing sets off until she does', async ({ page }) => {
  await watch(page)
  await page.goto('/#/play/dragon-skies')
  await begin(page)
  await page.waitForTimeout(2000)
  const { mode, x, start } = await toast(page)
  expect([mode, x]).toEqual(['ready', start])
})

test('Toast’s colours are hers for good, and a lantern rises where she touches the hills', async ({ page, hand }) => {
  await page.goto('/#/play/dragon-skies')
  const coat = page.locator('[data-coat]')
  await expect(coat).toHaveAttribute('data-coat', '0')
  await hand.tap({ x: 800, y: 760 })
  await expect(coat).toHaveAttribute('data-coat', '1')
  await page.reload()
  await expect(coat).toHaveAttribute('data-coat', '1')
  await hand.tap({ x: 300, y: 850 })
  await expect(page.locator('[data-lantern]')).toHaveCount(1)
  await expect(page.locator('[data-lantern]')).toHaveCount(0, { timeout: 8000 })
})

for (const [name, id] of [['The lantern valley', 'valley'], ['The frosty peaks', 'peaks'], ['Above the clouds', 'stars']] as const) {
  test(`${name.toLowerCase()} ends with one tap to light a lantern of her own, and can be flown again`, async ({ page }) => {
    test.setTimeout(60_000)
    await watch(page)
    await page.goto('/#/play/dragon-skies')
    await begin(page, name)
    await hurry(page)
    await waiting(page)
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => (await toast(page)).mode).toBe('lit')
    const { panes } = await toast(page)
    await expect(button(page, 'Again')).toBeEnabled({ timeout: 15_000 })
    await button(page, 'Again').click()
    await expect(page.locator('[data-ending]')).toHaveCount(0)
    await expect.poll(async () => (await toast(page)).mode).toBe('ready')
    await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
    // Leaving part way loses nothing.
    await button(page, 'Home').click()
    await expect(page.locator(`[data-lamp="${id}"]`)).toHaveCount(1)
    const { lamps } = (await saved(page, 'made:dragon-skies')) as { lamps: Record<string, number[] | null> }
    expect(lamps[id]).toEqual(panes)
  })
}

test('when playtime runs out she finishes her flight, and then there is only the way home', async ({ page }) => {
  test.setTimeout(60_000)
  await watch(page)
  await seed(page, { 'setting:playtime': { usedMs: 20 * 60_000 - 3000, lastSeen: Date.now(), asleep: false } })
  await page.goto('/#/play/dragon-skies')
  await begin(page)
  await page.waitForTimeout(5000)
  await expect(page.locator('[data-flight]')).toBeVisible() // Nothing stops her.
  await expect(page.locator('[data-ending]')).toHaveCount(0)
  await hurry(page)
  await waiting(page)
  await page.keyboard.press(' ')
  await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 15_000 })
  await expect(button(page, 'Again')).toHaveCount(0)
  await expect(button(page, 'Home')).toBeEnabled()
  await button(page, 'Home').click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(button(page, 'Dragon Skies')).toHaveCount(0) // Asleep.
})

test('while the skies are asleep, even their address leads to the start page', async ({ page }) => {
  await seed(page, timeUp())
  await page.goto('/#/play/dragon-skies')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.locator('[data-coat]')).toHaveCount(0)
})

test('the picture comes back after the app has been away, and the flight waited for her', async ({ page }) => {
  await watch(page)
  await page.goto('/#/play/dragon-skies')
  await begin(page)
  const set = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  /** How many different colours a row of the picture has: one if it's blank. */
  const colours = () =>
    page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      const data = canvas?.getContext('2d')?.getImageData(0, Math.round(canvas.height * 0.6), canvas.width, 1).data ?? []
      const seen = new Set<string>()
      for (let i = 0; i < data.length; i += 4) seen.add(`${data[i]},${data[i + 1]},${data[i + 2]}`)
      return seen.size
    })
  await set(true)
  const before = (await toast(page)).time
  await page.waitForTimeout(1200)
  expect((await toast(page)).time - before).toBeLessThan(0.1)
  // What iPadOS does to pictures it wants the memory of.
  await page.evaluate(() => document.querySelector('canvas')?.getContext('2d')?.clearRect(0, 0, 9999, 9999))
  await set(false)
  await expect.poll(colours).toBeGreaterThan(20)
  await page.keyboard.down('ArrowUp')
  await expect.poll(() => speed(page)).toBeGreaterThan(200)
})

test('shows her what to press if she waits, and stops as soon as she does', async ({ page }) => {
  const pointed = await pointings(page)
  await watch(page)
  await page.goto('/#/play/dragon-skies')
  await begin(page)
  const before = await pointed()
  await expect.poll(pointed, { timeout: 8000 }).toBeGreaterThan(before)
  await page.keyboard.down('ArrowUp')
  await expect(page.locator('[data-hint-hand]')).toHaveCount(0)
})

test('works upright, on a phone, muted, with reduced motion, no voice and no storage', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await watch(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'AudioContext', { value: undefined })
  })
  await page.goto('/#/play/dragon-skies')
  await button(page, 'Turn sound off').click()
  await begin(page)
  for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size)
    // The pads move with the screen, and still work.
    await expect.poll(async () => {
      const { flame } = await pads(page)
      return flame.x > size.width - 140 && flame.x < size.width // Both sides: the old place is off a screen that has shrunk.
    }).toBe(true)
    const { wing } = await pads(page)
    await page.mouse.move(wing.x, wing.y)
    await page.mouse.down()
    await expect.poll(() => up(page)).toBeGreaterThan(200)
    await page.mouse.up()
    await expect.poll(() => up(page), { timeout: 10_000 }).toBeLessThan(80)
  }
  await hurry(page)
  await waiting(page)
  await page.keyboard.press('ArrowRight')
  await expect(button(page, 'Again')).toBeEnabled({ timeout: 15_000 })
  await button(page, 'Home').click()
  await expect(page.locator('[data-lamp]')).toHaveCount(1)
})
