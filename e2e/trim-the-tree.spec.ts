import type { Page } from '@playwright/test'
import { expect, pointings, saved, seed, test, timeUp, type Hand, type Spot } from './helpers.ts'

const GAME = '/#/play/trim-the-tree'
const PEG = { bauble: { x: 1140, y: 258 }, star: { x: 1302, y: 258 }, mitten: { x: 1302, y: 468 }, heart: { x: 1302, y: 678 }, bell: { x: 1464, y: 678 } }
const SWITCH = { x: 230, y: 664 }
const AGAIN = { x: 1175, y: 520 }
const HOME = { x: 1445, y: 520 }

const draft = async (page: Page) => ((await saved(page, 'made:trim-the-tree')) as { draft: { kind: string; x: number; y: number }[] } | null)?.draft ?? []
async function open(page: Page) {
  await page.goto(GAME)
  await page.locator('[data-piece]').first().waitFor()
}
const settle = (page: Page) => page.waitForTimeout(650)

test('from bare tree to village, dragging and tapping', async ({ page, hand }) => {
  await open(page)
  // The box is there, shut. Touching it does nothing but show what comes first.
  await expect(page.getByRole('button', { name: 'Light switch, not ready yet' })).toBeVisible()
  await hand.tap(SWITCH)
  await expect(page.getByRole('button', { name: 'Switch on the lights' })).toHaveCount(0)

  await hand.drag(PEG.bauble, { x: 640, y: 600 })
  // Tap to pick up, tap to put down.
  await hand.tap(PEG.mitten)
  await expect(page.locator('[data-held="carry"]')).toHaveCount(1)
  await hand.tap({ x: 820, y: 640 })
  await expect(page.locator('[data-held]')).toHaveCount(0)
  await hand.drag(PEG.star, { x: 740, y: 120 })
  expect(await draft(page)).toEqual([
    expect.objectContaining({ kind: 'bauble', x: 640, y: 600 }),
    expect.objectContaining({ kind: 'mitten', x: 820, y: 640 }),
    expect.objectContaining({ kind: 'star', x: 720, y: 84 }),
  ])
  await expect(page.locator('[data-piece]')).toHaveCount(12)

  await settle(page)
  await hand.tap(SWITCH)
  await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 9000 })
  await expect(page.getByRole('button', { name: 'Again' })).toHaveAttribute('aria-disabled', 'false')
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(1)
})

/** Twenty-four places on the tree, clear of each other. */
const PLACES = [[720, 250], [665, 330], [775, 330], [630, 420], [720, 420], [810, 420], [590, 510], [680, 510], [770, 510], [860, 510], [560, 600], [650, 600], [740, 600], [830, 600], [900, 610], [530, 690], [620, 690], [710, 690], [800, 690], [890, 690], [500, 780], [600, 780], [720, 780], [840, 780]].map(([x = 0, y = 0]) => ({ x, y }))
async function hangNext(page: Page, hand: Hand, place: Spot) {
  const peg = page.locator('[data-piece]')
  const all = await peg.evaluateAll((pieces) => pieces.map((piece) => piece.querySelector(':scope > circle')?.getBoundingClientRect()).map((box) => (box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : { x: 0, y: 0 })))
  const from = all.filter(({ x }) => x > hand.screen({ x: 1060, y: 0 }).x)[0]
  if (!from) throw new Error('nothing left on the board')
  const origin = hand.screen({ x: 0, y: 0 })
  const unit = hand.screen({ x: 1, y: 0 }).x - origin.x
  await hand.drag({ x: (from.x - origin.x) / unit, y: (from.y - origin.y) / unit }, place)
}

test('hanging without a pause fills the tree, empties the board and leaves only the lights', async ({ page, hand }) => {
  test.setTimeout(60_000)
  const pointed = await pointings(page)
  await open(page)
  for (const [i, place] of PLACES.entries()) {
    if (i === 14) expect(await pointed()).toBe(0)
    await hangNext(page, hand, place)
    await page.waitForTimeout(250)
  }
  // Pointed out once, while she was still busy.
  expect(await pointed()).toBe(1)
  expect(await draft(page)).toHaveLength(24)
  await expect(page.locator('[data-piece]')).toHaveCount(24)
  // They can still be moved about.
  await settle(page)
  await hand.drag({ x: 720, y: 250 }, { x: 740, y: 190 })
  expect(await draft(page)).toHaveLength(24)
  await settle(page)
  await hand.tap(SWITCH)
  await expect(page.locator('[data-ending]')).toBeVisible({ timeout: 9000 })
})

