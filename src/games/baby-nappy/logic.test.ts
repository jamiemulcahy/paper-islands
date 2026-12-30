import { describe, expect, it } from 'vitest'
import { bin, give, puff, PUFFS, putOn, start, tab, TOYS, wipe } from './logic.ts'

describe('a clean nappy', () => {
  it('needs both tabs, in either order', () => {
    const one = tab(start(), 1)
    expect(one.step).toBe('open')
    expect(tab(one, 1).step).toBe('open')
    expect(tab(one, 0).step).toBe('bin')
  })
  it('goes step by step to a fresh one', () => {
    let change = bin(tab(tab(start(), 0), 1))
    for (const mark of change.jam) change = wipe(change, mark, 40)
    expect(change.step).toBe('toy')
    for (const toy of TOYS) if (toy !== change.wish) expect(give(change, toy)).toBe(change)
    change = give(change, change.wish)
    for (let i = 0; i < PUFFS; i++) change = puff(change)
    change = putOn(change, 2)
    expect(change).toMatchObject({ step: 'fasten', nappy: 2, tabs: [false, false] })
    expect(tab(tab(change, 1), 0).step).toBe('done')
  })
  it('has a different wish next time', () => {
    expect(new Set([0, 1, 2].map((round) => start(round).wish)).size).toBe(TOYS.length)
  })
})
