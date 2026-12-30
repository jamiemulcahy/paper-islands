import { describe, expect, it } from 'vitest'
import { inside, makeMarks, rub } from './marks.ts'
import { EMPTY, LOOKS, lookOf, MOST_PHOTOS, parseHouse } from './saved.ts'
import { parseOutfit, SLOTS, STYLES, TINTS } from './wardrobe.ts'

describe('what is saved', () => {
  it('survives anything at all in storage', () => {
    for (const raw of [null, undefined, 3, 'house', []]) expect(() => parseHouse(raw)).not.toThrow()
    expect(parseHouse({})).toEqual(EMPTY)
    expect(parseHouse({ look: 99, outfit: 'none', photos: 'no', nappy: -1, hood: 'cat', teddy: 7 })).toEqual(EMPTY)
    expect(parseHouse({ look: 1.5 })?.look).toBeNull()
  })
  it('comes back as it was', () => {
    const made = { look: 4, outfit: { hat: { style: 'dino', tint: 2 } }, photos: [{ extra: { style: 'cape', tint: 1 } }], nappy: 2, hood: 'frog', teddy: 'bear' }
    expect(parseHouse(JSON.parse(JSON.stringify(made)))).toEqual(made)
  })
  it('keeps only a few photos', () => {
    expect(parseHouse({ photos: Array.from({ length: 9 }, () => ({})) })?.photos).toHaveLength(MOST_PHOTOS)
  })
  it('always has a baby to show', () => {
    expect(lookOf(EMPTY)).toBe(LOOKS[0])
    for (let look = 0; look < LOOKS.length; look++) expect(lookOf({ ...EMPTY, look })).toBe(LOOKS[look])
  })
})

describe('clothes', () => {
  it('drops what it does not know and keeps the rest', () => {
    expect(parseOutfit({ hat: { style: 'fez', tint: 1 }, top: { style: 'tee', tint: 7 }, feet: { style: 'paws' }, wings: {} })).toEqual({ top: { style: 'tee', tint: 7 % TINTS.length }, feet: { style: 'paws', tint: 0 } })
  })
  it('each go in one place, and no two colourings share a pattern', () => {
    const all = SLOTS.flatMap((slot) => [...STYLES[slot]])
    expect(new Set(all).size).toBe(all.length)
    expect(new Set(TINTS.map((tint) => tint.pattern)).size).toBe(TINTS.length)
  })
})

describe('mud and jam', () => {
  const marks = makeMarks([[0, -300, 1], [100, -50, 1]])
  it('rubs out only what is touched', () => {
    expect(rub(marks, { x: 5, y: -290 }, 40)).toHaveLength(1)
    expect(rub(marks, { x: 600, y: 0 }, 40)).toBe(marks)
  })
  it('knows the head from the body, and the stage from the baby', () => {
    expect(marks.map((mark) => mark.head)).toEqual([true, false])
    expect(inside({ x: 220, y: 380 }, { x: 100, y: 500, scale: 1.2 })).toEqual({ x: 100, y: -100 })
  })
})
