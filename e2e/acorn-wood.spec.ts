import type { Page } from '@playwright/test'
import type { Sim } from '../src/games/acorn-wood/sim/sim.ts'
import type { Controls } from '../src/games/acorn-wood/view/pads.ts'
import type { Scene } from '../src/games/acorn-wood/view/scene.ts'
import { expect, pointings, saved, seed, test, timeUp } from './helpers.ts'

interface Probe {
  sim: Sim
  scene: Scene
  controls: Controls
}
type Watched = Window & { woodProbe: Probe }

const path = (page: Page, name: string) => page.getByRole('button', { name })
const home = (page: Page) => page.getByRole('button', { name: 'Home' })
/** The game tells this what it's up to, if it's there when a walk begins. */
const watch = (page: Page) => page.addInitScript(() => Object.assign(window, { woodProbe: {} }))
const her = (page: Page) =>
  page.evaluate(() => {
    const { sim } = (window as unknown as Watched).woodProbe
    return { x: sim.x, y: sim.y, vx: sim.vx, mode: sim.mode, jumps: sim.jumps, time: sim.time, facing: sim.facing, gliding: sim.gliding }
  })
async function begin(page: Page, name = 'The meadow') {
  await path(page, name).press('Enter')
  await expect(page.locator('[data-wood]')).toBeVisible()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
}
/** Where the pads really are, in screen pixels. */
const pads = (page: Page) =>
  page.evaluate(() => {
    const { left, right, jump } = (window as unknown as Watched).woodProbe.scene.pads
    return { left, right, jump }
  })
/** Hurries through the walk to its last steps, as fast as the computer can work it out. */
const hurry = (page: Page) =>
  page.evaluate(() => {
    const { sim } = (window as unknown as Watched).woodProbe
    for (let i = 0; i < 120 * 300 && sim.mode !== 'plant' && sim.x < sim.path.finish.x - 500; i++) sim.step({ dir: 1, jump: sim.time % 1 < 0.7 })
  })
/** Raw fingers, in screen pixels: any number, anywhere. */
async function fingers(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  return (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
}

test('from the start page to a tree of her own and all the way back', async ({ page, hand }) => {
  test.setTimeout(200_000)
  await watch(page)
  await page.goto('/')
  const press = async (name: string) => {
    const button = page.getByRole('button', { name })
    await expect(button).toBeEnabled()
    await (hand.touch ? button.tap() : button.click())
  }
  await press('Acorn Wood')
  await expect(page).toHaveURL(/#\/play\/acorn-wood$/)
  await press('The meadow')
  await expect(page.locator('[data-wood="meadow"]')).toBeVisible()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)

  // The whole path, at its real speed, with two thumbs or two keys. No looking: only right, and a hop every second.
  const { right, jump } = await pads(page)
  const touch = hand.touch ? await fingers(page) : null
  const run = { ...right, id: 0 }
  if (touch) await touch('touchStart', run)
  else await page.keyboard.down('ArrowRight')
  const ended = page.locator('[data-ending]')
  while ((await her(page)).mode !== 'plant') {
    if (touch) await touch('touchStart', run, { ...jump, id: 1 })
    else await page.keyboard.down('Space')
    await page.waitForTimeout(650)
    if (touch) await touch('touchEnd', run)
    else await page.keyboard.up('Space')
    await page.waitForTimeout(250)
  }
  if (touch) await touch('touchEnd')
  else await page.keyboard.up('ArrowRight')
  await expect(ended).toBeVisible({ timeout: 15_000 })
  await expect(home(page)).toHaveCount(1)

  await press('Home')
  await expect(page.locator('[data-place="meadow"]')).toHaveAttribute('data-trees', '1')
  await press('All the worlds')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('button', { name: 'Christmas Village' })).toBeVisible()
})

test.describe('fingers', () => {
  test.skip(({ hasTouch }) => !hasTouch)
  test.beforeEach(async ({ page }) => {
    await watch(page)
    await page.goto('/#/play/acorn-wood')
    await begin(page)
  })

  test('one thumb runs while the other jumps, and sliding across turns her round', async ({ page }) => {
    const touch = await fingers(page)
    const { left, right, jump } = await pads(page)
    await touch('touchStart', { ...right, id: 0 })
    await expect.poll(async () => (await her(page)).vx).toBeGreaterThan(300)
    await touch('touchStart', { ...right, id: 0 }, { ...jump, id: 1 })
    await expect.poll(async () => (await her(page)).jumps).toBe(1)
    await expect.poll(async () => (await her(page)).gliding).toBe(true)
    expect((await her(page)).vx).toBeGreaterThan(300)
    await touch('touchEnd', { ...right, id: 0 })
    await touch('touchMove', { ...left, id: 0 })
    await expect.poll(async () => (await her(page)).vx).toBeLessThan(-300)
    await touch('touchEnd')
    await expect.poll(async () => (await her(page)).vx).toBe(0)
  })

  test('a cancelled touch, or a finger that slips off the pads, never leaves her running', async ({ page }) => {
    const touch = await fingers(page)
    const { right } = await pads(page)
    await touch('touchStart', { ...right, id: 0 })
    await expect.poll(async () => (await her(page)).vx).toBeGreaterThan(300)
    await touch('touchCancel')
    await expect.poll(async () => (await her(page)).vx).toBe(0)
    await touch('touchStart', { ...right, id: 0 })
    await touch('touchMove', { x: 700, y: 200, id: 0 })
    await expect.poll(async () => (await her(page)).vx).toBeGreaterThan(300)
    await touch('touchEnd')
    await expect.poll(async () => (await her(page)).vx).toBe(0)
    // Nor does the app being put away with a finger still down.
    await touch('touchStart', { ...right, id: 0 })
    await expect.poll(async () => (await her(page)).vx).toBeGreaterThan(300)
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await expect.poll(async () => (await her(page)).vx).toBe(0)
  })
})

