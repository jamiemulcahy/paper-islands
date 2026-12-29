import type { Page } from '@playwright/test'
import { expect, saved, seed, test, timeUp, type Hand, type Spot } from './helpers.ts'

/** The seven rooms of the Baby House, each played from start to finish. */
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const ending = (page: Page) => page.locator('[data-ending]')
const at = (x: number, y: number): Spot => ({ x, y })
const mood = (page: Page) => page.locator('[data-baby]').last()
const made = (page: Page) => saved(page, 'made:baby-house')

async function open(page: Page, id: string, more: Record<string, unknown> = {}) {
  await seed(page, { 'made:baby-house': { look: 1 }, ...more })
  await page.goto(`/#/play/baby-${id}`)
  await button(page, 'Home').waitFor()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
}
/** Rubs along a path without letting go. */
async function rub(hand: Hand, from: Spot, ...path: Spot[]) {
  await hand.pickUp(from)
  let last = from
  for (const next of path) {
    await hand.moveTo(last, next)
    last = next
  }
  await hand.letGo()
}
/** Pieces glide for a moment after each drop. */
const settle = (page: Page) => page.waitForTimeout(550)
const onBaby = (baby: Spot & { scale: number }, x: number, y: number) => at(baby.x + x * baby.scale, baby.y + y * baby.scale)

