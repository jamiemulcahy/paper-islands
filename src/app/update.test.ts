import { describe, expect, it } from 'vitest'
import { filesIn, isNews, parseReloaded } from './update.ts'

const page = (js: string, css = 'a') =>
  `<link rel="icon" href="./icon-192.png" /><script type="module" crossorigin src="./assets/index-${js}.js"></script><link rel="stylesheet" crossorigin href="./assets/index-${css}.css">`

describe('updates', () => {
  it('knows a version by its built files', () => {
    expect(filesIn(page('one'))).toEqual(['./assets/index-a.css', './assets/index-one.js'])
    expect(filesIn(page('one', 'b'))).not.toEqual(filesIn(page('one')))
  })

  it('sees no version in development, or in some other page such as a Wi-Fi sign-in', () => {
    expect(filesIn('<script type="module" src="/src/main.tsx"></script>')).toEqual([])
    expect(isNews('', 'one', null, 0)).toBe(false)
    expect(isNews('two', '', null, 0)).toBe(false)
  })

  it('never goes round in circles', () => {
    const last = { to: 'two', at: 1000, welcomed: [] }
    expect(isNews('one', 'one', null, 2000)).toBe(false)
    expect(isNews('two', 'one', null, 2000)).toBe(true)
    expect(isNews('two', 'one', last, 2000)).toBe(false)
    expect(isNews('three', 'one', last, 2000)).toBe(true)
    expect(isNews('two', 'one', last, 1000 + 11 * 60_000)).toBe(true)
  })

  it('copes with a missing or broken note', () => {
    for (const text of [null, '', '{', '3', '{"to":1}', '{"to":"a","at":1}']) expect(parseReloaded(text)).toBeNull()
    expect(parseReloaded('{"to":"a","at":1,"welcomed":["start",2]}')).toEqual({ to: 'a', at: 1, welcomed: ['start'] })
  })
})
