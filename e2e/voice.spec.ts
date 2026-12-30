import type { Page } from '@playwright/test'
import { expect, seed, test } from './helpers.ts'

declare global {
  interface Window {
    heard: { seconds: number; loudest: number }[]
  }
}

/** Notes every sound longer than an effect that is actually started, and how loud its recording is. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    window.heard = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...when) {
      const samples = this.buffer?.getChannelData(0) ?? new Float32Array()
      const seconds = this.buffer?.duration ?? 0
      if (seconds > 0.55) window.heard.push({ seconds, loudest: samples.reduce((top, x) => Math.max(top, Math.abs(x)), 0) })
      return start.apply(this, when)
    }
  })
}

test('Pip says a recorded line when asked', async ({ page, hand }) => {
  await listen(page)
  const asked: string[] = []
  page.on('request', (request) => request.url().includes('.mp3') && asked.push(request.url()))
  await page.goto('/#/play/snowy-bells')
  await page.locator('[data-stage]').first().waitFor()
  await hand.tap({ x: 800, y: 60 }) // Sound needs a touch first.
  await expect.poll(() => page.evaluate(() => window.heard.length), { timeout: 25_000 }).toBeGreaterThan(0)
  const [line] = await page.evaluate(() => window.heard)
  expect(line?.seconds).toBeGreaterThan(1)
  expect(line?.loudest).toBeGreaterThan(0.3)
  expect(asked.some((url) => url.includes('snowy-bells.ring'))).toBe(true)
})

test('the voice switch keeps Pip quiet and fetches nothing', async ({ page, hand }) => {
  await listen(page)
  await seed(page, { 'setting:settings': { sound: true, voice: false, playtime: 0 } })
  const asked: string[] = []
  page.on('request', (request) => request.url().includes('.mp3') && asked.push(request.url()))
  await page.goto('/#/play/snowy-bells')
  await page.locator('[data-stage]').first().waitFor()
  await hand.tap({ x: 800, y: 60 })
  await page.waitForTimeout(3000)
  expect(asked).toEqual([])
  expect(await page.evaluate(() => window.heard)).toEqual([])
})
