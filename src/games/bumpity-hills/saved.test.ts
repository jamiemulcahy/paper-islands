import { describe, expect, it } from 'vitest'
import { NOTHING, parseSaved } from './saved.ts'

describe('what is saved', () => {
  it('survives a round trip', () => {
    const made = { ...NOTHING, car: 'boot' as const, pace: 2, photos: { ...NOTHING.photos, moon: { car: 'rocket' as const, paint: 1, muddy: true, order: [0, 2, 1, 3] } } }
    expect(parseSaved(JSON.parse(JSON.stringify(made)))).toEqual(made)
  })
  it('turns anything at all into something safe', () => {
    for (const raw of [null, 4, 'x']) expect(parseSaved(raw)).toBeNull()
    for (const raw of [{}, [], { car: 'tank', paints: { boot: 99 }, photos: { farm: { car: 'boot', paint: 0, order: [0, 0, 1, 2] }, moon: 3 }, pace: -4 }]) expect(parseSaved(raw)).toEqual(NOTHING)
  })
})