async function dress(page: Page, hand: Hand) {
  await hand.drag(at(1288, 342), at(640, 600))
  await expect(button(page, 'Take off the tee')).toBeVisible()
  await hand.tap(at(1092, 202))
  await hand.drag(at(1482, 342), at(600, 500))
  await expect(button(page, 'Take a photo')).toBeVisible()
  await settle(page)
  await hand.tap(at(220, 590))
}
const TRAY = at(1276, 576)
async function dinner(page: Page, hand: Hand) {
  const bowl = at(1246, 640)
  for (const food of [at(1440, 300), at(1052, 492), at(1246, 300)]) {
    await hand.drag(food, bowl)
    await settle(page)
  }
  for (let i = 0; i < 5; i++) await hand.tap(at(1246, 600))
  await expect(button(page, 'Spoon')).toBeVisible()
  await settle(page)
  for (let i = 0; i < 6; i++) {
    await hand.drag(TRAY, at(650, 480))
    await settle(page)
  }
  await expect(button(page, 'Bottle')).toBeVisible()
  await settle(page)
  await hand.drag(at(1080, 690), at(650, 480))
  await page.waitForTimeout(3100)
  for (let i = 0; i < 3; i++) await hand.tap(at(590, 560))
  await expect(button(page, 'Flannel')).toBeVisible()
  await settle(page)
  await rub(hand, at(1100, 690), at(670, 450), at(620, 490), at(520, 470), at(560, 340), at(580, 270), at(700, 370), at(670, 450))
}
const TUB = { x: 640, y: 792, scale: 1.2 }
async function bath(page: Page, hand: Hand) {
  await hand.tap(at(1006, 440))
  await expect(button(page, 'Bubble bath 1')).toBeVisible({ timeout: 6000 })
  await settle(page)
  for (const x of [1180, 1340, 1500]) {
    await hand.drag(at(x, 640), at(700, 560))
    await settle(page)
  }
  await expect(button(page, 'Sponge')).toBeVisible()
  await settle(page)
  await rub(hand, at(1260, 670), ...([[84, -236], [58, -346], [-46, -368], [-72, -214], [-108, -102], [-26, -120], [46, -92], [104, -110]] as const).map(([x, y]) => onBaby(TUB, x, y)))
  await expect(page.locator('[data-mud]')).toHaveCount(0)
  for (let i = 0; i < 3; i++) await hand.tap(at(640, 430))
  await settle(page)
  await hand.drag(at(1340, 650), at(640, 430))
  await expect(button(page, 'frog towel')).toBeVisible()
  await settle(page)
  await hand.drag(at(1340, 420), at(640, 560))
}
const MAT = { x: 640, y: 790, scale: 1.2 }
async function nappy(page: Page, hand: Hand) {
  await hand.tap(at(528, 720))
  await hand.tap(at(752, 720))
  await expect(button(page, 'Old nappy')).toBeVisible()
  await settle(page)
  await hand.drag(at(640, 730), at(1350, 730))
  await expect(button(page, 'Flannel')).toBeVisible()
  await settle(page)
  await rub(hand, at(1336, 458), ...([[60, -206], [-74, -222], [-52, -112], [-104, -36], [30, -128], [112, -44]] as const).map(([x, y]) => onBaby(MAT, x, y)))
  await expect(button(page, 'rattle')).toBeVisible()
  await settle(page)
  await hand.drag(at(1336, 420), at(640, 600)) // Not the one the baby is thinking of.
  await expect(button(page, 'rattle')).toBeVisible()
  await settle(page)
  await hand.drag(at(1176, 420), at(640, 600))
  await expect(button(page, 'Powder')).toBeVisible()
  await settle(page)
  for (let i = 0; i < 3; i++) await hand.tap(at(1336, 420))
  await expect(button(page, 'Nappy 3')).toBeVisible()
  await settle(page)
  await hand.drag(at(1496, 420), at(640, 700))
  await settle(page)
  await hand.tap(at(528, 720))
  await hand.tap(at(752, 720))
}
async function play(page: Page, hand: Hand) {
  await hand.tap(at(1190, 372))
  for (let i = 0; i < 6; i++) {
    await expect(button(page, i % 2 ? 'Somebody under a blanket' : 'Baby')).toBeVisible()
    await hand.tap(at(590, 600))
  }
  await expect(button(page, 'Feather')).toBeEnabled({ timeout: 5000 })
  await hand.tap(at(1430, 372))
  const feather = at(990, 640)
  await settle(page)
  for (const spot of [at(750, 806), at(590, 733), at(590, 615), at(430, 806), at(722, 530)]) {
    await hand.drag(feather, spot)
    await settle(page)
  }
  await expect(button(page, 'Bubbles')).toBeEnabled({ timeout: 5000 })
  await hand.tap(at(1190, 604))
  await page.waitForTimeout(2500)
  for (const spot of [at(250, 640), at(330, 330), at(590, 230), at(840, 360), at(960, 610), at(1000, 830), at(590, 540)]) await hand.tap(spot)
  await expect(button(page, 'Blocks')).toBeEnabled({ timeout: 5000 })
  await hand.tap(at(1430, 604))
  await settle(page)
  for (const [from, to] of [[at(1150, 840), at(960, 830)], [at(1310, 850), at(960, 710)], [at(1460, 840), at(960, 600)], [at(230, 850), at(960, 500)]] as const) {
    await hand.drag(from, to)
    await settle(page)
  }
}
const HOMES = { toys: at(510, 440), books: at(900, 420), washing: at(1290, 430) }
const FLOOR = [['ball', 'toys', 500, 704], ['book star', 'books', 1340, 704], ['jumper', 'washing', 836, 868], ['duck', 'toys', 1172, 868], ['book moon', 'books', 668, 700], ['cuddly', 'toys', 1004, 704], ['trousers', 'washing', 1500, 864], ['block', 'toys', 500, 866], ['book fish', 'books', 1172, 702]] as const
async function tidy(page: Page, hand: Hand) {
  // Three times round: the baby takes two things out again.
  for (let round = 0; round < 3; round++) {
    for (const [name, home, x, y] of FLOOR) {
      if ((await button(page, name).count()) === 0) continue
      await expect(button(page, name)).toBeEnabled()
      await hand.drag(at(x, y), HOMES[home])
      await settle(page)
    }
    await page.waitForTimeout(1000)
  }
  await expect(button(page, 'Sock 3')).toBeVisible()
  await settle(page)
  for (const [from, to] of [[at(640, 866), at(1070, 676)], [at(990, 872), at(1420, 676)], [at(1340, 866), at(720, 676)]] as const) {
    await hand.drag(from, to)
    await settle(page)
  }
}
async function bed(page: Page, hand: Hand) {
  await hand.tap(at(1160, 470))
  for (let i = 0; i < 3; i++) {
    await expect(button(page, 'Turn the page')).toBeVisible()
    await settle(page)
    await hand.tap(at(1160, 470))
  }
  await expect(button(page, 'Hat box')).toBeEnabled()
  await hand.tap(at(1410, 676))
  await hand.tap(at(1130, 780))
  await expect(button(page, 'Teddy')).toBeVisible()
  await settle(page)
  await hand.drag(at(1130, 718), at(560, 640))
  await expect(button(page, 'Blanket')).toBeEnabled()
  await settle(page)
  await hand.drag(at(950, 430), at(500, 640))
  await expect(button(page, 'Blanket')).toHaveCount(0)
  for (let i = 0; i < 14; i++) await hand.tap(at(530, 200))
  await expect(mood(page)).toHaveAttribute('data-baby', 'sleep')
  await hand.tap(at(1460, 452))
}
const GAMES = { dress, dinner, bath, nappy, play, tidy, bed }

