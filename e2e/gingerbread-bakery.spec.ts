import type { Page } from '@playwright/test'
import { expect, saved, seed, test, type Hand } from './helpers.ts'

const GAME = '/#/play/gingerbread-bakery'
const DISH = [{ x: 1259, y: 639 }, { x: 1433, y: 639 }, { x: 1259, y: 813 }, { x: 1433, y: 813 }] as const
const TRAY = { x: 850, y: 700 }
const PLATE = { x: 330, y: 764 }
const FOX = { x: 330, y: 260 }
const AGAIN = { x: 496, y: 820 }
const HOME = { x: 766, y: 820 }

interface Draft { target: number; served: { buttons: unknown[] }[]; buttons: { x: number; y: number; icing: number }[] }
const store = async (page: Page) => (await saved(page, 'made:gingerbread-bakery')) as { draft: Draft | null; finished: { buttons: unknown[] }[] | null } | null
const onBiscuit = async (page: Page) => (await store(page))?.draft?.buttons.length ?? 0
const order = (page: Page) => page.locator('[data-order]')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const settle = (page: Page) => page.waitForTimeout(750)

const draft = (target: number, extra: object = {}) => ({
  'made:gingerbread-bakery': { draft: { guests: ['fox', 'owl', 'deer', 'rabbit'], shapes: ['heart', 'person', 'star', 'house'], served: [], target, buttons: [], ...extra }, finished: null },
  'setting:gingerbread-bakery': { reach: 3, run: 0, rounds: 2 },
})
const cooked = (guest: string, shape: string) => ({ guest, shape, buttons: [{ icing: 0, x: 0, y: 30 }] })
const LAST = { served: [cooked('fox', 'heart'), cooked('owl', 'person'), cooked('deer', 'star')] }

async function open(page: Page) {
  await page.goto(GAME)
  await page.locator('[data-piece]').first().waitFor()
  await page.waitForTimeout(700)
}
async function add(hand: Hand, count: number) {
  for (let i = 0; i < count; i++) {
    await hand.drag(DISH[i % 4] ?? DISH[0], { x: 780 + (i % 3) * 90, y: 660 + Math.floor(i / 3) * 90 })
    await hand.page.waitForTimeout(60)
  }
}
/** By the edge of the biscuit, clear of the buttons. */
const offer = (hand: Hand) => hand.drag({ x: 850, y: 860 }, { x: 330, y: 900 })

test('four visitors, a party, and the biscuits in the village', async ({ page, hand }) => {
  test.setTimeout(60_000) // A whole round.
  await open(page)
  await expect(order(page)).toHaveAttribute('data-order', '1')
  let before = 0
  for (let visitor = 0; visitor < 4; visitor++) {
    await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
    await settle(page)
    const target = Number(await order(page).getAttribute('data-order'))
    expect(target).toBeGreaterThan(0)
    expect(target).toBeLessThanOrEqual(4)
    expect(target).not.toBe(before)
    before = target
    for (let i = 0; i < target; i++) {
      await add(hand, 1)
      await expect(order(page)).toHaveAttribute('data-lit', String(i + 1))
    }
    // Being right doesn't finish it. She does.
    await settle(page)
    await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false')
    if (visitor % 2) await offer(hand)
    else {
      await hand.tap({ x: 850, y: 860 })
      await expect(page.locator('[data-held="carry"]')).toHaveCount(1)
      await hand.tap(FOX)
    }
    await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'true')
  }
  await expect(page.locator('[data-party]')).toHaveCount(1, { timeout: 9000 })
  await expect(button(page, 'Again')).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
  await page.waitForTimeout(1200)
  await expect(page.locator('[data-ending]')).toBeVisible()
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="gingerbread-bakery"]')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('[data-keepsake="gingerbread-bakery"]')).toHaveCount(1)
})

test('too few: the biscuit stays, and a dot shows the way', async ({ page, hand }) => {
  await seed(page, draft(3))
  await open(page)
  await add(hand, 1)
  await settle(page)
  const before = await button(page, 'Biscuit').boundingBox()
  await offer(hand)
  await settle(page)
  const after = await button(page, 'Biscuit').boundingBox()
  expect(after?.x).toBeCloseTo(before?.x ?? 0, 0)
  expect(after?.y).toBeCloseTo(before?.y ?? 0, 0)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false')
  expect(await onBiscuit(page)).toBe(1)
  await add(hand, 2)
  await settle(page)
  await offer(hand)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'true')
})

