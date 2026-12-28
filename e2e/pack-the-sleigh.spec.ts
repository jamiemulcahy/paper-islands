import type { Page } from '@playwright/test'
import { allPacked, makeLoad, type Level } from '../src/games/pack-the-sleigh/logic.ts'
import { expect, saved, seed, test, type Hand, type Spot } from './helpers.ts'

const GAME = '/#/play/pack-the-sleigh'
const REINDEER = { x: 1404, y: 500 }
const AGAIN = { x: 665, y: 800 }
const HOME = { x: 935, y: 800 }

interface Draft {
  number: number
  levels: Level[]
  packed: Record<string, string>
  misses: number
}
const made = async (page: Page) => (await saved(page, 'made:pack-the-sleigh')) as { draft: Draft | null; finished: object | null } | null
const draft = async (page: Page) => (await made(page))?.draft
const held = (page: Page) => page.locator('[data-held]')
const gliding = (page: Page) => page.waitForTimeout(650)

async function open(page: Page) {
  await page.goto(GAME)
  await page.locator('[data-piece]').first().waitFor()
}
/** The presents of a load, each with a space it fits. */
const plan = (index: number, level: Level = 0, round = 0) => allPacked(makeLoad(round, index, level)).map(({ present, slot }) => ({ id: present.id, from: present.home as Spot, to: { x: slot.x, y: slot.y }, slot: slot.id }))
const first = (index: number, level: Level = 0) => {
  const [a, b, c] = plan(index, level)
  if (!a || !b || !c) throw new Error('expected three presents')
  return [a, b, c] as const
}
const present = (page: Page, id: string) => page.locator(`[data-piece="${id}"]`)

async function pack(page: Page, hand: Hand, moves: ReturnType<typeof plan>, how: 'drag' | 'tap' = 'drag') {
  await present(page, moves[0]?.id ?? '').waitFor({ timeout: 5000 })
  for (const { from, to } of moves) {
    // A little off, as she would be.
    const at = { x: to.x + 40, y: to.y - 35 }
    if (how === 'drag') await hand.drag(from, at)
    else {
      await hand.tap(from)
      await expect(page.locator('[data-held="carry"]')).toHaveCount(1)
      await hand.tap(at)
    }
    await expect(held(page)).toHaveCount(0)
  }
}
async function packEverything(page: Page, hand: Hand) {
  await pack(page, hand, plan(0))
  await pack(page, hand, plan(1), 'tap')
  await pack(page, hand, plan(2, 1))
  await expect(page.getByRole('button', { name: 'Sleigh' })).toBeAttached({ timeout: 5000 })
}
const ready = { number: 0, levels: [0, 0, 1], packed: Object.fromEntries(plan(2, 1).map(({ id, slot }) => [id, slot])), misses: 0, ease: 1 }
const ending = (page: Page) => expect(page.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-disabled', 'false', { timeout: 14_000 })

test('three loads, then away over the hills and into the village', async ({ page, hand }) => {
  await open(page)
  await packEverything(page, hand)
  // Nothing sets off by itself.
  await page.waitForTimeout(1500)
  await expect(page.locator('[data-ending]')).toHaveCount(0)
  await hand.tap(REINDEER)
  await ending(page)
  expect(await made(page)).toEqual({ draft: null, finished: { number: 0, levels: [0, 0, 1] } })
  expect(await saved(page, 'setting:pack-the-sleigh')).toEqual({ round: 1, ease: 1.5 })
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="pack-the-sleigh"]')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('[data-keepsake="pack-the-sleigh"]')).toHaveCount(1)
})

test('again brings an empty sleigh and different presents, and keeps the last one', async ({ page, hand }) => {
  await seed(page, { 'made:pack-the-sleigh': { draft: ready, finished: null } })
  await page.goto(GAME)
  await hand.tap({ x: 800, y: 480 }) // The sleigh itself works as well as the reindeer.
  await ending(page)
  await hand.tap(AGAIN)
  await expect(page.locator('[data-piece^="1-0-"]')).toHaveCount(3)
  await expect(page.locator('[data-ending]')).toHaveCount(0)
  const [move] = plan(0, 1, 1)
  await gliding(page)
  if (move) await hand.drag(move.from, move.to)
  expect(await made(page)).toMatchObject({ draft: { number: 1, packed: { [move?.id ?? '']: move?.slot } }, finished: { number: 0 } })
})

