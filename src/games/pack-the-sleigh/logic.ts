import { random } from '../../art/cut.ts'
import { clamp, distance, MIN_TARGET, nearest, type Point } from '../../core/geometry.ts'
import { bounds, domeOffset, halfOffset, type Shape } from './shapes.ts'

export const LOADS = 3
export const WRAPS = 5

/** 0 is easiest. Never shown to anyone. */
export type Level = 0 | 1 | 2

export interface Present {
  id: string
  shape: Shape
  size: number
  /** Which wrapping paper. Never tied to the shape or the space, so it can't give the answer away. */
  wrap: number
  /** How it lies while it waits. The game straightens it as it settles. */
  tilt: number
  /** Where it waits on the blanket. */
  home: Point
}

/** A place one present comes to rest. A whole space has one, or two when two halves fill it. */
export interface Slot extends Point {
  id: string
  shape: Shape
  size: number
  rotate: number
}

/** A cut-out in the side of the sleigh. */
export interface Space extends Point {
  shape: Shape
  size: number
  /** For a space filled by two halves: show where they meet. */
  seam?: Shape
}

export type Theme = 'shapes' | 'sizes' | 'turned' | 'halves'

export interface Load {
  theme: Theme
  level: Level
  presents: Present[]
  spaces: Space[]
  slots: Slot[]
}

/** The panel the spaces are cut into, and the shelf line they stand on. */
export const PANEL = { left: 398, right: 1138, shelf: 604 } as const
/** The blanket the presents wait on. */
export const BLANKET = { left: 316, right: 1540, ground: 904 } as const

interface Cut {
  shape: Shape
  size: number
  /** Tilt of the present, or of both halves. */
  tilt?: number | [number, number]
}

const turn = <T,>(options: readonly [T, ...T[]], round: number): T => options[round % options.length] ?? options[0]
const plain = (...shapes: Shape[]): Cut[] => shapes.map((shape) => ({ shape, size: shape === 'oblong' ? 234 : 206 }))

function recipe(round: number, index: number, level: Level): { theme: Theme; cuts: Cut[] } {
  if (index === 0) {
    const sets: Record<Level, [Shape[], ...Shape[][]]> = {
      0: [['circle', 'square', 'triangle'], ['star', 'circle', 'square'], ['triangle', 'heart', 'square']],
      1: [['heart', 'star', 'circle'], ['triangle', 'star', 'square'], ['oblong', 'heart', 'circle']],
      2: [['oblong', 'square', 'triangle'], ['circle', 'hexagon', 'star'], ['square', 'hexagon', 'heart']],
    }
    return { theme: 'shapes', cuts: plain(...turn(sets[level], round)) }
  }
  if (index === 1) {
    const shape = turn<Shape>(['circle', 'star', 'square', 'heart', 'triangle'], round)
    if (level === 0) return { theme: 'sizes', cuts: [{ shape, size: 168 }, { shape, size: 234 }, { shape: shape === 'square' ? 'circle' : 'square', size: 190 }] }
    const lean = level === 2 ? [24, -20, 14] : [0, 0, 0]
    return { theme: 'sizes', cuts: [168, 199, 234].map((size, i) => ({ shape, size, tilt: lean[i] ?? 0 })) }
  }
  if (level === 0) {
    return {
      theme: 'turned',
      cuts: turn<Cut[]>(
        [
          [{ shape: 'oblong', size: 234, tilt: 90 }, { shape: 'triangle', size: 196, tilt: -24 }, { shape: 'heart', size: 200, tilt: 32 }],
          [{ shape: 'triangle', size: 196, tilt: 180 }, { shape: 'oblong', size: 234, tilt: -90 }, { shape: 'star', size: 200, tilt: 30 }],
        ],
        round,
      ),
    }
  }
  const square: Cut = { shape: 'square', size: 232, tilt: level === 1 ? [0, 180] : [135, -45] }
  if (level === 1) {
    return { theme: 'halves', cuts: [square, turn<Cut>([{ shape: 'oblong', size: 234, tilt: 90 }, { shape: 'heart', size: 200, tilt: -38 }, { shape: 'triangle', size: 196, tilt: 180 }], round)] }
  }
  return { theme: 'halves', cuts: [square, { shape: 'circle', size: 232, tilt: [0, 90] }] }
}

