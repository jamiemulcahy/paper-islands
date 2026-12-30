import type { Page } from '@playwright/test'
import { expect, seed, test } from './helpers.ts'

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
  const box = await page.getByRole('button', { name: 'Striped bauble' }).boundingBox()
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
  const scale = Math.min(width / 1600, height / 1000)
  const from = { x: ((box?.x ?? 0) + (box?.width ?? 0) / 2 - (width - 1600 * scale) / 2) / scale, y: ((box?.y ?? 0) + (box?.height ?? 0) / 2 - (height - 1000 * scale) / 2) / scale }
  await hand.drag(from, { x: 800, y: 540 })
  await expect.poll(() => count('flecks')).toBe(1)
  await page.waitForTimeout(800)
  expect(await count('flecks')).toBe(1)
})