test('with playtime already used up, the lights are pointed out as soon as they can be', async ({ page, hand }) => {
  await seed(page, timeUp())
  const pointed = await pointings(page)
  await open(page)
  for (const place of PLACES.slice(0, 3)) await hangNext(page, hand, place)
  for (const place of PLACES.slice(3, 11)) {
    await hangNext(page, hand, place)
    await page.waitForTimeout(250)
  }
  expect(await pointed()).toBe(1)
  await settle(page)
  await hand.tap(SWITCH)
  await expect(page.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
  await expect(page.getByRole('button', { name: 'Again' })).toHaveCount(0)
})

test('the piece under her finger is never moved in the page, only a copy on top', async ({ page, hand }) => {
  await open(page)
  await page.evaluate(() => {
    const moved: string[] = []
    Object.assign(window, { moved })
    new MutationObserver((changes) => {
      for (const { removedNodes } of changes) for (const node of removedNodes) if (node instanceof Element && node.matches('[data-piece]')) moved.push(node.getAttribute('data-piece') ?? '')
    }).observe(document, { childList: true, subtree: true })
  })
  const moved = () => page.evaluate(() => (window as unknown as { moved: string[] }).moved)
  const last = () => page.locator('[data-piece]').last().getAttribute('data-piece')
  await hand.pickUp(PEG.bauble)
  await hand.moveTo(PEG.bauble, { x: 720, y: 600 })
  await expect(page.locator('[data-top] [data-raised]')).toHaveCount(1)
  const held = await page.locator('[data-held]').getAttribute('data-piece')
  expect(await last()).not.toBe(held)
  expect(await moved()).toEqual([])
  await hand.letGo()
  await settle(page)
  await settle(page)
  await expect(page.locator('[data-raised]')).toHaveCount(0)
  expect(await last()).toBe(held)
})

test('again starts with a bare tree and keeps the last one in the village', async ({ page, hand }) => {
  const tree = [{ kind: 'bell', tint: 0, x: 720, y: 500 }, { kind: 'bell', tint: 0, x: 650, y: 600 }, { kind: 'bell', tint: 0, x: 800, y: 700 }]
  await seed(page, { 'made:trim-the-tree': { draft: tree, finished: null } })
  await open(page)
  await expect(page.locator('[data-piece]')).toHaveCount(12)
  await hand.tap(SWITCH)
  await expect(page.getByRole('button', { name: 'Again' })).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
  // Nothing moves on by itself.
  await page.waitForTimeout(1500)
  await expect(page.locator('[data-ending]')).toBeVisible()
  await hand.tap(AGAIN)
  await expect(page.locator('[data-piece]')).toHaveCount(9)
  expect(await saved(page, 'made:trim-the-tree')).toMatchObject({ draft: [], finished: [{}, {}, {}] })
})

test('a decoration let go in the wrong place drifts home', async ({ page, hand }) => {
  await open(page)
  const bell = page.getByRole('button', { name: 'Bell' })
  const before = await bell.boundingBox()
  await hand.drag(PEG.bell, { x: 1200, y: 900 })
  await settle(page)
  const after = await bell.boundingBox()
  expect(after?.x).toBeCloseTo(before?.x ?? 0, 0)
  expect(after?.y).toBeCloseTo(before?.y ?? 0, 0)
  expect(await draft(page)).toHaveLength(0)
  // Tapping twice picks up and puts back.
  await hand.tap(PEG.bell)
  await hand.tap(PEG.bell)
  await expect(page.locator('[data-held]')).toHaveCount(0)
})

test('tapping another piece while carrying one swaps to it', async ({ page, hand }) => {
  await open(page)
  await hand.tap(PEG.bell)
  await hand.tap(PEG.heart)
  await expect(page.locator('[data-held="carry"]')).toHaveAttribute('data-piece', /^heart/)
})

test('a decoration can be moved, and hung back on its peg', async ({ page, hand }) => {
  await open(page)
  await hand.drag(PEG.bell, { x: 700, y: 600 })
  await settle(page)
  await hand.drag({ x: 700, y: 600 }, { x: 800, y: 700 })
  expect(await draft(page)).toEqual([expect.objectContaining({ x: 800, y: 700 })])
  await settle(page)
  await hand.drag({ x: 800, y: 700 }, { x: 1300, y: 500 })
  expect(await draft(page)).toHaveLength(0)
  await expect(page.locator('[data-piece]')).toHaveCount(9)
})

test('a resting palm and a second finger do nothing', async ({ page, hand }) => {
  test.skip(!hand.touch, 'Touch only.')
  await open(page)
  const palm = { x: 500, y: 960, id: 7 }
  await hand.touches('touchStart', palm)
  await hand.touches('touchStart', palm, { ...PEG.bell, id: 8 })
  await hand.touches('touchMove', palm, { x: 1100, y: 640, id: 8 })
  // A third finger grabs at another piece.
  await hand.touches('touchStart', palm, { x: 1100, y: 640, id: 8 }, { ...PEG.star, id: 9 })
  await hand.touches('touchMove', palm, { x: 720, y: 600, id: 8 }, { x: 600, y: 700, id: 9 })
  await expect(page.locator('[data-held]')).toHaveCount(1)
  await hand.touches('touchEnd')
  expect(await draft(page)).toEqual([expect.objectContaining({ kind: 'bell' })])
})

test('a touch the iPad takes away puts the piece back', async ({ page, hand }) => {
  test.skip(!hand.touch, 'Touch only.')
  await open(page)
  await hand.pickUp(PEG.bell)
  await hand.moveTo(PEG.bell, { x: 720, y: 600 })
  await hand.touches('touchCancel')
  await expect(page.locator('[data-held]')).toHaveCount(0)
  expect(await draft(page)).toHaveLength(0)
  await hand.drag(PEG.star, { x: 700, y: 600 })
  expect(await draft(page)).toHaveLength(1)
})

test('any mouse button will do', async ({ page, hand }) => {
  test.skip(hand.touch, 'Mouse only.')
  await open(page)
  const [from, to] = [hand.screen(PEG.bell), hand.screen({ x: 720, y: 600 })]
  await page.mouse.move(from.x, from.y)
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(to.x, to.y, { steps: 6 })
  await page.mouse.up({ button: 'right' })
  expect(await draft(page)).toHaveLength(1)
})

test('leaving with a piece in hand, or with the lights coming on, breaks nothing', async ({ page, hand }) => {
  await open(page)
  await hand.drag(PEG.bell, { x: 700, y: 600 })
  await hand.tap(PEG.star)
  await page.evaluate(() => (window.location.hash = '#/world/christmas'))
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toBeVisible()
  await page.evaluate(() => (window.location.hash = '#/play/trim-the-tree'))
  await expect(page.locator('[data-piece]')).toHaveCount(10)
  await hand.drag(PEG.star, { x: 720, y: 400 })
  await hand.drag(PEG.heart, { x: 800, y: 650 })
  await settle(page)
  await hand.tap(SWITCH)
  await page.waitForTimeout(500)
  await page.evaluate(() => (window.location.hash = '#/world/christmas'))
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(1)
  await page.waitForTimeout(3000) // Long enough for any stray timer from the game to show itself.
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toBeVisible()
})

test('playtime running out never interrupts, then offers only home', async ({ page, hand }) => {
  await seed(page, { 'setting:playtime': { usedMs: 20 * 60_000 - 1000, lastSeen: Date.now(), asleep: false } })
  await open(page)
  await page.waitForTimeout(6000)
  await hand.drag(PEG.bell, { x: 700, y: 600 })
  await hand.drag(PEG.star, { x: 720, y: 400 })
  await hand.drag(PEG.heart, { x: 800, y: 650 })
  await settle(page)
  await hand.tap(SWITCH)
  await expect(page.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
  await expect(page.getByRole('button', { name: 'Again' })).toHaveCount(0)
  await hand.tap({ x: 1310, y: 520 })
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toHaveCount(0)
})

test('plays through muted, with reduced motion and storage blocked', async ({ page, hand }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
  })
  await open(page)
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await hand.drag(PEG.bell, { x: 700, y: 600 })
  await hand.drag(PEG.star, { x: 720, y: 400 })
  await hand.drag(PEG.heart, { x: 800, y: 650 })
  await settle(page)
  await hand.tap(SWITCH)
  await expect(page.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(1)
})

test('help comes from waiting, once, then stays quiet; Pip repeats it when asked', async ({ page, hand }) => {
  await page.clock.install()
  await page.goto(GAME)
  await page.clock.runFor(1000)
  const ghost = page.locator('[data-hint-hand]')
  await page.clock.runFor(1500)
  await expect(ghost).toHaveCount(1)
  // Touching anything sends the hand away.
  await hand.tap({ x: 1000, y: 880 })
  await expect(ghost).toHaveCount(0)
  await page.clock.runFor(15_000)
  await expect(ghost).toHaveCount(0)
  await page.clock.runFor(1500)
  await expect(ghost).toHaveCount(1)
  await expect(ghost).toHaveCount(0, { timeout: 8000 })
  await page.clock.runFor(60_000)
  await expect(ghost).toHaveCount(0)
  await hand.tap({ x: 236, y: 450 })
  await page.clock.runFor(100)
  await expect(ghost).toHaveCount(1)
})
