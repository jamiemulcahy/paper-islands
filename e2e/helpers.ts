import { test as base, expect, type CDPSession, type Page } from '@playwright/test'

export { expect }

export interface Spot {
  x: number
  y: number
}

/** Her hands: the same moves by mouse or by touch, depending on the project, in stage units. */
export class Hand {
  private cdp: CDPSession | null = null
  constructor(
    readonly page: Page,
    readonly touch: boolean,
  ) {}

  /** Stage units to screen pixels. */
  screen({ x, y }: Spot): Spot {
    const { width, height } = this.page.viewportSize() ?? { width: 0, height: 0 }
    const scale = Math.min(width / 1600, height / 1000)
    return { x: (width - 1600 * scale) / 2 + x * scale, y: (height - 1000 * scale) / 2 + y * scale }
  }

  /** Raw touches, for things Playwright's touchscreen can't do: drags, palms, cancels. */
  async touches(type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...spots: (Spot & { id?: number })[]) {
    this.cdp ??= await this.page.context().newCDPSession(this.page)
    const touchPoints = spots.map((spot, i) => ({ ...this.screen(spot), id: spot.id ?? i }))
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  }

  async tap(spot: Spot) {
    const { x, y } = this.screen(spot)
    if (this.touch) await this.page.touchscreen.tap(x, y)
    else await this.page.mouse.click(x, y)
  }

  async pickUp(spot: Spot) {
    if (this.touch) return this.touches('touchStart', spot)
    const { x, y } = this.screen(spot)
    await this.page.mouse.move(x, y)
    await this.page.mouse.down()
  }

  async moveTo(from: Spot, to: Spot) {
    for (let i = 1; i <= 6; i++) {
      const spot = { x: from.x + ((to.x - from.x) * i) / 6, y: from.y + ((to.y - from.y) * i) / 6 }
      if (this.touch) await this.touches('touchMove', spot)
      else {
        const { x, y } = this.screen(spot)
        await this.page.mouse.move(x, y)
      }
    }
  }

  async letGo() {
    if (this.touch) await this.touches('touchEnd')
    else await this.page.mouse.up()
  }

  async drag(from: Spot, to: Spot) {
    await this.pickUp(from)
    await this.moveTo(from, to)
    await this.letGo()
  }
}

/** Every test also checks that nothing went wrong in the console and nothing was fetched from elsewhere. */
export const test = base.extend<{ hand: Hand; quietly: null }>({
  hand: async ({ page, hasTouch }, use) => use(new Hand(page, hasTouch)),
  quietly: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = []
      page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('request', (request) => {
        if (!request.url().startsWith(baseURL ?? '') && !request.url().startsWith('data:')) problems.push(`outside request: ${request.url()}`)
      })
      await use(null)
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

/** Puts things in storage before the page first loads, and leaves them alone on reloads. */
export async function seed(page: Page, values: Record<string, unknown>) {
  await page.addInitScript((entries) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', 'yes')
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(`paper-islands:${key}`, JSON.stringify(value))
  }, values)
}

export const saved = (page: Page, key: string) => page.evaluate((name) => JSON.parse(localStorage.getItem(`paper-islands:${name}`) ?? 'null') as unknown, key)

/** The islands on the start page have stopped moving. */
export const atRest = (page: Page) => expect(page.locator('.bay[data-sailing]')).toHaveCount(0)

/** Twenty-one minutes played: over the default limit. */
export const timeUp = () => ({ 'setting:playtime': { usedMs: 21 * 60_000, lastSeen: Date.now(), asleep: false } })

/** Counts how often Pip's hand comes out to point, even if it's gone again by the time the test looks. */
export async function pointings(page: Page) {
  await page.addInitScript(() => {
    const seen = new Set<Element>()
    Object.assign(window, { pointed: seen })
    new MutationObserver(() => document.querySelectorAll('[data-hint-hand]').forEach((hand) => seen.add(hand))).observe(document, { childList: true, subtree: true })
  })
  return () => page.evaluate(() => (window as unknown as { pointed: Set<Element> }).pointed.size)
}