test('too many: the visitor has what was asked for and Pip has the rest', async ({ page, hand }) => {
  await seed(page, draft(2))
  await open(page)
  await add(hand, 4)
  await expect(order(page)).toHaveAttribute('data-lit', '2')
  await settle(page)
  await offer(hand)
  await expect(button(page, 'Spare button')).toHaveCount(2)
  expect((await store(page))?.draft?.served[0]?.buttons).toHaveLength(2)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
  await expect(button(page, 'Spare button')).toHaveCount(0)
})

test('a button can be moved, or taken off again', async ({ page, hand }) => {
  await seed(page, draft(3))
  await open(page)
  await hand.drag(DISH[1], { x: 800, y: 700 })
  await settle(page)
  await hand.drag({ x: 800, y: 700 }, { x: 900, y: 680 })
  expect((await store(page))?.draft?.buttons).toEqual([{ icing: 1, x: 50, y: -20 }])
  await settle(page)
  await hand.drag({ x: 900, y: 680 }, { x: 1300, y: 720 })
  expect(await onBiscuit(page)).toBe(0)
  await expect(order(page)).toHaveAttribute('data-lit', '0')
  await expect(page.locator('[data-piece]')).toHaveCount(5)
})

test('a spare button dragged a little to the left just comes off', async ({ page, hand }) => {
  await seed(page, draft(1))
  await open(page)
  await add(hand, 2)
  await settle(page)
  await hand.drag({ x: 780, y: 660 }, { x: 525, y: 640 })
  expect(await onBiscuit(page)).toBe(1)
  expect((await store(page))?.draft?.served).toHaveLength(0)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false')
})

test('taking the biscuit by one of its buttons still gives it', async ({ page, hand }) => {
  await seed(page, draft(1))
  await open(page)
  await hand.drag(DISH[0], TRAY)
  await settle(page)
  await hand.drag(TRAY, PLATE)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'true')
  expect((await store(page))?.draft?.served).toHaveLength(1)
})

test('odd drops all drift home', async ({ page, hand }) => {
  await seed(page, draft(2))
  await open(page)
  for (const place of [{ x: 330, y: 300 }, PLATE, { x: 800, y: 60 }, { x: 1424, y: 380 }, { x: 1580, y: 980 }]) {
    await hand.drag(DISH[3], place)
    await settle(page)
  }
  await hand.drag(TRAY, { x: 1340, y: 720 })
  await settle(page)
  await hand.drag(TRAY, { x: 800, y: 80 })
  await settle(page)
  expect(await onBiscuit(page)).toBe(0)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false')
  await expect(page.locator('[data-piece]')).toHaveCount(5)
  await expect(page.locator('[data-held]')).toHaveCount(0)
})

