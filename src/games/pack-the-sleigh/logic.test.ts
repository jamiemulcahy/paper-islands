import { describe, expect, it } from 'vitest'
import { distance, LOWEST_TARGET, MIN_TARGET } from '../../core/geometry.ts'
import {
  allPacked, BLANKET, currentLoad, drop, easeAfter, forSaving, isFull, isLastLoad, LEAN, LOADS, looseIn, makeLoad, nextLoad, nextMove, PANEL, parseProgress, parseSaved, resume, slotFor, slotUnder, startRound,
  touchSize, type Level, type Load, type Round,
} from './logic.ts'
import { bounds } from './shapes.ts'

const smaller = (load: Load) => load.presents.flatMap((present) => load.slots.filter((slot) => slot.shape === present.shape && slot.size > present.size).map((slot) => ({ present, slot })))

const LEVELS: Level[] = [0, 1, 2]
/** Every round number that gives a different set of recipes, with plenty of shuffles. */
const everyLoad: [string, Load, number, number][] = Array.from({ length: 60 }, (_, round) => round).flatMap((round) =>
  Array.from({ length: LOADS }, (_, index) => index).flatMap((index) => LEVELS.map((level): [string, Load, number, number] => [`round ${round}, load ${index}, level ${level}`, makeLoad(round, index, level), round, index])),
)
const roundWith = (load: Load, number = 0): Round => ({ number, loads: [load], packed: {}, loose: {}, misses: 0, ease: 0 })
const fits = (load: Load, id: string) => {
  const present = load.presents.find((piece) => piece.id === id)
  return load.slots.filter((slot) => slot.shape === present?.shape && slot.size === present.size)
}

function packAll(round: Round): Round {
  for (const { id } of currentLoad(round).presents) {
    const open = fits(currentLoad(round), id).find((slot) => !Object.values(round.packed).includes(slot.id))
    if (!open) throw new Error('nowhere to go')
    round = drop(round, id, open).round
  }
  return round
}

describe('every load', () => {
  it('can be packed in any order, with one present for every slot', () => {
    for (const [name, load] of everyLoad) {
      expect(load.presents.length, name).toBe(load.slots.length)
      for (const presents of [load.presents, [...load.presents].reverse()]) {
        const round = packAll(roundWith({ ...load, presents }))
        expect(isFull(round), name).toBe(true)
        expect(new Set(Object.values(round.packed)).size, name).toBe(load.slots.length)
      }
      expect(allPacked(load), name).toHaveLength(load.presents.length)
    }
  })
  it('has big targets, on the blanket, that don’t overlap', () => {
    for (const [name, load] of everyLoad) {
      const boxes = load.presents.map((piece) => ({ piece, box: bounds(piece.shape, piece.size, piece.tilt) }))
      for (const { piece, box } of boxes) {
        const reach = touchSize(piece) / 2
        expect(reach * 2, name).toBeGreaterThanOrEqual(MIN_TARGET)
        expect(piece.home.y + reach, name).toBeLessThanOrEqual(LOWEST_TARGET + 20)
        expect(piece.home.y + box.bottom, name).toBeLessThanOrEqual(LOWEST_TARGET)
        expect(piece.home.x + box.left, name).toBeGreaterThan(BLANKET.left)
        expect(piece.home.x + box.right, name).toBeLessThan(BLANKET.right)
      }
      boxes.slice(1).forEach(({ piece, box }, i) => {
        const before = boxes[i]
        if (!before) return
        expect(piece.home.x + box.left - (before.piece.home.x + before.box.right), name).toBeGreaterThan(20)
        expect(distance(piece.home, before.piece.home), name).toBeGreaterThanOrEqual((touchSize(piece) + touchSize(before.piece)) / 2)
      })
    }
  })
  it('has spaces of at least 160, side by side on the panel', () => {
    for (const [name, load] of everyLoad) {
      const boxes = load.spaces.map(({ shape, size, x, y }) => {
        const box = bounds(shape, size)
        expect(box.right - box.left, name).toBeGreaterThanOrEqual(MIN_TARGET)
        expect(box.bottom - box.top, name).toBeGreaterThanOrEqual(MIN_TARGET)
        expect(y + box.bottom, name).toBeCloseTo(PANEL.shelf, -1)
        return { left: x + box.left, right: x + box.right }
      })
      expect(boxes[0]?.left, name).toBeGreaterThan(PANEL.left)
      expect(boxes[boxes.length - 1]?.right, name).toBeLessThan(PANEL.right)
      boxes.slice(1).forEach((box, i) => expect(box.left - (boxes[i]?.right ?? 0), name).toBeGreaterThan(15))
    }
  })
  it('gives each present its own paper, and isn’t laid out as its own answer', () => {
    for (const [name, load] of everyLoad) {
      expect(new Set(load.presents.map((piece) => piece.wrap)).size, name).toBe(load.presents.length)
      const inOrder = load.presents.every((piece, i) => piece.shape === load.slots[i]?.shape && piece.size === load.slots[i]?.size)
      if (load.presents.length === 3) expect(inOrder, name).toBe(false)
    }
  })
  it('never settles in a space that doesn’t fit, even dead centre', () => {
    for (const [name, load] of everyLoad) {
      const round = roundWith(load)
      for (const { id } of load.presents) {
        const good = fits(load, id)
        for (const slot of load.slots) if (!good.includes(slot)) expect(slotFor(round, id, slot), `${name} ${id}`).toBeNull()
      }
    }
  })
  it('is the same every time', () => {
    for (const [, load, round, index] of everyLoad) expect(makeLoad(round, index, load.level)).toEqual(load)
  })
})