test('she follows a finger or the mouse on the wood itself', async ({ page, hand }) => {
  await watch(page)
  await page.goto('/#/play/acorn-wood')
  await begin(page)
  await hand.pickUp({ x: 1200, y: 480 })
  await expect.poll(async () => (await her(page)).vx).toBeGreaterThan(300)
  await hand.letGo()
  await expect.poll(async () => (await her(page)).vx).toBe(0)
})

test('left half way, she carries on from there, and what she found is kept', async ({ page }) => {
  await watch(page)
  await page.goto('/#/play/acorn-wood')
  await begin(page, 'The stream')
  await page.evaluate(() => {
    const { sim } = (window as unknown as Watched).woodProbe
    while (sim.x < 5000 || !sim.grounded) sim.step({ dir: 1, jump: sim.time % 1 < 0.7 })
    sim.events.push({ kind: 'golden', x: sim.x, y: sim.y, n: 1 })
  })
  await expect.poll(async () => ((await saved(page, 'made:acorn-wood')) as { golden: { stream: boolean[] } } | null)?.golden.stream).toEqual([false, true, false])
  await home(page).click()
  await expect(page.locator('[data-place="stream"] [data-golden="found"]')).toHaveCount(1)
  await page.reload()
  await begin(page, 'The stream')
  expect((await her(page)).x).toBeGreaterThan(4500)
  await home(page).click()
  await begin(page, 'The meadow') // Any other path starts at its beginning.
  expect((await her(page)).x).toBeLessThan(600)
})

test('every path ends in planting, and doing it again starts afresh', async ({ page }) => {
  test.setTimeout(90_000)
  await watch(page)
  await page.goto('/#/play/acorn-wood')
  for (const [name, id] of [['The meadow', 'meadow'], ['The treetops', 'treetops'], ['The stream', 'stream']] as const) {
    await begin(page, name)
    await hurry(page)
    await page.keyboard.down('ArrowRight')
    await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 20_000 })
    await page.keyboard.up('ArrowRight')
    if (id === 'meadow') {
      await expect(path(page, 'Again')).toBeEnabled()
      await path(page, 'Again').click()
      await expect(page.locator('[data-ending]')).toHaveCount(0)
      expect((await her(page)).x).toBeLessThan(600)
    } else {
      await expect(home(page)).toBeEnabled()
    }
    await home(page).click()
    await expect(page.locator(`[data-place="${id}"]`)).toHaveAttribute('data-trees', '1')
  }
})

test('when playtime runs out she finishes her path, and then there is only the way home', async ({ page }) => {
  await watch(page)
  await seed(page, { 'setting:playtime': { usedMs: 20 * 60_000 - 3000, lastSeen: Date.now(), asleep: false } })
  await page.goto('/#/play/acorn-wood')
  await begin(page)
  await page.waitForTimeout(5000)
  await expect(page.locator('[data-ending]')).toHaveCount(0) // Nothing stops her.
  await hurry(page)
  await page.keyboard.down('ArrowRight')
  await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 20_000 })
  await expect(path(page, 'Again')).toHaveCount(0)
  await expect(home(page)).toBeEnabled()
  await home(page).click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('button', { name: 'Acorn Wood' })).toHaveCount(0) // Asleep.
})

test('while the wood is asleep, even its address leads to the start page', async ({ page }) => {
  await seed(page, timeUp())
  await page.goto('/#/play/acorn-wood')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.locator('[data-place]')).toHaveCount(0)
})

test('the picture comes back after the app has been away, and the clock did not run on', async ({ page }) => {
  await watch(page)
  await page.goto('/#/play/acorn-wood')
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
  const before = (await her(page)).time
  await page.waitForTimeout(1200)
  expect((await her(page)).time - before).toBeLessThan(0.1)
  // What iPadOS does to pictures it wants the memory of.
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    canvas?.getContext('2d')?.clearRect(0, 0, 9999, 9999)
  })
  await set(false)
  await expect.poll(colours).toBeGreaterThan(20)
  await page.keyboard.down('ArrowRight')
  await expect.poll(async () => (await her(page)).vx).toBeGreaterThan(300)
})

test('shows her what to press if she waits, and stops as soon as she does', async ({ page }) => {
  const pointed = await pointings(page)
  await watch(page)
  await page.goto('/#/play/acorn-wood')
  await begin(page)
  const before = await pointed()
  await expect.poll(pointed, { timeout: 8000 }).toBeGreaterThan(before)
  await page.keyboard.down('ArrowRight')
  await expect(page.locator('[data-hint-hand]')).toHaveCount(0)
})

test('works upright, on a phone, muted, with reduced motion, no voice and no storage', async ({ page }) => {
  test.setTimeout(60_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await watch(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
  })
  await page.goto('/#/play/acorn-wood')
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await begin(page)
  for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size)
    // The pads move with the screen, and still work.
    await expect.poll(async () => {
      const { jump } = await pads(page)
      return jump.x > size.width - 140 && jump.x < size.width // Both sides: the old place is off a screen that has shrunk.
    }).toBe(true)
    const { left, right } = await pads(page)
    for (const [pad, way] of [[right, 1], [left, -1]] as const) {
      await page.mouse.move(pad.x, pad.y)
      await page.mouse.down()
      await expect.poll(async () => Math.sign((await her(page)).vx)).toBe(way)
      await page.mouse.up()
    }
  }
  await hurry(page)
  await page.keyboard.down('ArrowRight')
  await expect(path(page, 'Again')).toBeEnabled({ timeout: 20_000 })
  await home(page).click()
  await expect(page.locator('[data-place="meadow"]')).toHaveAttribute('data-trees', '1')
})