test('the wrong space, and odd places, send it softly back', async ({ page, hand }) => {
  await open(page)
  const [one, two] = first(0)
  const before = await present(page, one.id).boundingBox()
  for (const odd of [two.to, { x: 800, y: 60 }, { x: 1404, y: 480 }, { x: 60, y: 980 }, { x: 760, y: 860 }]) {
    await hand.drag(one.from, odd)
    await gliding(page)
    const after = await present(page, one.id).boundingBox()
    expect(after?.x).toBeCloseTo(before?.x ?? 0, 0)
    expect(after?.y).toBeCloseTo(before?.y ?? 0, 0)
  }
  expect(await draft(page)).toMatchObject({ packed: {}, misses: 1 })
  await hand.drag(one.from, one.to)
  expect((await draft(page))?.packed).toEqual({ [one.id]: one.slot })
})

test('a small present rests loosely in a bigger space, and makes way', async ({ page, hand }) => {
  // Three stars, three sizes.
  const load = makeLoad(1, 1, 2)
  const [small, big] = [...load.presents].sort((a, b) => a.size - b.size).filter((_, i) => i !== 1)
  const places = plan(1, 2, 1)
  const [mine, theirs] = [places.find(({ id }) => id === small?.id), places.find(({ id }) => id === big?.id)]
  if (!mine || !theirs) throw new Error('expected two sizes')
  await seed(page, { 'made:pack-the-sleigh': { draft: { number: 1, levels: [0, 2], packed: {}, misses: 0, ease: 1 }, finished: null } })
  await open(page)
  await gliding(page)
  await hand.drag(mine.from, theirs.to)
  await gliding(page)
  expect(await draft(page)).toMatchObject({ packed: {}, loose: { [mine.id]: theirs.slot }, misses: 0 })
  // Still there after a visit elsewhere.
  await page.reload()
  await present(page, mine.id).waitFor()
  await gliding(page)
  await hand.drag(theirs.from, theirs.to)
  expect(await draft(page)).toMatchObject({ packed: { [theirs.id]: theirs.slot }, loose: {}, misses: 0 })
  await gliding(page)
  // The small one is back on the blanket, ready to go home.
  await hand.drag(mine.from, mine.to)
  expect((await draft(page))?.packed).toEqual({ [theirs.id]: theirs.slot, [mine.id]: mine.slot })
})

test('every open space lights up the same way, fitting or not', async ({ page, hand }) => {
  await open(page)
  const [one, two, three] = first(0)
  const lit = page.locator('[data-lit]')
  await hand.pickUp(one.from)
  let at = one.from
  const fills: (string | null)[] = []
  for (const space of [one, two, three]) {
    await hand.moveTo(at, space.to)
    at = space.to
    await expect(lit).toHaveAttribute('data-lit', space.slot)
    fills.push(await lit.getAttribute('fill'))
  }
  expect(new Set(fills).size).toBe(1)
  await hand.letGo() // Not its space: it drifts back and the light goes out.
  await expect(lit).toHaveCount(0)
  expect((await draft(page))?.packed).toEqual({})
})

test('two halves share a space, whichever way round they go', async ({ page, hand }) => {
  await seed(page, { 'made:pack-the-sleigh': { draft: { ...ready, packed: {} }, finished: null } })
  await open(page)
  await gliding(page)
  const halves = plan(2, 1).filter(({ slot }) => /[ab]$/.test(slot))
  const [one, two] = halves
  if (!one || !two) throw new Error('expected two halves')
  await hand.drag(one.from, two.to)
  await hand.drag(two.from, two.to) // Right on top of the first: it takes the other side.
  expect((await draft(page))?.packed).toEqual({ [one.id]: two.slot, [two.id]: one.slot })
})

test('a packed present stays put, even while another is being carried', async ({ page, hand }) => {
  await open(page)
  const [one, two] = first(0)
  await hand.drag(one.from, one.to)
  await gliding(page)
  await hand.tap(two.from)
  await expect(page.locator('[data-held="carry"]')).toHaveAttribute('data-piece', two.id)
  // The second tap lands on the packed one. It isn't picked up instead: `disabled` means it in core.
  await hand.tap(one.to)
  await expect(held(page)).toHaveCount(0)
  await hand.drag(one.to, one.from)
  expect((await draft(page))?.packed).toEqual({ [one.id]: one.slot })
})

test('fast tapping everywhere breaks nothing', async ({ page, hand }) => {
  test.setTimeout(60_000)
  await open(page)
  const spots = [...plan(0).flatMap(({ from, to }) => [from, to]), REINDEER, { x: 168, y: 820 }, { x: 800, y: 120 }]
  for (let i = 0; i < 90; i++) await hand.tap(spots[(i * 5) % spots.length] ?? REINDEER)
  await page.waitForTimeout(2500)
  const now = await draft(page)
  expect(now?.levels.length).toBeGreaterThanOrEqual(1)
  // Still playable from wherever that got to.
  await page.reload()
  await expect(page.getByRole('button', { name: 'Reindeer' })).toBeAttached()
})

