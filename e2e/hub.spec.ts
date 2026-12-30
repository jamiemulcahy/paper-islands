import type { Page } from '@playwright/test'
import { expect, saved, seed, test, timeUp } from './helpers.ts'

const VILLAGE = '/#/world/christmas'
const finished = [{ kind: 'bell', tint: 0, x: 720, y: 500 }]
const gate = (page: Page) => page.getByRole('button', { name: /^Grown-ups/ })

async function hold(page: Page, ms: number) {
  const box = await gate(page).boundingBox()
  if (!box) throw new Error('no gate')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(ms)
  await page.mouse.up()
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
/** `off` must leave a two-digit answer: the gate waits for a second digit before it judges. */
async function answer(page: Page, off = 0) {
  const question = (await page.locator('.question').textContent()) ?? ''
  const [a, b] = (/is (\w+) plus (\w+)/.exec(question) ?? []).slice(1).map((word) => WORDS.indexOf(word))
  for (const digit of String((a ?? 0) + (b ?? 0) + off)) await page.getByRole('button', { name: digit, exact: true }).click()
}
async function openGrownUps(page: Page) {
  await hold(page, 3200)
  await answer(page)
  await expect(page.getByRole('heading', { name: 'For grown-ups' })).toBeVisible()
}

test('only houses with a game can be tapped, and home always works', async ({ page, hand }) => {
  await page.goto(VILLAGE)
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toBeVisible()
  await hand.tap({ x: 300, y: 640 })
  await expect(page).toHaveURL(/#\/play\/trim-the-tree$/)
  const home = page.getByRole('button', { name: 'Home' })
  await expect(home).toBeVisible()
  await (hand.touch ? home.tap() : home.click())
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toBeVisible()
})

test('a dark house does nothing', async ({ page, hand }) => {
  await page.goto(VILLAGE)
  await page.getByRole('button', { name: 'Trim the Tree' }).waitFor()
  test.skip((await page.getByRole('button', { name: 'Pack the Sleigh' }).count()) > 0, 'The barn has its game now.')
  await hand.tap({ x: 1270, y: 680 })
  await page.waitForTimeout(600)
  await expect(page).toHaveURL(/#\/world\/christmas$/)
})

test('the way in for grown-ups needs a long hold and the right sum', async ({ page }) => {
  await page.goto(VILLAGE)
  await hold(page, 900)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await hold(page, 3200)
  await expect(page.getByRole('dialog')).toBeVisible()
  await answer(page, 1)
  await expect(page.getByRole('heading', { name: 'For grown-ups' })).toHaveCount(0)
  await answer(page)
  await expect(page.getByRole('heading', { name: 'For grown-ups' })).toBeVisible()
  await expect(page.getByText('Choosing, planning a picture')).toBeVisible()
})

test('a slip on the grown-ups’ sum can be rubbed out', async ({ page }) => {
  await page.addInitScript(() => (Math.random = () => 0)) // Four plus six: a 9 is only half an answer.
  await page.goto(VILLAGE)
  await hold(page, 3200)
  const question = await page.locator('.question').textContent()
  expect(question).toBe('What is four plus six?')
  await page.getByRole('button', { name: '9', exact: true }).click()
  await expect(page.locator('.typed')).toHaveText('9')
  await page.getByRole('button', { name: 'Rub out' }).click()
  await expect(page.locator('.typed')).not.toHaveText('9')
  await expect(page.locator('.question')).toHaveText(question ?? '')
  await answer(page)
  await expect(page.getByRole('heading', { name: 'For grown-ups' })).toBeVisible()
})

test('a short tap on the gate says what it wants, then goes quiet', async ({ page }) => {
  await page.goto(VILLAGE)
  await hold(page, 150)
  const note = page.getByRole('status').filter({ hasText: 'Grown-ups: hold for 3 seconds' })
  await expect(note).toBeVisible()
  await expect(note).toHaveCount(0, { timeout: 6000 })
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('settings stick, and clearing removes what she made but not the settings', async ({ page }) => {
  await seed(page, { 'made:trim-the-tree': { draft: [], finished }, 'setting:pack-the-sleigh': { round: 5, ease: 3 }, 'setting:gingerbread-bakery': { reach: 9, run: 1, rounds: 6 } })
  await page.goto(VILLAGE)
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(1)
  await openGrownUps(page)
  await page.getByRole('switch', { name: 'Sound' }).click()
  await page.getByRole('radio', { name: '10 min' }).click()
  await page.getByRole('button', { name: /^Clear the things/ }).click()
  await page.getByRole('button', { name: 'Yes, clear it' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('[data-keepsake="trim-the-tree"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible()
  expect(await saved(page, 'setting:settings')).toMatchObject({ sound: false, playtime: 10 })
  // Every game is easy again.
  for (const key of ['pack-the-sleigh', 'gingerbread-bakery']) expect(await saved(page, `setting:${key}`)).toBeNull()
})

test('when playtime is over the village sleeps until a grown-up wakes it', async ({ page, hand }) => {
  await seed(page, timeUp())
  await page.goto(VILLAGE)
  await page.waitForTimeout(500)
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toHaveCount(0)
  await hand.tap({ x: 300, y: 640 })
  await page.goto('/#/play/trim-the-tree')
  await expect(page.locator('[data-piece]')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toHaveCount(0)
  await openGrownUps(page)
  await page.getByRole('button', { name: 'Wake everyone up' }).click()
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toBeVisible()
})

test('a sign says why everyone is asleep and what a grown-up should do, without covering Pip', async ({ page }) => {
  await seed(page, timeUp())
  for (const [place, y] of [['/', 700], ['/#/world/baby-house', 330], [VILLAGE, 640]] as const) {
    await page.goto(place)
    await expect(page.getByRole('heading', { name: 'Playtime is over' })).toBeVisible()
    await expect(gate(page)).toHaveCount(1)
    await expect(gate(page)).toContainText('hold here for 3 seconds to wake everyone up')
    const middle = 64 + y * 0.64 // Whoever is asleep, from stage units to a 1024 × 768 screen.
    const covered = async () => {
      const sign = await page.locator('.bedtime-sign').boundingBox()
      return !sign || (middle > sign.y && middle < sign.y + sign.height)
    }
    await expect.poll(covered).toBe(false) // The last place's sign is there until the curtain has closed.
  }
  await hold(page, 150)
  await expect(gate(page)).toContainText('keep holding')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await openGrownUps(page)
  await page.getByRole('button', { name: 'Wake everyone up' }).click()
  await expect(page.getByRole('heading', { name: 'Playtime is over' })).toHaveCount(0)
  await expect(gate(page)).toHaveCount(1)
})

test('playtime off never sleeps', async ({ page }) => {
  await seed(page, { ...timeUp(), 'setting:settings': { sound: true, voice: true, playtime: 0 } })
  await page.goto(VILLAGE)
  await expect(page.getByRole('button', { name: 'Trim the Tree' })).toBeVisible()
})

test('snow falls, unless motion is reduced', async ({ page }) => {
  await page.goto(VILLAGE)
  await expect(page.locator('.snowfall i').first()).toBeAttached()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.snowfall')).toHaveCount(0)
})

test('is ready for the Home Screen', async ({ page, request }) => {
  await page.goto(VILLAGE)
  const manifest = (await (await request.get('/manifest.webmanifest')).json()) as { display: string; start_url: string; icons: { src: string }[] }
  expect(manifest).toMatchObject({ display: 'standalone', start_url: './' })
  for (const src of [...manifest.icons.map((icon) => icon.src), './apple-touch-icon.png']) {
    expect((await request.get(src.replace('./', '/'))).headers()['content-type']).toBe('image/png')
  }
  // A link could bounce her out of the app into Safari.
  await expect(page.locator('a')).toHaveCount(0)
})

test('opened from the Home Screen, it fills the screen both ways up', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto(VILLAGE)
  await page.getByRole('button', { name: 'Trim the Tree' }).waitFor()
  for (const size of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(size)
    const heights = () => page.evaluate(() => [document.documentElement, document.body, document.querySelector('[data-stage]')].map((each) => each?.getBoundingClientRect().bottom))
    await expect.poll(heights).toEqual([size.height, size.height, size.height])
  }
})

test('the page itself never scrolls or zooms', async ({ page, hand }) => {
  test.skip(!hand.touch, 'Touch only.')
  await page.goto(VILLAGE)
  await page.getByRole('button', { name: 'Trim the Tree' }).waitFor()
  await hand.touches('touchStart', { x: 800, y: 950 })
  await hand.moveTo({ x: 800, y: 950 }, { x: 800, y: 300 })
  await hand.letGo()
  await hand.touches('touchStart', { x: 700, y: 950 }, { x: 900, y: 950 })
  await hand.touches('touchMove', { x: 400, y: 950 }, { x: 1200, y: 950 })
  await hand.letGo()
  expect(await page.evaluate(() => [window.scrollX, window.scrollY, window.visualViewport?.scale])).toEqual([0, 0, 1])
})

test('sound starts from a touch on old Safari, and comes back after an interruption', async ({ page, hand }) => {
  await page.addInitScript(() => {
    // Safari 14.0 has only the prefixed name.
    const Real = window.AudioContext
    const made: AudioContext[] = []
    class Prefixed extends Real {
      constructor() {
        super()
        made.push(this)
      }
    }
    // And there, joining two nodes may give nothing back.
    const join = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      join.call(this, to)
    } as unknown as typeof AudioNode.prototype.connect
    Object.assign(window, { AudioContext: undefined, webkitAudioContext: Prefixed, made })
  })
  const states = () => page.evaluate(() => (window as unknown as { made: AudioContext[] }).made.map((context) => context.state))
  const sky = { x: 800, y: 60 }
  await page.goto(VILLAGE)
  await page.getByRole('button', { name: 'Trim the Tree' }).waitFor()
  expect(await states()).toEqual([])
  await hand.tap(sky)
  await expect.poll(states).toEqual(['running'])
  await page.evaluate(() => (window as unknown as { made: AudioContext[] }).made[0]?.suspend())
  await expect.poll(states).toEqual(['suspended'])
  await hand.tap(sky)
  await expect.poll(states).toEqual(['running'])
  // Locked and unlocked again.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await hand.tap(sky)
  await expect.poll(states).toEqual(['closed', 'running'])
})

test('a name typed by a grown-up is on the boat and the signpost, and stays on the device', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-name]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Christmas Village' })).toBeVisible()
  await openGrownUps(page)
  await page.getByLabel('Child’s first name').fill('Robin')
  await page.getByLabel('Child’s first name').press('Enter')
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.locator('[data-name]')).toHaveText('Robin')
  await page.goto('/#/world/christmas')
  await page.reload()
  await expect(page.locator('[data-name]')).toHaveText('Robin')
})