const KEPT: Partial<Record<keyof typeof GAMES, Record<string, unknown>>> = {
  dress: { outfit: { top: { style: 'tee' }, hat: { style: 'bunny' } } },
  bath: { hood: 'frog' },
  nappy: { nappy: 2 },
  bed: { teddy: 'bunny' },
}
for (const [id, finish] of Object.entries(GAMES)) {
  test(`${id}: from start to finish, and again`, async ({ page, hand }) => {
    test.setTimeout(90_000)
    await open(page, id)
    await finish(page, hand)
    await expect(ending(page)).toBeVisible({ timeout: 10_000 })
      expect(await made(page)).toMatchObject(KEPT[id as keyof typeof GAMES] ?? {})
    await expect(button(page, 'Again')).toBeEnabled()
    await button(page, 'Again').press('Enter')
    await expect(ending(page)).toHaveCount(0)
    await expect(button(page, 'Home')).toHaveCount(1)
  })
}

test('a miss drifts back, and nothing is lost', async ({ page, hand }) => {
  await open(page, 'tidy')
  await hand.drag(at(500, 704), HOMES.books) // A ball isn't a book.
  await settle(page)
  await expect(page.locator('[data-away]')).toHaveCount(0)
  await hand.drag(at(500, 704), at(800, 200))
  await settle(page)
  await hand.tap(at(500, 704)) // Picked up with one touch and put down with another.
  await hand.tap(HOMES.toys)
  await expect(page.locator('[data-away="ball"]')).toHaveCount(1)
})

test('clothes are kept as she goes, and leaving half way is harmless', async ({ page, hand }) => {
  await open(page, 'dress')
  await hand.drag(at(1288, 342), at(640, 600))
  await expect.poll(() => made(page)).toMatchObject({ outfit: { top: { style: 'tee' } } })
  const before = ((await made(page)) as { outfit: { top: { tint: number } } }).outfit.top.tint
  await settle(page)
  await hand.tap(at(610, 690)) // Touching the T-shirt changes its pattern.
  await expect.poll(async () => ((await made(page)) as { outfit: { top: { tint: number } } }).outfit.top.tint).not.toBe(before)
  await button(page, 'Home').press('Enter')
  await button(page, 'Bath Time').waitFor()
  await page.goto('/#/play/baby-dress')
  await expect(button(page, 'Take off the tee')).toBeVisible()
})

test('dressing up ends by itself if she never stops', async ({ page, hand }) => {
  test.setTimeout(60_000)
  await open(page, 'dress', { 'made:baby-house': { look: 1, outfit: { top: { style: 'tee', tint: 0 }, hat: { style: 'bunny', tint: 0 } } } })
  for (let i = 0; i < 40; i++) await hand.tap(at(610, 690))
  await expect(ending(page)).toHaveCount(0) // Never while she's busy.
  await expect(ending(page)).toBeVisible({ timeout: 10_000 })
})

test('foam runs out by itself if she never picks up the jug', async ({ page, hand }) => {
  test.setTimeout(60_000)
  await open(page, 'bath')
  await hand.tap(at(1006, 440))
  await expect(button(page, 'Bubble bath 1')).toBeVisible({ timeout: 6000 })
  await settle(page)
  for (const x of [1180, 1340, 1500]) {
    await hand.drag(at(x, 640), at(700, 560))
    await settle(page)
  }
  await settle(page)
  await rub(hand, at(1260, 670), ...([[84, -236], [58, -346], [-46, -368], [-72, -214], [-108, -102], [-26, -120], [46, -92], [104, -110]] as const).map(([x, y]) => onBaby(TUB, x, y)))
  for (let i = 0; i < 25; i++) await button(page, 'Foam').press('Enter')
  await expect(button(page, 'frog towel')).toBeVisible()
})

test('after playtime is up the round finishes, and only home is offered', async ({ page, hand }) => {
  await open(page, 'dress', timeUp())
  await dress(page, hand)
  await expect(ending(page).getByRole('button', { name: 'Home' })).toBeEnabled({ timeout: 10_000 })
  await expect(button(page, 'Again')).toHaveCount(0)
  await ending(page).getByRole('button', { name: 'Home' }).press('Enter')
  await expect(page.locator('[data-baby="sleep"]').first()).toBeVisible()
})

test('plays with reduced motion, no voice, no storage and no sound', async ({ page, hand }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    Object.defineProperty(window, 'AudioContext', { value: undefined })
  })
  await page.goto('/#/play/baby-play')
  await button(page, 'Home').waitFor()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
  await play(page, hand)
  await expect(ending(page)).toBeVisible({ timeout: 10_000 })
})
