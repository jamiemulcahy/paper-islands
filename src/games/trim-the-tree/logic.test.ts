import { describe, expect, it } from 'vitest'
import { drop, forSaving, FULL, halfWidthAt, isTreetop, KINDS, parseSaved, restOnTree, startRound, TREE, TREETOP, type Round } from './logic.ts'

const middle = { x: TREE.x, y: 500 }
const peg = (round: Round, kind: string) => round.pegs.find((piece) => piece.kind === kind)?.id ?? ''
function must(round: Round | null): Round {
  if (!round) throw new Error('expected the drop to be accepted')
  return round
}

describe('the tree’s outline', () => {
  it('gets wider all the way down', () => {
    for (let y = TREE.top; y < TREE.bottom; y += 20) expect(halfWidthAt(y + 20)).toBeGreaterThanOrEqual(halfWidthAt(y))
  })
  it('leaves a decoration exactly where she puts it', () => {
    expect(restOnTree({ x: 700, y: 600 })).toEqual({ x: 700, y: 600 })
  })
  it('brings a near miss in to the nearest branch, and lets a far one go', () => {
    const rest = restOnTree({ x: TREE.x + halfWidthAt(600) + 90, y: 600 })
    expect(rest?.x).toBeCloseTo(TREE.x + halfWidthAt(600))
    expect(restOnTree({ x: 1400, y: 300 })).toBeNull()
    expect(restOnTree({ x: 60, y: 300 })).toBeNull()
  })
})

describe('hanging things up', () => {
  it('puts a fresh one of the same kind on the peg', () => {
    let round = startRound()
    for (let i = 0; i < 15; i++) round = must(drop(round, peg(round, 'bell'), { x: 600 + i * 5, y: 650 }))
    expect(round.hung).toHaveLength(15)
    expect(round.pegs.map((piece) => piece.kind)).toEqual(KINDS)
    const ids = [...round.hung, ...round.pegs].map((piece) => piece.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('stops refilling near the end, so non-stop hanging always empties the board', () => {
    let round = startRound()
    let turns = 0
    while (round.pegs.length) {
      round = must(drop(round, round.pegs[turns % round.pegs.length]?.id ?? '', { x: 600 + turns * 5, y: 700 }))
      expect(++turns).toBeLessThanOrEqual(FULL)
    }
    expect(round.hung).toHaveLength(FULL)
    // She can still move them about, or take one off and put it back up. There are never more.
    const [first] = round.hung
    const moved = must(drop(round, first?.id ?? '', middle))
    expect(moved).toMatchObject({ pegs: [] })
    const off = must(drop(moved, first?.id ?? '', { x: 1300, y: 600 }))
    expect(off.pegs.map((piece) => piece.id)).toEqual([first?.id])
    expect(must(drop(off, first?.id ?? '', middle))).toMatchObject({ pegs: [] })
  })
  it('comes back with only what was left to hang', () => {
    const tree = (count: number) => Array.from({ length: count }, (_, i) => ({ kind: KINDS[i % 4] ?? 'bell', tint: 0, ...middle }))
    expect(startRound(tree(15)).pegs).toHaveLength(9)
    const late = startRound(tree(20))
    expect(late.pegs).toHaveLength(4)
    expect(late.pegs.every((piece) => !['bauble', 'star', 'cane', 'drop'].includes(piece.kind))).toBe(true)
    expect(startRound(tree(24)).pegs).toEqual([])
    expect(startRound(tree(40)).pegs).toEqual([])
  })
  it('offers a different colouring next time', () => {
    const round = startRound()
    const before = round.pegs.find((piece) => piece.kind === 'star')
    const after = must(drop(round, before?.id ?? '', middle)).pegs.find((piece) => piece.kind === 'star')
    expect(after?.tint).not.toBe(before?.tint)
  })
  it('changes nothing when dropped in empty space', () => {
    const round = startRound()
    expect(drop(round, peg(round, 'bell'), { x: 1300, y: 300 })).toBeNull()
    expect(drop(round, 'no-such-piece', middle)).toBeNull()
  })
  it('lets her move a piece, or put it back on its peg', () => {
    const round = startRound()
    const id = peg(round, 'heart')
    const hung = must(drop(round, id, middle))
    const moved = must(drop(hung, id, { x: 640, y: 700 }))
    expect(moved.hung).toEqual([expect.objectContaining({ id, x: 640, y: 700 })])
    const back = must(drop(moved, id, { x: 1300, y: 600 }))
    expect(back.hung).toHaveLength(0)
    expect(peg(back, 'heart')).toBe(id)
    expect(drop(moved, id, { x: 100, y: 200 })).toBeNull()
  })
  it('settles one star at the very top', () => {
    const round = startRound()
    const once = must(drop(round, peg(round, 'star'), { x: TREETOP.x + 40, y: TREETOP.y + 50 }))
    expect(once.hung.filter(isTreetop)).toHaveLength(1)
    const twice = must(drop(once, peg(once, 'star'), { x: TREETOP.x, y: TREETOP.y + 40 }))
    expect(twice.hung).toHaveLength(2)
    expect(twice.hung.filter(isTreetop)).toHaveLength(1)
  })
})

describe('saving', () => {
  it('comes back the same', () => {
    let round = startRound()
    round = must(drop(round, peg(round, 'star'), TREETOP))
    round = must(drop(round, peg(round, 'cone'), middle))
    const tree = forSaving(round.hung)
    const saved = parseSaved(JSON.parse(JSON.stringify({ draft: tree, finished: tree })))
    expect(saved?.draft).toEqual(tree)
    expect(startRound(saved?.draft).hung).toHaveLength(2)
  })
  it('drops anything it doesn’t recognise', () => {
    const odd = [{ kind: 'dragon', x: 720, y: 500 }, { kind: 'bell', x: 'left', y: 2 }, null, { kind: 'bell', x: 9000, y: 9000 }, { kind: 'bell', x: 720, y: 500, tint: NaN }]
    expect(parseSaved({ draft: odd, finished: 'x' })).toEqual({ draft: [{ kind: 'bell', x: 720, y: 500, tint: 0 }], finished: null })
    expect(parseSaved(null)).toBeNull()
  })
})