test('tapping the reindeer over and over sends the sleigh off once', async ({ page, hand }) => {
  await seed(page, { 'made:pack-the-sleigh': { draft: ready, finished: null } })
  await page.goto(GAME)
  for (let i = 0; i < 8; i++) await hand.tap(REINDEER)
  await ending(page)
  expect(await saved(page, 'setting:pack-the-sleigh')).toMatchObject({ round: 1 })
})

test('leaving at any moment and coming back carries on', async ({ page, hand }) => {
  const leave = async () => {
    await page.evaluate(() => (window.location.hash = '#/world/christmas'))
    await expect(page.getByRole('button', { name: 'Pack the Sleigh' })).toBeVisible()
  }
  const back = async () => {
    await page.evaluate(() => (window.location.hash = '#/play/pack-the-sleigh'))
    await expect(page.getByRole('button', { name: 'Reindeer' })).toBeAttached()
    await gliding(page)
  }
  await open(page)
  const [one, two, three] = first(0)
  await hand.drag(one.from, one.to)
  await hand.tap(two.from) // In hand.
  await leave()
  await back()
  expect((await draft(page))?.packed).toEqual({ [one.id]: one.slot })
  await hand.drag(two.from, two.to)
  await hand.drag(three.from, three.to)
  await leave() // Just as the load fills.
  await back()
  await expect(page.locator('[data-piece^="0-1-"]')).toHaveCount(3)
  await pack(page, hand, plan(1))
  await pack(page, hand, plan(2, 1))
  await expect(page.getByRole('button', { name: 'Sleigh' })).toBeAttached({ timeout: 5000 })
  await leave() // All packed, not sent.
  await back()
  await hand.tap(REINDEER)
  await page.waitForTimeout(700)
  await leave() // Halfway up the hill.
  await expect(page.locator('[data-keepsake="pack-the-sleigh"]')).toHaveCount(1)
  await page.waitForTimeout(6000) // Long enough for any stray timer to show itself.
  await expect(page.getByRole('button', { name: 'Pack the Sleigh' })).toBeVisible()
})

test('a touch the iPad takes away puts the present back', async ({ page, hand }) => {
  test.skip(!hand.touch, 'Touch only.')
  await open(page)
  const [one] = first(0)
  await hand.pickUp(one.from)
  await hand.moveTo(one.from, one.to)
  await hand.touches('touchCancel')
  await expect(held(page)).toHaveCount(0)
  expect((await draft(page))?.packed ?? {}).toEqual({})
})

test('plays through muted, with reduced motion, no voice and no storage', async ({ page, hand }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
  })
  await open(page)
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await packEverything(page, hand)
  await hand.tap(REINDEER)
  await ending(page)
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="pack-the-sleigh"]')).toHaveCount(1)
})

test('when playtime is up the round still finishes, then only home is offered', async ({ page, hand }) => {
  await seed(page, { 'made:pack-the-sleigh': { draft: ready, finished: null }, 'setting:playtime': { usedMs: 20 * 60_000 - 500, lastSeen: Date.now(), asleep: false } })
  await page.goto(GAME)
  await page.waitForTimeout(6000)
  await hand.tap(REINDEER)
  await ending(page)
  await expect(page.getByRole('button', { name: 'Again' })).toHaveCount(0)
})

test('nonsense in storage starts a fresh sleigh', async ({ page }) => {
  await seed(page, { 'made:pack-the-sleigh': { draft: { number: 0, levels: [0, 7], packed: 'x' }, finished: 3 }, 'setting:pack-the-sleigh': 'x' })
  await open(page)
  await expect(page.locator('[data-piece^="0-0-"]')).toHaveCount(3)
})

test('there is only ever one sleigh in the village', async ({ page }) => {
  await page.goto('/#/world/christmas')
  await expect(page.locator('[data-inside="sleigh"]')).toHaveCount(1)
  await seed(page, { 'made:pack-the-sleigh': { draft: null, finished: { number: 0, levels: [0, 0, 1] } } })
  await page.reload()
  await expect(page.locator('[data-keepsake="pack-the-sleigh"]')).toHaveCount(1)
  await expect(page.locator('[data-inside="sleigh"]')).toHaveCount(0)
})