describe('letting go', () => {
  const load = makeLoad(0, 0, 0)
  const [first] = load.presents
  const id = first?.id ?? ''
  const [slot] = fits(load, id)
  const at = slot ?? { x: 0, y: 0 }

  it('forgives a near miss from any side', () => {
    for (let angle = 0; angle < 360; angle += 15) {
      const near = { x: at.x + Math.cos(angle) * 120, y: at.y + Math.sin(angle) * 120 }
      expect(drop(roundWith(load), id, near).landed).toBe(true)
    }
  })
  it('drifts back from odd places without counting it as a try', () => {
    for (const odd of [{ x: -500, y: 40 }, { x: 800, y: 60 }, { x: 1500, y: 500 }, { x: 700, y: 880 }]) {
      expect(drop(roundWith(load), id, odd)).toEqual({ round: roundWith(load), landed: false })
    }
    expect(drop(roundWith(load), 'no-such-present', at).landed).toBe(false)
  })
  it('lights the nearest open space whether or not the present fits', () => {
    for (const [name, each] of everyLoad) {
      const round = roundWith(each)
      for (const space of each.slots) expect(slotUnder(round, space)?.id, name).toBe(space.id)
      // Filled spaces no longer answer, and nowhere near the sleigh does either.
      const [present] = each.presents
      const [filled] = present ? fits(each, present.id) : []
      if (!present || !filled) throw new Error('nowhere to go')
      expect(slotUnder(drop(round, present.id, filled).round, filled)?.id, name).not.toBe(filled.id)
      expect(slotUnder(round, { x: 800, y: 60 }), name).toBeNull()
    }
  })
  it('stays put once packed', () => {
    const { round } = drop(roundWith(load), id, at)
    expect(drop(round, id, { x: 0, y: 0 })).toEqual({ round, landed: false })
  })
  it('lets either half go in either side, and the second take what’s left', () => {
    const halves = makeLoad(0, 2, 1)
    const pair = halves.presents.filter((piece) => piece.shape === 'half')
    const sides = halves.slots.filter((each) => each.shape === 'half')
    const [one, two] = pair
    const [left, right] = sides
    if (!one || !two || !left || !right) throw new Error('expected a pair')
    for (const [side, other] of [[left, right], [right, left]] as const) {
      const once = drop(roundWith(halves), one.id, side)
      expect(once.round.packed[one.id]).toBe(side.id)
      // Even let go right on top of the first.
      const twice = drop(once.round, two.id, side)
      expect(twice.round.packed[two.id]).toBe(other.id)
    }
  })
})

