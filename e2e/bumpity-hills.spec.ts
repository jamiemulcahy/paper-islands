import type { Page } from '@playwright/test'
import type { Sim } from '../src/games/bumpity-hills/sim/sim.ts'
import { atRest, expect, pointings, saved, seed, test, timeUp } from './helpers.ts'

interface Probe {
  sim: Sim
  scene: { pads: Record<'go' | 'hop', { x: number; y: number }> }
}
type Watched = Window & { hillsProbe: Probe }

const button = (page: Page, name: string) => page.getByRole('button', { name })
/** The game tells this what it's up to, if it's there when a race begins. */
const watch = (page: Page) => page.addInitScript(() => Object.assign(window, { hillsProbe: {} }))
const her = (page: Page) =>
  page.evaluate(() => {
    const { sim } = (window as unknown as Watched).hillsProbe
    return { x: sim.her.x, vx: sim.her.vx, hops: sim.hops, flips: sim.flips, mode: sim.mode, time: sim.time }
  })
const speed = async (page: Page) => (await her(page)).vx
async function begin(page: Page, name = 'The farm race') {
  await button(page, name).press('Enter')
  await expect(page.locator('[data-race]')).toBeVisible()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
}
/** Where the pads really are, in screen pixels. */
const pads = (page: Page) =>
  page.evaluate(() => {
    const { go, hop } = (window as unknown as Watched).hillsProbe.scene.pads
    return { go, hop }
  })
/** Hurries through the race to its last stretch, as fast as the computer can work it out. */
const hurry = (page: Page) =>
  page.evaluate(() => {
    const { sim } = (window as unknown as Watched).hillsProbe
    for (let i = 0; i < 120 * 300 && sim.mode !== 'finish' && sim.her.x < sim.track.finish - 500; i++) sim.step({ go: true, hop: sim.time % 2 < 0.3 })
  })
/** Raw fingers, in screen pixels: any number, anywhere. An end names the fingers that lift; with none named, they all do. */
async function fingers(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  return (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
}

test('from the start page through a whole race and all the way back', async ({ page, hand }) => {
  test.setTimeout(240_000)
  await watch(page)
  await page.goto('/')
  const press = async (name: string) => {
    await expect(button(page, name)).toBeEnabled()
    await (hand.touch ? button(page, name).tap() : button(page, name).click())
  }
  await press('Bumpity Hills') // It's one of the far ones, so it comes to the front first.
  await atRest(page)
  await press('Bumpity Hills')
  await expect(page).toHaveURL(/#\/play\/bumpity-hills$/)
  await press('The farm race')
  await expect(page.locator('[data-race="farm"]')).toBeVisible()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)

  // The whole race, at its real speed, holding one pad or one key and never once hopping.
  const { go } = await pads(page)
  const touch = hand.touch ? await fingers(page) : null
  if (touch) await touch('touchStart', { ...go, id: 0 })
  else await page.keyboard.down('ArrowRight')
  await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 150_000 })
  if (touch) await touch('touchEnd')
  else await page.keyboard.up('ArrowRight')
  await expect(page.locator('[data-photo]')).toBeVisible()
  await expect(button(page, 'Home')).toHaveCount(1)

  await press('Home')
  await expect(page.locator('[data-photo]')).toHaveCount(1)
  await press('All the worlds')
  await expect(page).toHaveURL(/#\/$/)
  await expect(button(page, 'Christmas Village')).toBeVisible()
})

test.describe('fingers', () => {
  test.skip(({ hasTouch }) => !hasTouch)
  test.beforeEach(async ({ page }) => {
    await watch(page)
    await page.goto('/#/play/bumpity-hills')
    await begin(page)
  })

  test('one thumb drives while the other hops, and hops again for a somersault', async ({ page }) => {
    test.setTimeout(60_000)
    const touch = await fingers(page)
    const pad = await pads(page)
    const [go, hop] = [{ ...pad.go, id: 0 }, { ...pad.hop, id: 1 }]
    await touch('touchStart', go)
    await expect.poll(() => speed(page)).toBeGreaterThan(300)
    // Two quick presses, and again if need be: a slow computer can miss the moment she's in the air.
    await expect(async () => {
      for (let i = 0; i < 2; i++) {
        await touch('touchStart', go, hop)
        await touch('touchEnd', hop)
      }
      expect((await her(page)).flips).toBeGreaterThan(0)
    }).toPass({ intervals: [300], timeout: 20_000 })
    expect((await her(page)).hops).toBeGreaterThan(0)
    expect(await speed(page)).toBeGreaterThan(300)
    await touch('touchEnd')
    await expect.poll(() => speed(page), { timeout: 20_000 }).toBeLessThan(5)
  })

  test('one finger on the hop pad is enough to drive as well', async ({ page }) => {
    const touch = await fingers(page)
    await touch('touchStart', { ...(await pads(page)).hop, id: 0 })
    await expect.poll(() => speed(page)).toBeGreaterThan(200)
    await touch('touchEnd')
  })

  test('a cancelled touch, or the app put away with a finger down, never leaves her driving', async ({ page }) => {
    const touch = await fingers(page)
    const go = { ...(await pads(page)).go, id: 0 }
    for (const stop of [() => touch('touchCancel'), () => page.evaluate(() => void window.dispatchEvent(new Event('blur')))]) {
      await touch('touchStart', go)
      await expect.poll(() => speed(page)).toBeGreaterThan(200)
      await stop()
      await expect.poll(() => speed(page), { timeout: 10_000 }).toBeLessThan(5)
    }
  })
})