function shuffled<T>(items: readonly T[], next: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    const [a, b] = [out[i], out[j]]
    if (a !== undefined && b !== undefined) [out[i], out[j]] = [b, a]
  }
  return out
}

/** Spreads boxes evenly between two edges, and returns where each one's own 0,0 goes. */
function spread(boxes: readonly { left: number; right: number }[], from: number, to: number): number[] {
  const gap = (to - from - boxes.reduce((sum, box) => sum + box.right - box.left, 0)) / (boxes.length + 1)
  let x = from + gap
  return boxes.map((box) => {
    const at = x - box.left
    x += box.right - box.left + gap
    return Math.round(at)
  })
}

/** The same round, load and level always give the same presents, so a saved game only needs those three numbers. */
export function makeLoad(round: number, index: number, level: Level): Load {
  const { theme, cuts } = recipe(round, index, level)
  const next = random(round * 31 + index * 7 + level + 1)
  const wraps = shuffled(Array.from({ length: WRAPS }, (_, i) => i), next)

  const across = shuffled(cuts, next)
  const boxes = across.map(({ shape, size }) => bounds(shape, size))
  const xs = spread(boxes, PANEL.left, PANEL.right)
  const spaces: Space[] = []
  const slots: Slot[] = []
  const loose: Omit<Present, 'wrap' | 'home' | 'id'>[] = []
  across.forEach(({ shape, size, tilt = 0 }, i) => {
    const at = { x: xs[i] ?? 0, y: Math.round(PANEL.shelf - (boxes[i]?.bottom ?? 0)) }
    if (typeof tilt === 'number') {
      spaces.push({ shape, size, ...at })
      slots.push({ id: `slot-${i}`, shape, size, rotate: 0, ...at })
      loose.push({ shape, size, tilt })
      return
    }
    const part: Shape = shape === 'square' ? 'half' : 'dome'
    spaces.push({ shape, size, ...at, ...(level === 1 ? { seam: part } : {}) })
    const [dx, dy] = part === 'half' ? [-halfOffset(size), halfOffset(size)] : [0, -domeOffset(size)]
    slots.push({ id: `slot-${i}a`, shape: part, size, rotate: 0, x: at.x + dx, y: at.y + dy })
    slots.push({ id: `slot-${i}b`, shape: part, size, rotate: 180, x: at.x - dx, y: at.y - dy })
    tilt.forEach((each) => loose.push({ shape: part, size, tilt: each }))
  })

  // Waiting in a different order, so the answer is never simply "straight up".
  let waiting = shuffled(loose, next)
  if (waiting.every((piece, i) => piece.shape === loose[i]?.shape && piece.size === loose[i]?.size)) waiting = [...waiting.slice(1), ...waiting.slice(0, 1)]
  const lying = waiting.map(({ shape, size, tilt }) => bounds(shape, size, tilt))
  const homes = spread(lying, BLANKET.left, BLANKET.right)
  const presents = waiting.map((piece, i) => ({
    ...piece,
    id: `${round}-${index}-${i}`,
    wrap: wraps[i] ?? 0,
    home: { x: homes[i] ?? 0, y: Math.round(BLANKET.ground - (lying[i]?.bottom ?? 0)) },
  }))
  return { theme, level, presents, spaces, slots }
}

/** Width of the touchable circle. */
export function touchSize({ shape, size, tilt }: Pick<Present, 'shape' | 'size' | 'tilt'>): number {
  if (shape === 'half' || shape === 'dome') return Math.max(MIN_TARGET, size * 0.72)
  const box = bounds(shape, size, tilt)
  return Math.max(MIN_TARGET, Math.min(box.right - box.left, box.bottom - box.top))
}

export interface Round {
  number: number
  /** Loads so far. The last one is being packed; the others are already in the back. */
  loads: Load[]
  /** Which slot each present of this load has settled in. */
  packed: Record<string, string>
  /** Presents lying loose in a space too big for them, and which. Not finished: that space is still open. */
  loose: Record<string, string>
  /** Presents tried in a space that doesn't fit, this load. */
  misses: number
  /** 0 to 2.5, in halves. Decides the level of the next load. */
  ease: number
}