describe('a present in a space too big for it', () => {
  // The first load that has one: two sizes of the same shape.
  const [, load] = everyLoad.find(([, each]) => smaller(each).length > 0) ?? []
  const [pair] = load ? smaller(load) : []
  if (!load || !pair) throw new Error('expected two sizes of one shape')
  const { present, slot } = pair
  const [home] = fits(load, present.id)
  const owner = load.presents.find((piece) => fits(load, piece.id).includes(slot))
  if (!home || !owner) throw new Error('expected a home and an owner')
  const loose = drop(roundWith(load), present.id, slot)

  it('rests there, and that’s neither a try nor finished', () => {
    expect(loose).toEqual({ landed: true, round: { ...roundWith(load), loose: { [present.id]: slot.id } } })
    expect(slotUnder(loose.round, slot)?.id).toBe(slot.id)
  })
  it('comes out again: home, to its own space, or shifted where it lies', () => {
    expect(drop(loose.round, present.id, { x: 800, y: 60 })).toEqual({ round: roundWith(load), landed: false })
    expect(drop(loose.round, present.id, home).round).toMatchObject({ packed: { [present.id]: home.id }, loose: {} })
    expect(drop(loose.round, present.id, slot).round.loose).toEqual(loose.round.loose)
  })
  it('makes way for the one that belongs there', () => {
    expect(drop(loose.round, owner.id, slot)).toMatchObject({ landed: true, round: { packed: { [owner.id]: slot.id }, loose: {}, misses: 0 } })
  })
  it('is what the hand shows, going to its own space', () => {
    expect(nextMove(loose.round)).toEqual({ present, slot: home })
  })
  it('isn’t finished until everything is home', () => {
    let round = loose.round
    for (const { id } of load.presents.filter((piece) => piece.id !== present.id && piece.id !== owner.id)) round = drop(round, id, fits(load, id).find((each) => !Object.values(round.packed).includes(each.id)) ?? home).round
    expect(isFull(round)).toBe(false)
  })
  it('lies inside the space, on the bottom', () => {
    for (const [name, each] of everyLoad) for (const { present, slot } of smaller(each)) {
      const at = looseIn(slot, present)
      const box = bounds(present.shape, present.size, LEAN)
      const hole = bounds(slot.shape, slot.size)
      expect(at.y + box.bottom, name).toBeCloseTo(slot.y + hole.bottom, -1)
      expect(at.x + box.left, name).toBeGreaterThanOrEqual(slot.x + hole.left - 8)
      expect(at.x + box.right, name).toBeLessThanOrEqual(slot.x + hole.right + 8)
    }
  })
  it('never leaves her stuck, whatever goes where in whatever order', () => {
    const seen = new Set<string>()
    let states = 0
    for (const [name, each] of everyLoad) {
      const layout = JSON.stringify([each.presents.map(({ shape, size }) => [shape, size]), each.slots.map(({ shape, size }) => [shape, size])])
      if (seen.has(layout)) continue
      seen.add(layout)
      const start = roundWith(each)
      const known = new Set<string>()
      const queue = [start]
      for (let round = queue.pop(); round; round = queue.pop()) {
        const key = JSON.stringify([Object.entries(round.packed).sort(), Object.entries(round.loose).sort()])
        if (known.has(key)) continue
        known.add(key)
        states++
        // Following the hand from here always finishes, one present at a time.
        let helped = round
        for (let left = each.presents.length - Object.keys(round.packed).length; left > 0; left--) {
          const move = nextMove(helped)
          if (!move) throw new Error(`${name}: nothing to show`)
          helped = drop(helped, move.present.id, move.slot).round
        }
        expect(isFull(helped), name).toBe(true)
        for (const { id } of each.presents) for (const at of [...each.slots, { x: 800, y: 60 }]) queue.push({ ...drop(round, id, at).round, misses: 0 })
      }
    }
    expect(states).toBeGreaterThan(seen.size * 8)
  })
})

