import type { Page } from '@playwright/test'
import { atRest, expect, pointings, saved, seed, test, timeUp } from './helpers.ts'

const christmas = (page: Page) => page.getByRole('button', { name: 'Christmas Village' })
const cottage = (page: Page) => page.getByRole('button', { name: 'Trim the Tree' })
/** On an island whatever the layout, clear of the boat. */
async function middleOf(page: Page) {
  const box = await christmas(page).boundingBox()
  if (!box) throw new Error('no island')
  return { x: box.x + box.width * 0.4, y: box.y + box.height * 0.5 }
}
async function touchIsland(page: Page, touch: boolean) {
  const { x, y } = await middleOf(page)
  await (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
}

test('starts on the start page, and Pip sails to the world she touches', async ({ page, hand }) => {
  await page.goto('/')
  await expect(christmas(page)).toBeVisible()
  await expect(cottage(page)).toHaveCount(0)
  await touchIsland(page, hand.touch)
  await expect(cottage(page)).toBeVisible()
  await expect(page).toHaveURL(/#\/world\/christmas$/)
})

test('home goes from the game to its world to the start page', async ({ page, hand }) => {
  const press = async (name: string) => {
    const button = page.getByRole('button', { name })
    await (hand.touch ? button.tap() : button.click())
  }
  await page.goto('/#/play/snowy-bells') // An address from before there were worlds.
  await press('Home')
  await expect(cottage(page)).toBeVisible()
  await expect(page).toHaveURL(/#\/world\/christmas$/)
  await press('All the worlds')
  await expect(christmas(page)).toBeVisible()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('button', { name: 'All the worlds' })).toHaveCount(0)
})

test('addresses that lead nowhere open the start page, and Back still works', async ({ page }) => {
  await page.goto('/#/world/christmas')
  await cottage(page).waitFor()
  for (const lost of ['#/play/no-such-game', '#/world/no-such-world', '#/nonsense']) {
    await page.goto(`/${lost}`)
    await expect(christmas(page)).toBeVisible()
  }
  await page.goto('/#/world/christmas')
  await cottage(page).waitFor()
  await page.goto('/#/play/no-such-game')
  await expect(page).toHaveURL(/#\/$/)
  await page.goBack()
  await expect(page).toHaveURL(/#\/world\/christmas$/)
})

test('a world with no game yet is not there, even by its address', async ({ page }) => {
  await page.goto('/')
  await christmas(page).waitFor()
  test.skip((await page.getByRole('button', { name: 'Acorn Wood' }).count()) > 0, 'Acorn Wood has its game now.')
  await page.goto('/#/world/acorn-wood')
  await expect(page).toHaveURL(/#\/$/)
  await expect(christmas(page)).toBeVisible()
})

test('Pip shows her how once, and not when she comes back', async ({ page }) => {
  const pointed = await pointings(page)
  await page.goto('/')
  await expect.poll(pointed, { timeout: 4000 }).toBe(1)
  await christmas(page).press('Enter')
  await cottage(page).waitFor()
  await page.getByRole('button', { name: 'All the worlds' }).click()
  await christmas(page).waitFor()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
  const before = await pointed()
  await page.waitForTimeout(3000)
  expect(await pointed()).toBe(before)
  await page.getByRole('button', { name: 'Pip' }).press('Enter')
  await expect.poll(pointed).toBe(before + 1)
})

test('a fish leaps where she touches the sea, and nothing else happens', async ({ page, hand }) => {
  await page.goto('/')
  await christmas(page).waitFor()
  await hand.tap({ x: 1250, y: 960 })
  await expect(page.locator('[data-fish]')).toHaveCount(1)
  await expect(page.locator('[data-fish]')).toHaveCount(0)
  await expect(page).not.toHaveURL(/world/)
})

test('fish leap right down to the bottom edge, both ways up', async ({ page, hand }) => {
  for (const [size, spot] of [[{ width: 1024, height: 768 }, { x: 800, y: 1090 }], [{ width: 768, height: 1024 }, { x: 800, y: 1555 }]] as const) {
    await page.setViewportSize(size)
    await page.goto('/')
    await christmas(page).waitFor()
    await hand.tap(spot)
    await expect(page.locator('[data-fish]')).toHaveCount(1)
    await expect(page.locator('[data-fish]')).toHaveCount(0)
  }
})

/** Who is where: the one in front, and how many are big enough to step on to. */
async function bay(page: Page) {
  await atRest(page)
  const names = ['Christmas Village', 'Acorn Wood', 'The Baby House', 'Bumpity Hills', 'Dragon Skies']
  const boxes = await Promise.all(names.map(async (name) => ({ name, width: (await page.getByRole('button', { name }).boundingBox())?.width ?? 0 })))
  return boxes.sort((a, b) => b.width - a.width)[0]?.name
}
const far = { x: 900, y: 205 } // The Baby House, when the village is in front.

test('a far island comes to the front at a touch, and opens at the next', async ({ page, hand }) => {
  await page.goto('/')
  expect(await bay(page)).toBe('Christmas Village')
  await hand.tap(far)
  await expect.poll(() => bay(page)).toBe('The Baby House')
  await expect(page).not.toHaveURL(/world/)
  await hand.tap({ x: 830, y: 700 })
  await expect(page).toHaveURL(/#\/world\/baby-house$/)
})

test('she can’t wait: touching it again on its way goes straight there', async ({ page }) => {
  await page.goto('/')
  const house = page.getByRole('button', { name: 'The Baby House' })
  await house.press('Enter')
  await house.press('Enter')
  await expect(page).toHaveURL(/#\/world\/baby-house$/)
})

test('a swipe sails round the bay either way and opens nothing, even when it starts on an island', async ({ page, hand }) => {
  await page.goto('/')
  await christmas(page).waitFor()
  await hand.pickUp({ x: 900, y: 700 })
  await hand.moveTo({ x: 900, y: 700 }, { x: 560, y: 720 })
  await page.waitForTimeout(200) // Held still, so it isn't thrown.
  await hand.letGo()
  await expect.poll(() => bay(page)).toBe('Acorn Wood')
  await hand.pickUp({ x: 500, y: 1000 })
  await hand.moveTo({ x: 500, y: 1000 }, { x: 840, y: 1000 })
  await page.waitForTimeout(200)
  await hand.letGo()
  await expect.poll(() => bay(page)).toBe('Christmas Village')
  await page.waitForTimeout(1300)
  await expect(page).not.toHaveURL(/world|play/)
})

test('the arrows go by one, keep going while held, and the keys do the same', async ({ page, hand }) => {
  await page.goto('/')
  await christmas(page).waitFor()
  await hand.tap({ x: 1508, y: 830 })
  await expect.poll(() => bay(page)).toBe('Acorn Wood')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect.poll(() => bay(page)).toBe('Dragon Skies')
  await hand.pickUp({ x: 1508, y: 830 })
  await page.waitForTimeout(1000) // On by one at once, and again at 400 and 800.
  await hand.letGo()
  await expect.poll(() => bay(page)).toBe('The Baby House')
  await page.waitForTimeout(600)
  expect(await bay(page)).toBe('The Baby House') // It stopped when she let go.
})

test('no island is always first: it moves on each time, and past the one she last visited', async ({ page }) => {
  await page.goto('/')
  expect(await bay(page)).toBe('Christmas Village')
  await page.reload()
  expect(await bay(page)).toBe('Acorn Wood')
  await christmas(page).press('Enter')
  await cottage(page).waitFor()
  await page.getByRole('button', { name: 'All the worlds' }).click()
  expect(await bay(page)).toBe('Acorn Wood')
  await page.reload()
  expect(await bay(page)).toBe('The Baby House')
})

test('left alone, the boat drifts on, but not while a finger rests on it, and never with reduced motion', async ({ page, hand }) => {
  await page.goto('/')
  await christmas(page).waitFor()
  await page.waitForTimeout(3000)
  await hand.pickUp({ x: 1250, y: 1000 })
  await page.waitForTimeout(8000)
  expect(await bay(page)).toBe('Christmas Village')
  await hand.letGo()
  await expect.poll(() => bay(page), { timeout: 20_000 }).toBe('Acorn Wood')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await atRest(page)
  const before = await bay(page)
  await page.waitForTimeout(8500)
  expect(await bay(page)).toBe(before)
})

test('a wrist resting on the sea does not stop her choosing an island', async ({ page, hand }) => {
  test.skip(!hand.touch, 'a mouse has one pointer')
  await page.goto('/')
  await christmas(page).waitFor()
  const wrist = { x: 1300, y: 1080, id: 0 }
  await hand.touches('touchStart', wrist)
  const finger = { x: 850, y: 640, id: 1 }
  await hand.touches('touchStart', wrist, finger)
  await hand.touches('touchEnd', finger) // The wrist stays where it is.
  await expect(page).toHaveURL(/christmas/)
})

test('works upright, on a phone, muted, with reduced motion, no voice and no storage', async ({ page, hand }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'AudioContext', { value: undefined })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await expect(page.locator('.weather')).toHaveCount(0)
  for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size)
    await christmas(page).waitFor()
    // The picture is where the touch is.
    const { x, y } = await middleOf(page)
    const islands = await page.locator('.cutout.island').all()
    const drawn = await Promise.all(islands.map((island) => island.boundingBox()))
    expect(drawn.some((box) => box && x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height)).toBe(true)
    await touchIsland(page, hand.touch)
    await cottage(page).waitFor()
    await page.getByRole('button', { name: 'All the worlds' }).click()
  }
})

test('when playtime is over the start page sleeps too, and the grown-ups’ gate wakes it', async ({ page, hand }) => {
  await page.addInitScript(() => (Math.random = () => 0)) // Four plus six.
  await seed(page, timeUp())
  await page.goto('/')
  await page.locator('.cutout').first().waitFor()
  await expect(christmas(page)).toHaveCount(0)
  await hand.tap({ x: 930, y: 600 })
  await page.waitForTimeout(1500)
  await expect(page).not.toHaveURL(/world/)
  await page.goto('/#/play/trim-the-tree') // Leads to its world, which is asleep as well.
  await expect(page).toHaveURL(/#\/world\/christmas$/)
  await expect(cottage(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'All the worlds' }).click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('button', { name: 'All the worlds' })).toHaveCount(0) // The curtain has fallen on the village.
  const gate = await page.getByRole('button', { name: /^Grown-ups/ }).boundingBox()
  await page.mouse.move((gate?.x ?? 0) + 20, (gate?.y ?? 0) + 20)
  await page.mouse.down()
  await page.waitForTimeout(3200)
  await page.mouse.up()
  for (const digit of ['1', '0']) await page.getByRole('button', { name: digit, exact: true }).click()
  await page.getByRole('button', { name: 'Wake everyone up' }).click()
  await expect(christmas(page)).toBeVisible()
})

test('what she made before there were worlds is all still there', async ({ page, hand }) => {
  // Exactly as the first version saved it.
  const before = {
    'made:trim-the-tree': { draft: [], finished: [{ kind: 'bell', tint: 0, x: 720, y: 500 }] },
    'made:pack-the-sleigh': { draft: null, finished: { number: 0, levels: [0, 0, 1] } },
    'made:snowy-bells': { bell: 0, tune: 'star' },
    'made:gingerbread-bakery': { draft: null, finished: [{ guest: 'fox', shape: 'heart', buttons: [{ x: 0, y: 0, icing: 1 }] }] },
    'setting:pack-the-sleigh': { round: 5, ease: 3 },
    'setting:gingerbread-bakery': { reach: 9, run: 1, rounds: 6 },
    'setting:settings': { sound: false, voice: true, playtime: 30 },
  }
  await seed(page, before)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible()
  await christmas(page).waitFor()
  await touchIsland(page, hand.touch)
  for (const game of ['trim-the-tree', 'pack-the-sleigh', 'snowy-bells', 'gingerbread-bakery']) await expect(page.locator(`[data-keepsake="${game}"]`)).toHaveCount(1)
  for (const [key, value] of Object.entries(before)) expect(await saved(page, key)).toEqual(value)
})