test('nobody sets off until she does', async ({ page }) => {
  await watch(page)
  await page.goto('/#/play/bumpity-hills')
  await begin(page)
  const places = () => page.evaluate(() => (window as unknown as Watched).hillsProbe.sim.friends.map((friend) => Math.round(friend.x)))
  const before = await places()
  await page.waitForTimeout(2000)
  expect(await places()).toEqual(before)
  expect((await her(page)).mode).toBe('ready')
})

test('her car, and its paint, are hers for good', async ({ page, hand }) => {
  await page.goto('/#/play/bumpity-hills')
  const boot = page.locator('[data-car="boot"]')
  const touch = () => (hand.touch ? button(page, 'Boot car').tap() : button(page, 'Boot car').click())
  await expect(page.locator('[data-mine]')).toHaveAttribute('data-car', 'roadster')
  const paint = Number(await boot.getAttribute('data-paint'))
  await touch()
  await expect(page.locator('[data-mine]')).toHaveAttribute('data-car', 'boot')
  await expect(boot).toHaveAttribute('data-paint', String(paint)) // The first touch only gets in.
  await touch()
  await expect(boot).not.toHaveAttribute('data-paint', String(paint))
  const painted = (await boot.getAttribute('data-paint')) ?? ''
  await page.reload()
  await expect(page.locator('[data-mine]')).toHaveAttribute('data-car', 'boot')
  await expect(boot).toHaveAttribute('data-paint', painted)
})

test('a flower springs up where she touches the grass', async ({ page, hand }) => {
  await page.goto('/#/play/bumpity-hills')
  await button(page, 'The farm race').waitFor()
  await hand.tap({ x: 800, y: 980 })
  await expect(page.locator('[data-flower]')).toHaveCount(1)
})

for (const [name, id] of [['The farm race', 'farm'], ['The beach race', 'beach'], ['The cake race', 'cakes'], ['The moon race', 'moon']] as const) {
  test(`${name.toLowerCase()} ends in a photo of her own, and can be driven again`, async ({ page }) => {
    test.setTimeout(60_000)
    await watch(page)
    await page.goto('/#/play/bumpity-hills')
    await button(page, 'Teacup car').press('Enter')
    await begin(page, name)
    await hurry(page)
    await page.keyboard.down('ArrowRight')
    await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 25_000 })
    await page.keyboard.up('ArrowRight')
    await expect(button(page, 'Again')).toBeEnabled()
    await button(page, 'Again').click()
    await expect(page.locator('[data-ending]')).toHaveCount(0)
    await expect.poll(async () => (await her(page)).x).toBeLessThan(800)
    await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
    // Leaving part way loses nothing.
    await button(page, 'Home').click()
    await expect(page.locator('[data-photo]')).toHaveCount(1)
    const { photos } = (await saved(page, 'made:bumpity-hills')) as { photos: Record<string, { car: string } | null> }
    expect(photos[id]?.car).toBe('teacup')
  })
}

test('when playtime runs out she finishes her race, and then there is only the way home', async ({ page }) => {
  test.setTimeout(60_000)
  await watch(page)
  await seed(page, { 'setting:playtime': { usedMs: 20 * 60_000 - 3000, lastSeen: Date.now(), asleep: false } })
  await page.goto('/#/play/bumpity-hills')
  await begin(page)
  await page.waitForTimeout(5000)
  await expect(page.locator('[data-race]')).toBeVisible() // Nothing stops her.
  await expect(page.locator('[data-ending]')).toHaveCount(0)
  await hurry(page)
  await page.keyboard.down('ArrowRight')
  await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 25_000 })
  await expect(button(page, 'Again')).toHaveCount(0)
  await expect(button(page, 'Home')).toBeEnabled()
  await button(page, 'Home').click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(button(page, 'Bumpity Hills')).toHaveCount(0) // Asleep.
})

test('while the hills are asleep, even their address leads to the start page', async ({ page }) => {
  await seed(page, timeUp())
  await page.goto('/#/play/bumpity-hills')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.locator('[data-car]')).toHaveCount(0)
})

test('the picture comes back after the app has been away, and the race waited for her', async ({ page }) => {
  await watch(page)
  await page.goto('/#/play/bumpity-hills')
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
  await page.evaluate(() => document.querySelector('canvas')?.getContext('2d')?.clearRect(0, 0, 9999, 9999))
  await set(false)
  await expect.poll(colours).toBeGreaterThan(20)
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => speed(page)).toBeGreaterThan(200)
})

test('shows her what to press if she waits, and stops as soon as she does', async ({ page }) => {
  const pointed = await pointings(page)
  await watch(page)
  await page.goto('/#/play/bumpity-hills')
  await begin(page)
  const before = await pointed()
  await expect.poll(pointed, { timeout: 8000 }).toBeGreaterThan(before)
  await page.keyboard.down('ArrowRight')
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
  await page.goto('/#/play/bumpity-hills')
  await button(page, 'Turn sound off').click()
  await begin(page)
  for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size)
    // The pads move with the screen, and still work.
    await expect.poll(async () => {
      const { hop } = await pads(page)
      return hop.x > size.width - 140 && hop.x < size.width // Both sides: the old place is off a screen that has shrunk.
    }).toBe(true)
    const { go } = await pads(page)
    await page.mouse.move(go.x, go.y)
    await page.mouse.down()
    await expect.poll(() => speed(page)).toBeGreaterThan(200)
    await page.mouse.up()
    await expect.poll(() => speed(page), { timeout: 10_000 }).toBeLessThan(5)
  }
  await hurry(page)
  await page.keyboard.down('ArrowRight')
  await expect(button(page, 'Again')).toBeEnabled({ timeout: 25_000 })
  await button(page, 'Home').click()
  await expect(page.locator('[data-photo]')).toHaveCount(1)
})
