import { clamp, distance, type Point } from '../../core/geometry.ts'

export const KINDS = ['bauble', 'star', 'cane', 'drop', 'mitten', 'snowflake', 'cone', 'heart', 'bell'] as const
export type Kind = (typeof KINDS)[number]

export interface Piece {
  id: string
  kind: Kind
  /** Which of the kind's colourings. Fresh ones take turns, so there's always a choice. */
  tint: number
}
export interface Hung extends Piece, Point {}

export interface Round {
  /** One of each kind, waiting on its peg, until there are FULL in all. */
  pegs: Piece[]
  hung: Hung[]
  next: number
}

export const TREE = { x: 720, top: 96, bottom: 800 } as const
export const TINTS = 3
/** Hang this many and the light switch arrives. */
export const ENOUGH = 3
/** At this many, Pip points the switch out once, even if she's busy. */
export const PLENTY = 15
/** Everything there is, on the tree or on its peg. Near the end the pegs stop refilling, so the last ones go up one by one. */
export const FULL = 24

/** Half the tree's width at each height, matching art/Tree.tsx. */
const PROFILE: readonly (readonly [y: number, half: number])[] = [
  [TREE.top, 8],
  [215, 58],
  [315, 108],
  [425, 158],
  [540, 206],
  [655, 254],
  [TREE.bottom, 300],
]

export function halfWidthAt(y: number): number {
  const height = clamp(y, TREE.top, TREE.bottom)
  for (let i = 1; i < PROFILE.length; i++) {
    const [y0, half0] = PROFILE[i - 1] ?? [0, 0]
    const [y1, half1] = PROFILE[i] ?? [0, 0]
    if (height <= y1) return half0 + ((half1 - half0) * (height - y0)) / (y1 - y0)
  }
  return 0
}

/** How far outside the tree still counts as "on the tree". */
const REACH = 120

/** Where a decoration let go at `at` comes to rest: right there if it's on the tree, else the nearest branch, else null. */
export function restOnTree(at: Point): Point | null {
  const y = clamp(at.y, TREE.top + 34, TREE.bottom - 14)
  const half = halfWidthAt(y)
  const rest = { x: clamp(at.x, TREE.x - half, TREE.x + half), y }
  return distance(at, rest) <= REACH ? rest : null
}

/** The star belongs at the very top, if she takes it near. Anywhere else is fine too. */
export const TREETOP: Point = { x: TREE.x, y: 84 }
export const isTreetop = (at: Point) => at.x === TREETOP.x && at.y === TREETOP.y

function restFor(piece: Piece, at: Point, hung: readonly Hung[]): Point | null {
  const free = !hung.some((other) => other.id !== piece.id && isTreetop(other))
  if (piece.kind === 'star' && free && distance(at, TREETOP) < 105) return TREETOP
  return restOnTree(at)
}

const fresh = (kind: Kind, serial: number, tint: number): Piece => ({ id: `${kind}-${serial}`, kind, tint: tint % TINTS })

/** A round, picking up from whatever was already on the tree. */
export function startRound(saved: readonly Omit<Hung, 'id'>[] = []): Round {
  const hung = saved.map((piece, i) => ({ ...piece, id: `${piece.kind}-${i}` }))
  // Near the end only some pegs still have something: the kinds she has used least.
  const count = (kind: Kind) => hung.filter((piece) => piece.kind === kind).length
  const left = [...KINDS].sort((a, b) => count(a) - count(b)).slice(0, Math.max(0, FULL - hung.length))
  const pegs = KINDS.flatMap((kind, i) => (left.includes(kind) ? [fresh(kind, hung.length + i, i)] : []))
  return { hung, pegs, next: hung.length + KINDS.length }
}

/** Past the right-hand side of the tree is where the pegs are. */
const PEGS_FROM = 1080

/** She let go of `id` at `at`. Returns the new round, or null if it should drift back to where it was. */
export function drop(round: Round, id: string, at: Point): Round | null {
  const waiting = round.pegs.find((piece) => piece.id === id)
  const already = round.hung.find((piece) => piece.id === id)
  const piece = waiting ?? already
  if (!piece) return null

  const rest = restFor(piece, at, round.hung)
  if (rest) {
    const hung = [...round.hung.filter((other) => other.id !== id), { ...piece, ...rest }]
    if (!waiting) return { ...round, hung }
    const more = round.hung.length + round.pegs.length < FULL
    const pegs = round.pegs.flatMap((other) => (other.id !== id ? [other] : more ? [fresh(piece.kind, round.next, piece.tint + 1)] : []))
    return { hung, pegs, next: round.next + 1 }
  }
  if (already && at.x > PEGS_FROM) {
    // Back on its peg, in place of any spare that was there.
    const { kind, tint } = already
    return {
      ...round,
      hung: round.hung.filter((other) => other.id !== id),
      pegs: [...round.pegs.filter((other) => other.kind !== kind), { id, kind, tint }],
    }
  }
  return null
}

export interface Saved {
  /** The tree she's in the middle of. */
  draft: Omit<Hung, 'id'>[]
  /** The last tree with its lights on. It stands in the village. */
  finished: Omit<Hung, 'id'>[] | null
}

function parseTree(raw: unknown): Omit<Hung, 'id'>[] {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 200).flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return []
    const { kind, tint, x, y } = item as Record<string, unknown>
    const known = KINDS.find((name) => name === kind)
    if (!known || typeof x !== 'number' || typeof y !== 'number') return []
    const rest = isTreetop({ x, y }) ? TREETOP : restOnTree({ x, y })
    if (!rest) return []
    return [{ kind: known, tint: typeof tint === 'number' ? Math.abs(Math.trunc(tint)) % TINTS || 0 : 0, ...rest }]
  })
}

export function parseSaved(raw: unknown): Saved | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { draft, finished } = raw as Record<string, unknown>
  const done = parseTree(finished)
  return { draft: parseTree(draft), finished: done.length ? done : null }
}

export const forSaving = (hung: readonly Hung[]): Omit<Hung, 'id'>[] => hung.map(({ kind, tint, x, y }) => ({ kind, tint, x: Math.round(x), y: Math.round(y) }))