export const currentLoad = (round: Round): Load => round.loads[round.loads.length - 1] ?? makeLoad(round.number, 0, 0)
export const isFull = (round: Round) => Object.keys(round.packed).length >= currentLoad(round).presents.length
export const isLastLoad = (round: Round) => round.loads.length >= LOADS

const levelFor = (ease: number) => clamp(Math.floor(ease), 0, 2) as Level

export function startRound(number: number, ease: number): Round {
  return { number, loads: [makeLoad(number, 0, levelFor(ease))], packed: {}, loose: {}, misses: 0, ease }
}

/** A little harder after a clean load, easier after a struggle. */
export function easeAfter(ease: number, misses: number): number {
  return clamp(ease + (misses === 0 ? 0.5 : misses >= 3 ? -1 : 0), 0, 2.5)
}

/** This load goes in the back and the next one is brought out. */
export function nextLoad(round: Round): Round {
  if (!isFull(round) || isLastLoad(round)) return round
  const ease = easeAfter(round.ease, round.misses)
  return { ...round, loads: [...round.loads, makeLoad(round.number, round.loads.length, levelFor(ease))], packed: {}, loose: {}, misses: 0, ease }
}

/** Dropped this near a space that fits, it settles there whatever else is around. */
const NEAR = 125
/** With nothing closer that doesn't fit, it can come from this far. */
const FAR = 210

const openSlots = (round: Round) => {
  const taken = new Set(Object.values(round.packed))
  return currentLoad(round).slots.filter((slot) => !taken.has(slot.id))
}

/** The open slot this present would settle in if let go at `at`, or null. */
export function slotFor(round: Round, id: string, at: Point): Slot | null {
  const present = currentLoad(round).presents.find((piece) => piece.id === id)
  if (!present || round.packed[id]) return null
  let best: Slot | null = null
  let nearestOther = Infinity
  for (const slot of openSlots(round)) {
    const gap = distance(at, slot)
    if (slot.shape !== present.shape || slot.size !== present.size) nearestOther = Math.min(nearestOther, gap)
    else if (!best || gap < distance(at, best)) best = slot
  }
  if (!best) return null
  const gap = distance(at, best)
  return gap <= NEAR || (gap <= FAR && gap < nearestOther) ? best : null
}

/**
 * The open slot nearest to a present she's holding, whether or not it fits. It lights up either way, so sliding a
 * present along the sleigh never gives the answer: she has to look at the shapes.
 */
export function slotUnder(round: Round, at: Point): Slot | null {
  return nearest(at, openSlots(round), FAR)
}

/** The same shape but smaller: it goes in, and rattles. */
const rattles = (present: Present, slot: Slot) => slot.shape === present.shape && slot.size > present.size

/** `loose` without `id`, and without anything lying in `slot`. */
function cleared(loose: Record<string, string>, id: string, slot?: Slot): Record<string, string> {
  return Object.fromEntries(Object.entries(loose).filter(([other, at]) => other !== id && at !== slot?.id))
}

/**
 * She let go of `id` at `at`. `landed` false means it should drift back to the blanket, even if it was lying loose.
 * A present that takes a space sends anything lying loose there back to the blanket. If it doesn't fit, nothing else moves.
 */
export function drop(round: Round, id: string, at: Point): { round: Round; landed: boolean } {
  const present = currentLoad(round).presents.find((piece) => piece.id === id)
  if (!present || round.packed[id]) return { round, landed: false }
  const slot = slotFor(round, id, at)
  if (slot) return { round: { ...round, packed: { ...round.packed, [id]: slot.id }, loose: cleared(round.loose, id, slot) }, landed: true }
  // The space that was lit up under it.
  const under = slotUnder(round, at)
  if (under && rattles(present, under)) return { round: { ...round, loose: { ...cleared(round.loose, id, under), [id]: under.id } }, landed: true }
  const tried = openSlots(round).some((other) => distance(at, other) <= NEAR)
  if (!tried && !round.loose[id]) return { round, landed: false }
  return { round: { ...round, loose: cleared(round.loose, id), misses: round.misses + (tried ? 1 : 0) }, landed: false }
}

/** Degrees a loose present leans, so it plainly isn't home. */
export const LEAN = -7

