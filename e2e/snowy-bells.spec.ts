import type { Page } from '@playwright/test'
import { expect, pointings, saved, seed, test, timeUp, type Hand, type Spot } from './helpers.ts'

const GAME = '/#/play/snowy-bells'
const BELLS: Spot[] = [140, 339, 528, 706, 874, 1036, 1196, 1356].map((x) => ({ x, y: 300 }))
const CARD = { star: { x: 580, y: 836 }, angel: { x: 800, y: 836 }, sleigh: { x: 1020, y: 836 } }
const ROPE = { x: 1518, y: 560 }
const AGAIN = { x: 695, y: 836 }
const HOME = { x: 905, y: 836 }
const TWINKLE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]
const ENOUGH = 16

const lit = (page: Page) => page.locator('[data-window="lit"]')
const glow = (page: Page) => page.locator('[data-glow]')
const again = (page: Page) => page.getByRole('button', { name: 'Again' })
const rope = (page: Page) => page.getByRole('button', { name: 'Pull the rope' })
async function open(page: Page) {
  await page.goto(GAME)
  await page.getByRole('button', { name: 'Bell 1' }).waitFor()
}
async function play(hand: Hand, bells: readonly number[]) {
  for (const bell of bells) await hand.tap(BELLS[bell] ?? { x: 0, y: 0 })
}
/** Counts the notes actually sent to the speakers: each bell starts one oscillator at its own pitch. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const heard: number[] = []
    Object.assign(window, { heard })
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      heard.push(Math.round(this.frequency.value))
      start.call(this, when)
    }
  })
  return () => page.evaluate(() => (window as unknown as { heard: number[] }).heard)
}

test('a tune from picture card to village', async ({ page, hand }) => {
  await open(page)
  await expect(glow(page)).toHaveCount(0)
  await hand.tap(CARD.star)
  for (const [i, bell] of TWINKLE.entries()) {
    await expect(glow(page)).toHaveAttribute('data-glow', String(bell + 1))
    await play(hand, [bell])
    await expect(lit(page)).toHaveCount(Math.round((25 * (i + 1)) / TWINKLE.length))
  }
  // It plays back by itself, then offers the two choices and waits.
  await expect(glow(page)).toHaveCount(0)
  await expect(again(page)).toHaveAttribute('aria-disabled', 'false', { timeout: 25_000 })
  await expect(lit(page)).toHaveCount(25)
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="snowy-bells"]')).toHaveCount(1)
  expect(await saved(page, 'made:snowy-bells')).toEqual({ bell: 0, tune: 'star' })
  await page.reload()
  await expect(page.locator('[data-keepsake="snowy-bells"]')).toHaveCount(1)
})

test('another bell still rings, and the tune keeps waiting', async ({ page, hand }) => {
  const heard = await listen(page)
  await open(page)
  await hand.tap(CARD.star)
  await play(hand, [0, 0])
  const before = await lit(page).count()
  const notes = (await heard()).length
  await play(hand, [7, 1, 6])
  await expect(glow(page)).toHaveAttribute('data-glow', '5')
  await expect(lit(page)).toHaveCount(before)
  expect((await heard()).slice(notes)).toEqual(expect.arrayContaining([1047, 587, 988]))
  // So does touching the same card twice.
  await hand.tap(CARD.star)
  await hand.tap(CARD.star)
  await expect(glow(page)).toHaveAttribute('data-glow', '5')
})

test('free play ends when she pulls the rope, which waits until she has had a good ring', async ({ page, hand }) => {
  await open(page)
  await hand.tap(ROPE)
  await expect(rope(page)).toHaveAttribute('aria-disabled', 'true')
  await play(hand, Array.from({ length: ENOUGH }, (_, i) => i % 8))
  await expect(rope(page)).toHaveAttribute('aria-disabled', 'false')
  await hand.tap(ROPE)
  await expect(again(page)).toHaveAttribute('aria-disabled', 'false', { timeout: 12_000 })
  await expect(lit(page)).toHaveCount(25)
  expect(await saved(page, 'made:snowy-bells')).toEqual({ bell: 7, tune: null })
  await hand.tap(AGAIN)
  await expect(page.locator('[data-ending]')).toHaveCount(0)
  await expect(lit(page)).toHaveCount(0)
  await expect(rope(page)).toHaveAttribute('aria-disabled', 'true')
})

test('carrying on past the rope, the bells ring themselves down at the next pause', async ({ page, hand }) => {
  test.setTimeout(60_000)
  const pointed = await pointings(page)
  await open(page)
  await play(hand, Array.from({ length: 80 }, (_, i) => i % 8))
  // It waits for her to stop first.
  await expect(rope(page)).toHaveAttribute('aria-disabled', 'false')
  await page.waitForTimeout(1500)
  await expect(rope(page)).toHaveAttribute('aria-disabled', 'false')
  await expect(rope(page)).toHaveAttribute('aria-disabled', 'true', { timeout: 3000 })
  await expect(again(page)).toHaveAttribute('aria-disabled', 'false', { timeout: 12_000 })
  await expect(lit(page)).toHaveCount(25)
  expect(await pointed()).toBeLessThanOrEqual(2) // The cards, then the rope.
})

test('never pausing at all, with playtime already used up, still comes to an end', async ({ page, hand }) => {
  test.setTimeout(60_000)
  await seed(page, timeUp())
  const pointed = await pointings(page)
  await open(page)
  await play(hand, [0, 1, 2, 3, 4])
  await expect(rope(page)).toHaveAttribute('aria-disabled', 'false')
  for (let i = 0; i < 80; i++) {
    await play(hand, [i % 8])
    await page.waitForTimeout(40)
  }
  expect(await pointed()).toBe(1)
  await expect(page.locator('[data-ending]').getByRole('button', { name: 'Home' })).toHaveAttribute('aria-disabled', 'false', { timeout: 12_000 })
  await expect(again(page)).toHaveCount(0)
})

test('fast alternate taps all ring', async ({ page, hand }) => {
  const heard = await listen(page)
  await open(page)
  await play(hand, [0]) // Wakes the sound.
  await page.waitForTimeout(400)
  const before = (await heard()).length
  for (let i = 0; i < 20; i++) await play(hand, [i % 2 ? 5 : 2])
  const notes = (await heard()).slice(before)
  expect(notes.filter((hz) => hz === 659)).toHaveLength(10)
  expect(notes.filter((hz) => hz === 880)).toHaveLength(10)
})

test('two hands can ring at once, but a second finger does nothing anywhere else', async ({ page, hand }) => {
  test.skip(!hand.touch, 'Touch only.')
  const heard = await listen(page)
  await open(page)
  await play(hand, [0]) // Wakes the sound.
  await page.waitForTimeout(400)
  const before = (await heard()).length
  const [left, right] = [{ x: 528, y: 300, id: 1 }, { x: 1036, y: 300, id: 2 }]
  // Overlapping all the way: each hand comes down before the other has lifted.
  for (let i = 0; i < 6; i++) {
    await hand.touches('touchStart', left)
    await hand.touches('touchStart', left, right)
    await hand.touches('touchEnd', left)
    await hand.touches('touchStart', right, left)
    await hand.touches('touchEnd')
  }
  const notes = (await heard()).slice(before)
  expect(notes.filter((hz) => hz === 659)).toHaveLength(12)
  expect(notes.filter((hz) => hz === 880)).toHaveLength(6)
  // One hand on a bell, the other on a picture card.
  await hand.touches('touchStart', left)
  await hand.touches('touchStart', left, { ...CARD.star, id: 2 })
  await hand.touches('touchEnd')
  await expect(glow(page)).toHaveCount(0)
  await hand.tap(CARD.star)
  await expect(glow(page)).toHaveCount(1)
})

test('a new tune can start during the playback, and the old one stops', async ({ page, hand }) => {
  await open(page)
  await hand.tap(CARD.star)
  await play(hand, TWINKLE)
  await page.waitForTimeout(4500) // Well into the playback.
  await play(hand, [2])
  await hand.tap(CARD.angel)
  await expect(glow(page)).toHaveAttribute('data-glow', '8')
  await expect(lit(page)).toHaveCount(0)
  await page.waitForTimeout(12_000) // Past the end of the old playback.
  await expect(page.locator('[data-ending]')).toHaveCount(0)
  await expect(glow(page)).toHaveAttribute('data-glow', '8')
})

test('leaving mid-tune or mid-playback breaks nothing and leaves no sound behind', async ({ page, hand }) => {
  const heard = await listen(page)
  await open(page)
  await hand.tap(CARD.sleigh)
  await play(hand, [2, 2, 2])
  await page.evaluate(() => (window.location.hash = '#/world/christmas'))
  await expect(page.getByRole('button', { name: 'Snowy Bells' })).toBeVisible()
  await expect(page.locator('[data-keepsake="snowy-bells"]')).toHaveCount(0)
  await page.evaluate(() => (window.location.hash = '#/play/snowy-bells'))
  await expect(page.getByRole('button', { name: 'Bell 1' })).toBeVisible()
  await expect(glow(page)).toHaveCount(0)
  await page.waitForTimeout(500) // The curtain.
  await hand.tap(CARD.star)
  await play(hand, TWINKLE)
  await page.waitForTimeout(3500)
  await page.evaluate(() => (window.location.hash = '#/world/christmas'))
  await expect(page.locator('[data-keepsake="snowy-bells"]')).toHaveCount(1)
  await page.waitForTimeout(300)
  const quiet = (await heard()).length
  await page.waitForTimeout(3000)
  expect((await heard()).length).toBe(quiet)
})

test('plays through muted, with reduced motion and storage blocked', async ({ page, hand }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
  })
  const heard = await listen(page)
  await open(page)
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await hand.tap(CARD.star)
  await play(hand, TWINKLE)
  await expect(again(page)).toHaveAttribute('aria-disabled', 'false', { timeout: 25_000 })
  expect(await heard()).toEqual([])
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="snowy-bells"]')).toHaveCount(1)
})

test('playtime running out lets the tune finish, then offers only home', async ({ page, hand }) => {
  await seed(page, { 'setting:playtime': { usedMs: 20 * 60_000 - 1000, lastSeen: Date.now(), asleep: false } })
  await open(page)
  await page.waitForTimeout(6000)
  await hand.tap(CARD.star)
  await play(hand, TWINKLE)
  await expect(page.locator('[data-ending]').getByRole('button', { name: 'Home' })).toHaveAttribute('aria-disabled', 'false', { timeout: 25_000 })
  await expect(again(page)).toHaveCount(0)
})

test('each new thing is shown once, in a pause', async ({ page, hand }) => {
  await page.clock.install()
  await page.goto(GAME)
  await page.clock.runFor(2500)
  const ghost = page.locator('[data-hint-hand]')
  await expect(ghost).toHaveCount(1)
  await play(hand, [0, 1, 2, 3, 4])
  await expect(ghost).toHaveCount(0)
  await page.clock.runFor(2000)
  await play(hand, [5]) // Still ringing: the cards can wait.
  await page.clock.runFor(2000)
  await expect(ghost).toHaveCount(0)
  await page.clock.runFor(700) // A pause. Now the picture cards.
  await expect(ghost).toHaveCount(1)
  await hand.tap(CARD.angel)
  await expect(ghost).toHaveCount(0)
  await page.clock.runFor(1300) // Now the glowing bell.
  await expect(ghost).toHaveCount(1)
  await play(hand, [7])
  await page.clock.runFor(5000)
  await expect(ghost).toHaveCount(0)
})