test('tapping very fast stays tidy', async ({ page, hand }) => {
  await seed(page, draft(3))
  await open(page)
  for (let i = 0; i < 18; i++) {
    await hand.tap(DISH[i % 4] ?? DISH[0])
    await hand.tap(TRAY)
  }
  const buttons = (await store(page))?.draft?.buttons ?? []
  expect(buttons.length).toBeGreaterThan(3)
  expect(buttons.length).toBeLessThanOrEqual(12)
  for (const [i, a] of buttons.entries()) for (const b of buttons.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(86)
  // On a full biscuit the last tap may have picked up what was underneath. One tap anywhere puts it down.
  if (await page.locator('[data-held]').count()) await hand.tap({ x: 1000, y: 60 })
  await expect(page.locator('[data-held]')).toHaveCount(0)
  await settle(page)
  // Hammering on the visitor, the plate and the tray while it's handed over serves one visitor, once.
  await offer(hand)
  for (let i = 0; i < 10; i++) await hand.tap([FOX, PLATE, TRAY, DISH[0]][i % 4] ?? TRAY)
  expect((await store(page))?.draft?.served).toHaveLength(1)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
})

test('on a full biscuit a tap lifts the button it lands on', async ({ page, hand }) => {
  await seed(page, draft(10))
  await open(page)
  await add(hand, 12)
  await settle(page)
  const held = page.locator('[data-held]')
  for (let i = 0; i < 12; i++) {
    // Read afresh: putting one down can make the others budge up.
    const buttons = (await store(page))?.draft?.buttons ?? []
    expect(buttons).toHaveLength(12)
    const { x, y } = buttons[i] ?? { x: 0, y: 0 }
    // Towards the middle of the biscuit, where the neighbours are.
    const away = Math.hypot(x, y) || 1
    await hand.tap({ x: TRAY.x + x - (x / away) * 36, y: TRAY.y + y - (y / away) * 36 })
    await expect(held).toHaveCount(1)
    // The touch circle, not the drawing, says which one she has: it sits on the button she aimed at.
    const pose = await held.evaluate((piece) => piece.getAttribute('data-piece'))
    const aimed = await page.locator('[data-piece^="button-"]').evaluateAll((all, at) => {
      const far = (piece: Element) => {
        const circle = piece.querySelector(':scope > circle')?.getBoundingClientRect()
        return circle ? Math.hypot(circle.x + circle.width / 2 - at.x, circle.y + circle.height / 2 - at.y) : Infinity
      }
      return all.sort((one, other) => far(one) - far(other))[0]?.getAttribute('data-piece')
    }, hand.screen({ x: TRAY.x + x, y: TRAY.y + y }))
    expect(pose).toBe(aimed)
    await hand.tap({ x: TRAY.x + x, y: TRAY.y + y })
    await expect(held).toHaveCount(0)
    await settle(page)
  }
})

test('leaving half way, or during the thank-you, loses nothing', async ({ page, hand }) => {
  await seed(page, draft(2))
  await open(page)
  await add(hand, 1)
  await hand.tap(DISH[2]) // Leaves with one in hand.
  const away = () => page.evaluate(() => (window.location.hash = '#/world/christmas'))
  const back = () => page.evaluate(() => (window.location.hash = '#/play/gingerbread-bakery'))
  await away()
  await expect(button(page, 'Gingerbread Bakery')).toBeVisible()
  await back()
  await expect(order(page)).toHaveAttribute('data-lit', '1')
  await expect(order(page)).toHaveAttribute('data-order', '2')
  await settle(page)
  await hand.drag(DISH[0], { x: 900, y: 760 })
  await settle(page)
  await offer(hand)
  await page.waitForTimeout(300)
  await away()
  await page.waitForTimeout(4500) // Long enough for any stray timer to show itself.
  await expect(button(page, 'Gingerbread Bakery')).toBeVisible()
  await page.reload()
  await back()
  await expect(button(page, 'Owl')).toHaveCount(1)
  await expect(order(page)).toHaveAttribute('data-lit', '0')
})

test('leaving after the last biscuit still keeps all four, and again starts afresh', async ({ page, hand }) => {
  await seed(page, draft(1, LAST))
  await open(page)
  await add(hand, 1)
  await settle(page)
  await offer(hand)
  await page.waitForTimeout(200)
  expect(await store(page)).toMatchObject({ draft: null, finished: [{}, {}, {}, {}] })
  await expect(button(page, 'Again')).toHaveAttribute('aria-disabled', 'false', { timeout: 12_000 })
  await hand.tap(AGAIN)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false')
  await expect(order(page)).toHaveAttribute('data-lit', '0')
  expect((await store(page))?.finished).toHaveLength(4)
})

test('plays through muted, with reduced motion, no voice and storage blocked', async ({ page, hand }) => {
  test.setTimeout(60_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
  })
  await open(page)
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  for (let visitor = 0; visitor < 4; visitor++) {
    await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
    await settle(page)
    await add(hand, Number(await order(page).getAttribute('data-order')))
    await settle(page)
    await offer(hand)
    await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'true')
  }
  await expect(button(page, 'Again')).toHaveAttribute('aria-disabled', 'false', { timeout: 12_000 })
  await hand.tap(HOME)
  await expect(page.locator('[data-keepsake="gingerbread-bakery"]')).toHaveCount(1)
})

test('the first visitor teaches giving; later ones only point at the card', async ({ page, hand }) => {
  await page.goto(GAME)
  const ghost = page.locator('[data-hint-hand]')
  await expect(ghost).toHaveCount(1, { timeout: 4000 }) // A button, to the biscuit.
  await hand.drag(DISH[0], TRAY)
  await expect(ghost).toHaveCount(0)
  await expect(ghost).toHaveCount(1, { timeout: 4000 }) // The biscuit, to the plate.
  await offer(hand)
  await expect(button(page, 'Biscuit')).toHaveAttribute('aria-disabled', 'false', { timeout: 9000 })
  await page.waitForTimeout(2500)
  await expect(ghost).toHaveCount(0)
  await hand.tap({ x: 1424, y: 380 }) // Pip shows the move again when asked.
  await page.waitForTimeout(3000)
  await hand.tap({ x: 1424, y: 380 })
  await expect(ghost).toHaveCount(1)
})
