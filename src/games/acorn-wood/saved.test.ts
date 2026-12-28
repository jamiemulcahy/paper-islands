import { describe, expect, it } from 'vitest'
import { MOST_TREES, NOTHING, parseSaved } from './saved.ts'

describe('what the wood remembers', () => {
  it('comes back as it was', () => {
    const saved = { ...NOTHING, trees: { meadow: 2, treetops: 0, stream: 1 }, golden: { ...NOTHING.golden, meadow: [true, false, true] }, walk: { path: 'stream', x: 4000 } }
    expect(parseSaved(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
  })
  it('mends anything odd', () => {
    expect(parseSaved(null)).toBe(null)
    expect(parseSaved({})).toEqual(NOTHING)
    expect(parseSaved({ trees: { meadow: 99, stream: 'x' }, golden: { meadow: [1, true] }, walk: { path: 'moon', x: 5 } })).toEqual({
      ...NOTHING,
      trees: { meadow: MOST_TREES, treetops: 0, stream: 0 },
      golden: { ...NOTHING.golden, meadow: [false, true, false] },
    })
  })
})