describe('a round', () => {
  it('is three loads, a little harder when it goes well', () => {
    let round = startRound(0, 0)
    expect(nextLoad(round)).toBe(round)
    for (let i = 1; i < LOADS; i++) round = nextLoad(packAll(round))
    expect(isLastLoad(round)).toBe(true)
    expect(round.loads.map((load) => load.level)).toEqual([0, 0, 1])
    round = packAll(round)
    expect(nextLoad(round)).toBe(round)
  })
  it('eases off after a struggle and stays put after a slip or two', () => {
    expect(easeAfter(1.5, 4)).toBe(0.5)
    expect(easeAfter(1.5, 1)).toBe(1.5)
    expect(easeAfter(0, 9)).toBe(0)
    expect(easeAfter(2.5, 0)).toBe(2.5)
  })
  it('notices a present tried in the wrong space', () => {
    const round = startRound(0, 0)
    const load = currentLoad(round)
    const id = load.presents[0]?.id ?? ''
    const wrong = load.slots.find((slot) => !fits(load, id).includes(slot))
    if (!wrong) throw new Error('expected a wrong space')
    expect(drop(round, id, wrong)).toMatchObject({ landed: false, round: { misses: 1, packed: {} } })
  })
})

describe('saving', () => {
  it('comes back the same', () => {
    let round = nextLoad(packAll(startRound(3, 1)))
    round = drop(round, currentLoad(round).presents[0]?.id ?? '', fits(currentLoad(round), currentLoad(round).presents[0]?.id ?? '')[0] ?? { x: 0, y: 0 }).round
    const saved = parseSaved(JSON.parse(JSON.stringify({ draft: forSaving(round), finished: { number: 2, levels: [0, 1, 2] } })))
    expect(saved?.draft && resume(saved.draft)).toEqual(round)
    expect(saved?.finished).toEqual({ number: 2, levels: [0, 1, 2] })
  })
  it('keeps a loose present loose, and ignores one that can’t be', () => {
    // Two sizes of one shape only turn up from the second load on.
    const [, load, number] = everyLoad.find(([, each, , index]) => index === 1 && smaller(each).length > 0) ?? []
    const [pair] = load ? smaller(load) : []
    if (!load || number === undefined || !pair) throw new Error('expected two sizes of one shape')
    const { round } = drop({ ...roundWith(load, number), loads: [makeLoad(number, 0, 0), load] }, pair.present.id, pair.slot)
    expect(round.loose).toEqual({ [pair.present.id]: pair.slot.id })
    const draft = forSaving(round)
    expect(resume(parseSaved({ draft })?.draft ?? draft)).toEqual(round)
    const odd = parseSaved({ draft: { ...draft, loose: { [pair.present.id]: 'slot-9', nobody: pair.slot.id } } })
    expect(odd?.draft?.loose).toEqual({})
    expect(parseSaved({ draft: { ...draft, loose: undefined } })?.draft?.loose).toEqual({})
  })
  it('turns anything else into something safe', () => {
    for (const raw of [null, 7, 'x', undefined]) expect(parseSaved(raw)).toBeNull()
    expect(parseSaved([])).toEqual({ draft: null, finished: null })
    expect(parseSaved({ draft: { number: -1, levels: [0] }, finished: { number: 1, levels: [0] } })).toEqual({ draft: null, finished: null })
    expect(parseSaved({ draft: { number: 0, levels: [0, 9] }, finished: { number: 0.5, levels: [0, 0, 0] } })).toEqual({ draft: null, finished: null })
    const odd = parseSaved({ draft: { number: 0, levels: [0], packed: { '0-0-0': 'slot-9', '0-0-1': 4, '0-0-2': 'slot-0', x: 'slot-1' }, misses: 'lots', ease: NaN } })
    expect(Object.keys(odd?.draft?.packed ?? {}).length).toBeLessThanOrEqual(1)
    expect(odd?.draft).toMatchObject({ misses: 0, ease: 0 })
    expect(parseProgress({ round: 'a', ease: 88 })).toEqual({ round: 0, ease: 0 })
    expect(parseProgress(null)).toBeNull()
  })
})
