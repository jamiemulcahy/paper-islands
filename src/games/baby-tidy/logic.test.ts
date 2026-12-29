import { describe, expect, it } from 'vitest'
import { FLOOR, homeOf, howMany, MISCHIEF, pair, PAIRS, prank, putAway, start, THINGS, upToSomething, type Home } from './logic.ts'

describe('tidying up', () => {
  it('only takes a thing where it belongs', () => {
    const tidy = start(0)
    expect(putAway(tidy, 'ball', 'books')).toBe(tidy)
    expect(putAway(tidy, 'ball', 'toys').away).toEqual(['ball'])
  })
  it('always ends, however much the baby helps', () => {
    for (const round of [0, 1, 2, 9]) {
      let tidy = start(round)
      expect(tidy.floor).toHaveLength(howMany(round))
      let moves = 0
      while (tidy.step === 'sort' && moves++ < 50) {
        const [id] = tidy.floor
        if (id) tidy = putAway(tidy, id, homeOf(id))
        if (upToSomething(tidy)) tidy = prank(tidy)
      }
      expect(tidy.pranks).toBe(MISCHIEF.length)
      expect(moves).toBe(howMany(round) + MISCHIEF.length)
      for (const sock of [...tidy.socks].reverse()) tidy = pair(tidy, sock, sock)
      expect(tidy.step).toBe('done')
    }
  })
  it('matches a sock only with its twin', () => {
    const tidy = { ...start(0), step: 'socks' as const }
    const [a = 0, b = 0] = tidy.socks
    expect(pair(tidy, a, b)).toBe(tidy)
    expect(new Set(tidy.socks).size).toBe(PAIRS)
  })
  it('has every home in use from the first go, and a place on the floor for everything', () => {
    expect(new Set(start(0).floor.map(homeOf))).toEqual(new Set<Home>(['toys', 'books', 'washing']))
    expect(FLOOR).toHaveLength(THINGS.length)
    FLOOR.forEach((a, i) => FLOOR.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(160)))
  })
})
