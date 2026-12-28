import { describe, expect, it } from 'vitest'
import { distance } from '../../core/geometry.ts'
import { chooseTarget, drop, enough, FIRST_SKILL, forSaving, foundHard, FULL, give, GUESTS, learn, nextVisitor, parseSaved, parseSkill, resume, spares, startRound, VISITS, type Round, type Skill } from './logic.ts'
import { restOn, SHAPES, SPACING } from './shapes.ts'

/** The same numbers every time. */
function dice(seed: number) {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}
function must<T>(value: T | null): T {
  if (value === null) throw new Error('expected something')
  return value
}
const fresh = (round: Round, icing = 0) => round.dish[icing]?.id ?? ''
const asking = (target: number): Round => ({ ...startRound(FIRST_SKILL, { random: dice(3) }), target })
function add(round: Round, count: number): Round {
  for (let i = 0; i < count; i++) round = must(drop(round, fresh(round, i % 4), { x: 0, y: 20 }))
  return round
}
const slots = (round: Round) => round.placed.map((button) => button.slot).sort((a, b) => a - b)

describe('where buttons rest', () => {
  it.each(SHAPES)('stays where she puts it on the %s, if there is room', (shape) => {
    expect(restOn(shape, { x: 3, y: 51 }, [])).toEqual({ x: 3, y: 51 })
  })
  it.each(SHAPES)('keeps twelve buttons apart on the %s, wherever she drops them', (shape) => {
    for (let seed = 1; seed < 60; seed++) {
      const random = dice(seed * 7919)
      let round: Round = { ...asking(10), shapes: [shape, ...SHAPES.filter((other) => other !== shape)] }
      for (let i = 0; i < FULL; i++) {
        // All in one place, then all over.
        const at = seed === 1 ? { x: 0, y: 20 } : must(restOn(shape, { x: (random() - 0.5) * 380, y: (random() - 0.5) * 380 }, []) ?? { x: 0, y: 20 })
        round = must(drop(round, fresh(round, i % 4), at))
        expect(round.placed).toHaveLength(i + 1)
        round.placed.forEach((one, j) => round.placed.slice(j + 1).forEach((other) => expect(distance(one, other)).toBeGreaterThanOrEqual(SPACING)))
      }
      // The same twelve come back after leaving.
      const back = must(must(parseSaved(JSON.parse(JSON.stringify({ draft: forSaving(round), finished: null })))).draft)
      expect(back.buttons).toEqual(forSaving(round).buttons)
    }
  })
  it('pulls a near miss on to the biscuit, and lets a far one go', () => {
    expect(restOn('heart', { x: 260, y: -60 }, [])?.x).toBeLessThan(200)
    expect(restOn('heart', { x: 420, y: 0 }, [])).toBeNull()
  })
})

