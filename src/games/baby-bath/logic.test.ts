import { describe, expect, it } from 'vitest'
import { fill, FULL, pour, POURS, rinse, scrub, shape, shapeOf, SHAPES, START, wrap } from './logic.ts'

describe('bath time', () => {
  let foamy = fill(START)
  for (let i = 0; i < POURS; i++) foamy = pour(foamy, i)
  for (const mark of START.mud) foamy = scrub(foamy, mark, 40)

  it('fills, bubbles and scrubs until every smudge has gone', () => {
    expect(foamy.poured).toEqual([0, 1, 2])
    expect(foamy.mud).toHaveLength(0)
    expect(foamy.step).toBe('foam')
  })
  it('lets the same bottle go in more than once', () => {
    expect(pour(pour(fill(START), 1), 1).poured).toEqual([1, 1])
  })
  it('makes each foam shape in turn, and the foam runs out in the end', () => {
    let bath = foamy
    expect(shapeOf(bath)).toBeNull()
    const seen = SHAPES.map(() => shapeOf((bath = shape(bath))))
    expect(seen).toEqual(SHAPES)
    for (let i = 0; i < FULL; i++) bath = shape(bath)
    expect(bath.step).toBe('towel')
  })
  it('ends snug in a towel', () => {
    expect(wrap(rinse(foamy), 'frog')).toMatchObject({ step: 'done', hood: 'frog' })
    expect(wrap(foamy, 'frog')).toBe(foamy)
  })
})
