import type { Page } from '@playwright/test'
import { expect, seed, test, type Spot } from './helpers.ts'

/** Every touch shows something. The marks are gone in half a second, so they're counted as they appear. */
async function open(page: Page, id: string) {
  await seed(page, { 'made:baby-house': { look: 1 } })
  await page.addInitScript(() => {
    const seen = { ring: new Set<Element>(), flecks: new Set<Element>() }
    Object.assign(window, { answered: seen })
    new MutationObserver(() => {
      for (const kind of ['ring', 'flecks'] as const) document.querySelectorAll(`[data-answer="${kind}"]`).forEach((mark) => seen[kind].add(mark))
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto(`/#/play/${id}`)
  await page.getByRole('button', { name: 'Home', exact: true }).waitFor()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
  return (kind: 'ring' | 'flecks') => page.evaluate((name) => (window as unknown as { answered: Record<string, Set<Element>> }).answered[name]?.size, kind)
}
/** The middle of something, in stage units. */
async function middle(page: Page, name: string): Promise<Spot> {
  const button = page.getByRole('button', { name, exact: true })
  await button.waitFor()
  const box = (await button.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
  const scale = Math.min(width / 1600, height / 1000)
  return { x: (box.x + box.width / 2 - (width - 1600 * scale) / 2) / scale, y: (box.y + box.height / 2 - (height - 1000 * scale) / 2) / scale }
}
const CARROT = { x: 1440, y: 300 }
const BOWL = { x: 1246, y: 640 }

test('a touch on nothing leaves a ring, which goes away', async ({ page, hand }) => {
  const count = await open(page, 'baby-dinner')
  await hand.tap({ x: 800, y: 900 })
  await expect.poll(() => count('ring')).toBe(1)
  await expect(page.locator('[data-answer]')).toHaveCount(0)
  expect(await count('flecks')).toBe(0)
})

test('picking up by tap lights the place it could go, and landing there shows', async ({ page, hand }) => {
  const count = await open(page, 'baby-dinner')
  await hand.tap(CARROT)
  await expect(page.locator('[data-here]')).toHaveCount(1)
  await hand.tap(BOWL)
  await expect(page.locator('[data-here]')).toHaveCount(0)
  await expect.poll(() => count('flecks')).toBe(1)
})

test('a piece that drifts back throws no flecks', async ({ page, hand }) => {
  const count = await open(page, 'baby-dinner')
  await hand.drag(CARROT, { x: 1000, y: 850 })
  await page.waitForTimeout(900)
  expect(await count('flecks')).toBe(0)
})

test('a decoration that stays in her tree lands once, and only once', async ({ page, hand }) => {
  const count = await open(page, 'trim-the-tree')
  const from = await middle(page, 'Striped bauble')
  await hand.drag(from, { x: 800, y: 540 })
  await expect.poll(() => count('flecks')).toBe(1)
  await page.waitForTimeout(800)
  expect(await count('flecks')).toBe(1)
})

const FOR_TAPS = [
  { room: 'dress', piece: 'tee', onto: { x: 640, y: 600 }, done: (page: Page) => expect(page.getByRole('button', { name: 'Take off the tee' })).toBeVisible() },
  { room: 'dinner', piece: 'carrot', onto: BOWL, done: (page: Page) => expect(page.getByRole('button', { name: 'carrot' })).toHaveCount(0) },
] as const
for (const { room, piece, onto, done } of FOR_TAPS)
  test(`tap to pick up and tap to put down works on something touchable: ${room}`, async ({ page, hand }) => {
    await open(page, `baby-${room}`)
    await hand.tap(await middle(page, piece))
    await expect(page.locator('[data-held="carry"]')).toHaveCount(1)
    await hand.tap(onto)
    await done(page)
  })

test('tap to pick up and tap to put down works in the bath and at the bin', async ({ page, hand }) => {
  await open(page, 'baby-nappy')
  for (const x of ['Left tab', 'Right tab']) await hand.tap(await middle(page, x))
  await hand.tap(await middle(page, 'Old nappy'))
  await hand.tap(await middle(page, 'Bin'))
  await expect(page.getByRole('button', { name: 'Flannel' })).toBeVisible()

  await page.goto('/#/play/baby-bath')
  await hand.tap(await middle(page, 'Bath tap'))
  await expect(page.getByRole('button', { name: 'Bubble bath 1' })).toBeVisible({ timeout: 6000 })
  await page.waitForTimeout(600)
  for (const [i, place] of ['Baby', 'Duck', 'Boat'].entries()) {
    await hand.tap(await middle(page, `Bubble bath ${i + 1}`))
    await hand.tap(await middle(page, place))
    await page.waitForTimeout(700)
  }
  await expect(page.getByRole('button', { name: 'Sponge' })).toBeVisible()
})
