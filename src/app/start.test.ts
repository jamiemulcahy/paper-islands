import { describe, expect, it } from 'vitest'
import { LOWEST_TARGET, MIN_TARGET } from '../core/geometry.ts'
import { FEWEST_WORLDS, hitOf, islandAt, isNear, layoutFor, MOST_WORLDS, placesFrom, seaBands, seaRows, spotOf } from './start-layout.ts'
import { restAfter, Voyage } from './voyage.ts'

const bays = [false, true].flatMap((upright) => Array.from({ length: MOST_WORLDS - FEWEST_WORLDS + 1 }, (_, i) => ({ upright, count: FEWEST_WORLDS + i, layout: layoutFor(upright) })))
const all = (count: number) => Array.from({ length: count }, (_, i) => i)

describe('the bay', () => {
  it('always shows every island, whole, and big enough to touch', () => {
    for (const { upright, count, layout } of bays) {
      for (const turn of all(count)) {
        for (const i of all(count)) {
          const hit = hitOf(spotOf(i, turn, count, layout))
          expect(Math.min(hit.width, hit.height)).toBeGreaterThanOrEqual(MIN_TARGET)
          expect(hit.x).toBeGreaterThanOrEqual(0)
          expect(hit.x + hit.width).toBeLessThanOrEqual(1600)
          expect(hit.y + hit.height).toBeLessThanOrEqual(upright ? layout.view.bottom : LOWEST_TARGET)
        }
      }
    }
  })

  it('finds the island she means, even where they crowd together', () => {
    for (const { count, layout } of bays) {
      for (const turn of all(count)) {
        const spots = all(count).map((i) => spotOf(i, turn, count, layout))
        spots.forEach((spot, i) => expect(islandAt({ x: spot.x, y: spot.y - 225 * spot.scale }, spots, layout)).toBe(i))
      }
      expect(islandAt({ x: 800, y: layout.view.bottom - 60 }, all(count).map((i) => spotOf(i, 0, count, layout)), layout)).toBe(-1)
    }
  })

  it('has three near islands, and the same neighbours all the way round', () => {
    for (const { count, layout } of bays) {
      for (const turn of [0, 3, count - 1, count, count * 5 + 2, -1]) {
        expect(all(count).filter((i) => isNear(i, turn, count))).toHaveLength(3)
        const x = (place: number) => spotOf((((turn + place) % count) + count) % count, turn, count, layout).x
        expect(x(-1)).toBeLessThan(x(0))
        expect(x(0)).toBeLessThan(x(1))
      }
    }
  })

  it('moves every island smoothly, with no jumps, right round the back', () => {
    for (const { count, layout } of bays) {
      for (const i of all(count)) {
        for (let turn = 0; turn < count; turn += 0.02) {
          const [a, b] = [spotOf(i, turn, count, layout), spotOf(i, turn + 0.02, count, layout)]
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(35)
          expect(Math.abs(a.scale - b.scale)).toBeLessThan(0.03)
        }
      }
    }
  })

  it('goes the short way round', () => {
    expect(placesFrom(4, 0, 5)).toBe(-1)
    expect(placesFrom(2, 0, 5)).toBe(2)
    expect(placesFrom(0, 7, 5)).toBe(-2)
  })

  it('has moving sea over the still sea, from under the sun to past the bottom of the view', () => {
    for (const upright of [false, true]) {
      const layout = layoutFor(upright)
      const bands = seaBands(layout)
      const rows = bands.flatMap((band) => band.rows)
      expect(rows).toEqual(seaRows(layout.horizon).filter((row) => row.y >= (rows[0]?.y ?? 0) && row.y <= (rows[rows.length - 1]?.y ?? 0)))
      expect(bands[bands.length - 1]?.bottom).toBeGreaterThan(layout.view.bottom - 20)
      expect(bands.map((band) => band.slide)).toEqual(bands.map((band) => band.slide).sort((a, b) => a - b))
    }
  })
})

describe('sailing', () => {
  const after = (voyage: Voyage, seconds: number) => {
    let arrived = false
    for (let t = 0; t < seconds; t += 1 / 60) arrived = voyage.advance(1 / 60)
    return arrived
  }
  /** Sets off without a screen to draw on. */
  const bound = (goal: number, from = 0) => {
    const voyage = new Voyage(from)
    voyage.goal = goal
    return voyage
  }

  it('gets there soon, without overshooting', () => {
    for (const goal of [1, -1, 2, 6]) {
      const voyage = bound(goal)
      let furthest = 0
      for (let t = 0; t < 3.4; t += 1 / 60) {
        voyage.advance(1 / 60)
        furthest = Math.max(furthest, Math.abs(voyage.turn))
      }
      expect(voyage.turn).toBe(goal)
      expect(furthest).toBeLessThanOrEqual(Math.abs(goal) + 0.002)
    }
    expect(after(bound(1), 1.8)).toBe(true)
  })

  it('takes the same path on a slow screen', () => {
    const [quick, slow] = [bound(2), bound(2)]
    for (let i = 0; i < 40; i++) quick.advance(1 / 60)
    for (let i = 0; i < 20; i++) slow.advance(1 / 30)
    expect(slow.turn).toBeCloseTo(quick.turn, 3)
  })

  it('a real swipe always goes somewhere, a nudge doesn’t, and a flick goes further', () => {
    expect(restAfter(0, 0.3, 0)).toBe(1)
    expect(restAfter(0, -0.3, 0)).toBe(-1)
    expect(restAfter(0, 0.03, 0)).toBe(0)
    expect(restAfter(3, 3.4, 6)).toBe(5)
    expect(restAfter(0, 0.5, 90)).toBeLessThanOrEqual(5)
    expect(restAfter(0, 1.9, 0)).toBe(2)
  })
})