describe('counting buttons on', () => {
  it('lights one dot for each button, in order, and refills the dish', () => {
    const round = add(asking(4), 3)
    expect(slots(round)).toEqual([0, 1, 2])
    expect(round.dish.map((button) => button.icing)).toEqual([0, 1, 2, 3])
    const ids = [...round.dish, ...round.placed].map((button) => button.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('moves a button without counting it again', () => {
    const round = add(asking(3), 1)
    const moved = must(drop(round, round.placed[0]?.id ?? '', { x: -40, y: 60 }))
    expect(moved.placed).toEqual([expect.objectContaining({ x: -40, y: 60, slot: 0 })])
  })
  it('takes a button off, puts out its dot, and fills that dot next', () => {
    const round = add(asking(3), 3)
    const off = must(drop(round, round.placed[1]?.id ?? '', { x: 480, y: 0 }))
    expect(slots(off)).toEqual([0, 2])
    expect(off.dish).toHaveLength(4)
    expect(slots(add(off, 1))).toEqual([0, 1, 2])
  })
  it('lets a spare take over the dot of a button she takes off', () => {
    const round = add(asking(2), 3)
    const off = must(drop(round, round.placed[0]?.id ?? '', { x: 480, y: 0 }))
    expect(slots(off)).toEqual([0, 1])
    expect(spares(off)).toHaveLength(0)
  })
  it('drifts back when dropped away from the biscuit, when the biscuit is full, or for a piece it doesn’t know', () => {
    const round = asking(3)
    expect(drop(round, fresh(round), { x: -520, y: 0 })).toBeNull()
    expect(drop(round, 'nonsense', { x: 0, y: 0 })).toBeNull()
    const full = add(round, FULL)
    expect(drop(full, fresh(full), { x: 0, y: 0 })).toBeNull()
  })
})

describe('giving it to the visitor', () => {
  it('never finishes by itself', () => {
    const round = add(asking(2), 2)
    expect(enough(round)).toBe(true)
    expect(round.served).toHaveLength(0)
  })
  it('waits kindly if there are too few, until another lands', () => {
    const early = give(add(asking(3), 2))
    expect(early.given).toBe(false)
    expect(early.round).toMatchObject({ short: true, helped: true, served: [] })
    expect(early.round.placed).toHaveLength(2)
    expect(add(early.round, 1)).toMatchObject({ short: false, helped: true })
  })
  it('gives the visitor exactly what was asked for, and the spares are left over', () => {
    const { given, round } = give(add(asking(2), 5))
    expect(given).toBe(true)
    expect(round.served[0]?.buttons).toHaveLength(2)
    expect(spares(round)).toHaveLength(3)
  })
  it('sees four different visitors with four different biscuits', () => {
    for (let seed = 1; seed < 40; seed++) {
      const random = dice(seed)
      let round = startRound({ reach: 5, run: 0, rounds: 4 }, { last: 'fox', random })
      expect(round.guests[0]).not.toBe('fox')
      const asked = []
      for (let i = 0; i < VISITS; i++) {
        asked.push(round.target)
        round = nextVisitor(give(add(round, round.target)).round, { reach: 5, run: 0, rounds: 4 }, random)
      }
      expect(new Set(round.served.map((made) => made.guest)).size).toBe(VISITS)
      expect(new Set(round.served.map((made) => made.shape)).size).toBe(VISITS)
      for (let i = 1; i < VISITS; i++) expect(asked[i]).not.toBe(asked[i - 1])
    }
  })
})

describe('how far the numbers reach', () => {
  const times = (skill: Skill, count: number, target: (skill: Skill) => number, smooth: boolean) => {
    for (let i = 0; i < count; i++) skill = learn(skill, target(skill), smooth)
    return skill
  }
  const top = (skill: Skill) => skill.reach
  it('starts with one, then stays within three', () => {
    expect(chooseTarget(FIRST_SKILL, null, true)).toBe(1)
    for (let seed = 1; seed < 50; seed++) expect(chooseTarget(FIRST_SKILL, 1, false, dice(seed))).toBeLessThanOrEqual(3)
  })
  it('stretches after two smooth ones near the top, but only to five at first', () => {
    expect(times(FIRST_SKILL, 1, top, true).reach).toBe(3)
    expect(times(FIRST_SKILL, 2, top, true).reach).toBe(4)
    expect(times(FIRST_SKILL, 30, top, true).reach).toBe(5)
    expect(times(FIRST_SKILL, 30, () => 1, true).reach).toBe(3)
    expect(times({ ...FIRST_SKILL, rounds: 3 }, 30, top, true).reach).toBe(6)
    expect(times({ ...FIRST_SKILL, rounds: 9 }, 30, top, true).reach).toBe(10)
  })
  it('eases back after two struggles in a row, never below three', () => {
    const five = { reach: 5, run: 0, rounds: 2 }
    expect(times(five, 1, top, false).reach).toBe(5)
    expect(times(five, 2, top, false).reach).toBe(4)
    expect(times(five, 20, top, false).reach).toBe(3)
  })
  it('never asks for more straight after one she found hard, too many buttons included', () => {
    for (let reach = 3; reach <= 10; reach++)
      for (let target = 1; target <= reach; target++)
        for (let seed = 1; seed < 12; seed++) {
          const skill = { reach, run: 0, rounds: 9 }
          const early = give(asking(target)).round
          const helped = give(add(early, target)).round
          const over = give(add(asking(target), target + 1)).round
          for (const hard of [helped, over]) {
            expect(foundHard(hard)).toBe(true)
            const next = nextVisitor(hard, skill, dice(seed)).target
            expect(next).toBeLessThanOrEqual(Math.max(1, target - 1))
            expect(startRound(skill, { tooMany: target, random: dice(seed) }).target).toBeLessThanOrEqual(Math.max(1, target - 1))
          }
        }
    expect(foundHard(give(add(asking(3), 3)).round)).toBe(false)
  })
  it('only ever asks for one to ten', () => {
    for (let reach = 3; reach <= 10; reach++)
      for (let last = 1; last <= 10; last++)
        for (let seed = 1; seed < 12; seed++) {
          const target = chooseTarget({ reach, run: 0, rounds: 9 }, last, seed % 2 === 0, dice(seed))
          expect(target).toBeGreaterThanOrEqual(1)
          expect(target).toBeLessThanOrEqual(reach)
          expect(target).not.toBe(last)
        }
  })
})

describe('saving', () => {
  it('comes back to the same visitor, number and buttons', () => {
    const served = give(add(asking(1), 1)).round
    const round = add({ ...nextVisitor(served, FIRST_SKILL, dice(5)), target: 3 }, 2)
    const back = resume(must(must(parseSaved(JSON.parse(JSON.stringify({ draft: forSaving(round), finished: null })))).draft))
    expect(back).toMatchObject({ guests: round.guests, shapes: round.shapes, served: round.served, target: 3 })
    expect(slots(back)).toEqual([0, 1])
    const ids = [...add(back, 4).placed, ...back.dish].map((button) => button.id)
    expect(new Set(ids).size).toBeGreaterThanOrEqual(6)
  })
  it.each([null, 7, 'text', [], {}, { draft: {}, finished: 'x' }, { draft: { guests: ['fox', 'fox', 'fox', 'fox'], shapes: SHAPES, served: [], target: 2 } }, { draft: { guests: GUESTS.slice(0, 4), shapes: SHAPES, served: [], target: 99 } }])(
    'turns nonsense into nothing: %j',
    (raw) => {
      const saved = parseSaved(raw)
      expect(saved === null || (saved.draft === null && saved.finished === null)).toBe(true)
    },
  )
  it('drops broken buttons and keeps the rest', () => {
    const buttons = [{ icing: 1, x: 0, y: 30 }, { icing: 9, x: 0, y: 0 }, { icing: 0, x: 9999, y: 0 }, null]
    expect(parseSaved({ finished: [{ guest: 'owl', shape: 'star', buttons }, { guest: 'dragon' }] })?.finished).toEqual([{ guest: 'owl', shape: 'star', buttons: [{ icing: 1, x: 0, y: 30 }] }])
  })
  it('checks the difficulty too', () => {
    expect(parseSkill({ reach: 4, run: 1, rounds: 2 })).toEqual({ reach: 4, run: 1, rounds: 2 })
    expect(parseSkill({ reach: 40, rounds: 2 })).toBeNull()
    expect(parseSkill(null)).toBeNull()
  })
})
