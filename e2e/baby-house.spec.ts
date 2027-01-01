import type { Page } from '@playwright/test'
import { expect, pointings, saved, seed, test, timeUp } from './helpers.ts'

const ROOMS = ['Dressing Up', 'Bedtime', 'Bath Time', 'Clean Nappy', 'Playtime', 'Dinner Time', 'Tidy Up']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const babies = (page: Page) => page.getByRole('button', { name: /^Baby \d$/ })
const outfit = { hat: { style: 'crown', tint: 1 }, top: { style: 'dress', tint: 4 } }
const mine = { 'made:baby-house': { look: 2, outfit, photos: [outfit], nappy: 1, hood: 'duck', teddy: 'bear' } }

test('from the start page she chooses a baby, and every room is open', async ({ page, hand }) => {
  await page.goto('/')
  await button(page, 'The Baby House').press('Enter') // One of the far ones: it sets off for the front.
  await button(page, 'The Baby House').press('Enter')
  await expect(babies(page)).toHaveCount(6)
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
  await hand.tap({ x: 870, y: 720 })
  for (const room of ROOMS) await expect(button(page, room)).toBeVisible()
  await expect.poll(() => saved(page, 'made:baby-house')).toMatchObject({ look: 4 })
  await page.reload()
  await expect(button(page, 'Dressing Up')).toBeVisible() // Not asked again.
  await expect(babies(page)).toHaveCount(0)
})

test('she can swap babies at the pram, and the clothes stay', async ({ page, hand }) => {
  await seed(page, mine)
  await page.goto('/#/world/baby-house')
  await button(page, 'Bath Time').waitFor()
  await hand.tap({ x: 120, y: 810 })
  await expect(babies(page)).toHaveCount(6)
  await hand.tap({ x: 450, y: 320 })
  await expect(button(page, 'Bath Time')).toBeVisible()
  expect(await saved(page, 'made:baby-house')).toMatchObject({ look: 0, outfit })
})

test('every room leads to its game, and home leads back to the house', async ({ page, hand }) => {
  await seed(page, mine)
  await page.goto('/#/world/baby-house')
  for (const [x, y, id] of [[600, 270, 'dress'], [960, 270, 'bed'], [430, 500, 'bath'], [780, 500, 'nappy'], [1130, 500, 'play'], [430, 740, 'dinner'], [1130, 740, 'tidy']] as const) {
    await button(page, 'Bath Time').waitFor()
    await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
    await hand.tap({ x, y })
    await expect(page).toHaveURL(new RegExp(`#/play/baby-${id}$`))
    await button(page, 'Home').press('Enter')
    await expect(page).toHaveURL(/#\/world\/baby-house$/)
  }
})

test('what she chose is on show, and everything in the garden answers', async ({ page, hand }) => {
  await seed(page, { ...mine, 'setting:baby-name': 'Button' })
  await page.goto('/#/world/baby-house')
  await expect(page.locator('[data-baby-name]').first()).toHaveText('Button')
  await expect(page.locator('[data-photo]')).toHaveCount(1)
  for (const mood of ['giggle', 'raspberry', 'surprise', 'happy']) {
    await hand.tap({ x: 1470, y: 760 })
    await expect(page.locator(`.layer [data-baby="${mood}"]`).last()).toBeVisible()
  }
  await hand.tap({ x: 1450, y: 540 })
  await hand.tap({ x: 780, y: 760 })
  await expect(page).toHaveURL(/#\/world\/baby-house$/)
})

test('Pip offers a room once, and not when she comes back', async ({ page }) => {
  const pointed = await pointings(page)
  await seed(page, mine)
  await page.goto('/#/world/baby-house')
  await expect.poll(pointed, { timeout: 5000 }).toBe(1)
  await button(page, 'All the worlds').press('Enter')
  await button(page, 'The Baby House').press('Enter') // One of the far ones: it sets off for the front.
  await button(page, 'The Baby House').press('Enter')
  await button(page, 'Bath Time').waitFor()
  const before = await pointed()
  await page.waitForTimeout(3000)
  expect(await pointed()).toBe(before)
})

test('when playtime is over the baby is tucked up, even one not chosen yet', async ({ page }) => {
  await seed(page, timeUp())
  await page.goto('/#/world/baby-house')
  await expect(page.locator('[data-baby="sleep"]').first()).toBeVisible()
  await expect(babies(page)).toHaveCount(0)
  for (const room of ROOMS) await expect(button(page, room)).toHaveCount(0)
  await page.goto('/#/play/baby-bath')
  await expect(page).toHaveURL(/#\/world\/baby-house$/)
})

test('a grown-up can type the baby’s name, and it stays on this device', async ({ page }) => {
  await page.addInitScript(() => (Math.random = () => 0)) // Four plus six.
  await seed(page, mine)
  await page.goto('/#/world/baby-house')
  await button(page, 'Bath Time').waitFor()
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
  const gate = await page.getByRole('button', { name: /^Grown-ups/ }).boundingBox()
  await page.mouse.move((gate?.x ?? 0) + 20, (gate?.y ?? 0) + 20)
  await page.mouse.down()
  await page.waitForTimeout(3200)
  await page.mouse.up()
  for (const digit of ['1', '0']) await button(page, digit).click()
  await page.getByLabel('The baby’s name').fill('Pickle')
  await button(page, 'Done').click()
  await expect(page.locator('[data-baby-name]').first()).toHaveText('Pickle')
  expect(await saved(page, 'setting:baby-name')).toBe('Pickle')
})

test('works upright, on a phone, with reduced motion, no voice and no storage', async ({ page, hand }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
    Object.defineProperty(window, 'AudioContext', { value: undefined })
  })
  await page.goto('/#/world/baby-house')
  await expect(babies(page)).toHaveCount(6)
  await expect(page.locator('.curtain[data-shut]')).toHaveCount(0)
  await hand.tap({ x: 870, y: 320 })
  for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size)
    await button(page, 'Bath Time').waitFor()
    await hand.tap({ x: 430, y: 500 })
    await expect(page).toHaveURL(/baby-bath$/)
    await button(page, 'Home').press('Enter')
    await expect(page).toHaveURL(/baby-house$/)
  }
})