/** Where a loose present lies: tipped over a little, at the bottom of the space. */
export function looseIn(slot: Slot, { shape, size }: Present): Point {
  return { x: slot.x, y: Math.round(slot.y + bounds(slot.shape, slot.size).bottom - bounds(shape, size, LEAN).bottom) }
}

/** The present for the hand to show, and where it belongs. One lying loose comes first: that's where she's stuck. */
export function nextMove(round: Round): { present: Present; slot: Slot } | null {
  const waiting = currentLoad(round).presents.filter((present) => !round.packed[present.id])
  const present = waiting.find(({ id }) => round.loose[id]) ?? waiting[0]
  const slot = present && openSlots(round).find((each) => each.shape === present.shape && each.size === present.size)
  return slot ? { present, slot } : null
}

/** Every present of a load with the slot it ends up in, for drawing a finished sleigh. */
export function allPacked(load: Load): { present: Present; slot: Slot }[] {
  const open = [...load.slots]
  return load.presents.flatMap((present) => {
    const i = open.findIndex((slot) => slot.shape === present.shape && slot.size === present.size)
    const [slot] = i < 0 ? [] : open.splice(i, 1)
    return slot ? [{ present, slot }] : []
  })
}

export interface Draft {
  number: number
  levels: Level[]
  packed: Record<string, string>
  loose: Record<string, string>
  misses: number
  ease: number
}
export interface Saved {
  /** The sleigh she's in the middle of. */
  draft: Draft | null
  /** The last one she sent off. It stands by the barn. */
  finished: { number: number; levels: Level[] } | null
}

export const forSaving = ({ number, loads, packed, loose, misses, ease }: Round): Draft => ({ number, levels: loads.map((load) => load.level), packed, loose, misses, ease })
export const rebuild = ({ number, levels }: { number: number; levels: readonly Level[] }): Load[] => levels.map((level, i) => makeLoad(number, i, level))
export const resume = (draft: Draft): Round => ({ number: draft.number, loads: rebuild(draft), packed: draft.packed, loose: draft.loose, misses: draft.misses, ease: draft.ease })

const whole = (raw: unknown, most: number) => (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= most ? raw : null)
const parseEase = (raw: unknown) => (typeof raw === 'number' && raw >= 0 && raw <= 2.5 ? Math.round(raw * 2) / 2 : 0)
const record = (raw: unknown) => (typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : null)

function parseLoads(raw: unknown): { number: number; levels: Level[] } | null {
  const { number, levels } = record(raw) ?? {}
  const round = whole(number, 1e6)
  if (round === null || !Array.isArray(levels) || levels.length < 1 || levels.length > LOADS) return null
  const safe = levels.map((level) => whole(level, 2) as Level | null)
  return safe.includes(null) ? null : { number: round, levels: safe as Level[] }
}

export function parseSaved(raw: unknown): Saved | null {
  const all = record(raw)
  if (!all) return null
  const finished = parseLoads(all.finished)
  const loads = parseLoads(all.draft)
  let draft: Draft | null = null
  if (loads) {
    const { packed, loose, misses, ease } = record(all.draft) ?? {}
    // Replayed one by one, so only presents that truly fit an open slot come back.
    let round: Round = { number: loads.number, loads: rebuild(loads), packed: {}, loose: {}, misses: whole(misses, 999) ?? 0, ease: parseEase(ease) }
    for (const [id, slotId] of Object.entries(record(packed) ?? {})) {
      const slot = currentLoad(round).slots.find((each) => each.id === slotId)
      if (slot && slotFor(round, id, slot)?.id === slotId) round = drop(round, id, slot).round
    }
    for (const [id, slotId] of Object.entries(record(loose) ?? {})) {
      const slot = openSlots(round).find((each) => each.id === slotId)
      const present = currentLoad(round).presents.find((piece) => piece.id === id)
      if (slot && present && !round.packed[id] && rattles(present, slot)) round = drop(round, id, slot).round
    }
    draft = forSaving(round)
  }
  return { draft, finished: finished?.levels.length === LOADS ? finished : null }
}

export interface Progress {
  round: number
  ease: number
}
export function parseProgress(raw: unknown): Progress | null {
  const all = record(raw)
  return all ? { round: whole(all.round, 1e6) ?? 0, ease: parseEase(all.ease) } : null
}
