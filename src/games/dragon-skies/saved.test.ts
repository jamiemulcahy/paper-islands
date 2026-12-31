import { describe, expect, it } from 'vitest'
import { NOTHING, parseSaved } from './saved.ts'

describe('what is saved', () => {
  it('survives a round trip', () => {
    const made = { coat: 3, lamps: { ...NOTHING.lamps, stars: [0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0, 1] } }
    expect(parseSaved(JSON.parse(JSON.stringify(made)))).toEqual(made)
  })
  it('turns anything at all into something safe', () => {
    for (const raw of [null, 4, 'x']) expect(parseSaved(raw)).toBeNull()
    for (const raw of [{}, [], { coat: 99, lamps: { valley: [1, 2], peaks: 'x', stars: Array.from({ length: 12 }, () => 9) } }, { coat: 1.5, lamps: 3 }]) expect(parseSaved(raw)).toEqual(NOTHING)
  })
})
