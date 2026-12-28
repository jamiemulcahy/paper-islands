import type { Point } from '../../core/geometry.ts'
import { budgeUp, restOn, SHAPES, type Shape } from './shapes.ts'

export const GUESTS = ['rabbit', 'hedgehog', 'fox', 'deer', 'owl'] as const
export type Guest = (typeof GUESTS)[number]
/** Four kinds of iced button, each its own shape and colour. */
export const ICINGS = 4
export const VISITS = 4
/** More than anyone asks for. After this a button drifts back to the dish. */
export const FULL = 12

type Random = () => number

export interface Button {
  id: string
  icing: number
}
/** On the biscuit, in the biscuit's own coordinates. */
export interface Placed extends Button, Point {
  /** Which dot on the card this one lights. Past the last dot, it's a spare. */
  slot: number
}
export interface Made {
  guest: Guest
  shape: Shape
  buttons: (Point & { icing: number })[]
}
export interface Round {
  guests: Guest[]
  shapes: Shape[]
  /** Finished biscuits, one for each visitor so far. */
  served: Made[]
  target: number
  placed: Placed[]
  /** One of each icing, waiting. Never runs out. */
  dish: Button[]
  next: number
  /** She offered it before there were enough. Lights the way to the next dot until one lands. */
  short: boolean
  /** That happened at least once for this visitor. */
  helped: boolean
}

/* The numbers: how far they reach, and what comes next */

export interface Skill {
  /** The biggest number asked for at the moment. */
  reach: number
  /** Up after a smooth one, down after a struggle. */
  run: number
  /** Finished rounds. */
  rounds: number
}
export const FIRST_SKILL: Skill = { reach: 3, run: 0, rounds: 0 }
const EASIEST = 3
/** Numbers past five wait until the game is an old friend. */
const highest = (rounds: number) => (rounds < 3 ? 5 : rounds < 5 ? 6 : 10)

/** Two smooth ones near the top of her range stretch it by one. Two struggles in a row ease it back. */
export function learn(skill: Skill, target: number, smooth: boolean): Skill {
  if (smooth && target < skill.reach - 1) return { ...skill, run: Math.max(0, skill.run) }
  const run = smooth ? Math.max(0, skill.run) + 1 : Math.min(0, skill.run) - 1
  if (run >= 2) return { ...skill, reach: Math.max(skill.reach, Math.min(highest(skill.rounds), skill.reach + 1)), run: 0 }
  if (run <= -2) return { ...skill, reach: Math.max(EASIEST, skill.reach - 1), run: 0 }
  return { ...skill, run }
}

/**
 * The next number: within her range, and never the one she has just done. The first visitor of a round asks for less.
 * Straight after one she found hard, the next is always smaller (or one again, since nothing is).
 */
export function chooseTarget(skill: Skill, last: number | null, first: boolean, random: Random = Math.random, hard = false): number {
  if (first && skill.rounds === 0) return 1
  const top = Math.min(first ? skill.reach - 1 : skill.reach, hard && last !== null ? Math.max(1, last - 1) : Infinity)
  if (top === 1) return 1
  const options = [top - 2, top - 1, top].filter((n) => n >= 1 && n !== last)
  return options[Math.floor(random() * options.length)] ?? 2
}

/* A round */

function shuffled<T>(items: readonly T[], random: Random): T[] {
  const left = [...items]
  const out: T[] = []
  while (left.length) out.push(...left.splice(Math.floor(random() * left.length), 1))
  return out
}

const freshDish = (): Button[] => Array.from({ length: ICINGS }, (_, icing) => ({ id: `button-${icing}`, icing }))

/** `tooMany` is the number she found hard, if the last round ended on one. */
export function startRound(skill: Skill, { last = null, tooMany = null, random = Math.random }: { last?: Guest | null; tooMany?: number | null; random?: Random } = {}): Round {
  let guests = shuffled(GUESTS, random)
  // Whoever left last isn't the first back through the door.
  if (guests[0] === last) guests = [...guests.slice(1), ...guests.slice(0, 1)]
  const shapes = skill.rounds === 0 ? [...SHAPES] : shuffled(SHAPES, random)
  return { guests: guests.slice(0, VISITS), shapes, served: [], target: chooseTarget(skill, tooMany, true, random, tooMany !== null), placed: [], dish: freshDish(), next: ICINGS, short: false, helped: false }
}

export const guestOf = (round: Round): Guest => round.guests[Math.min(round.served.length, VISITS - 1)] ?? 'rabbit'
export const shapeOf = (round: Round): Shape => round.shapes[Math.min(round.served.length, VISITS - 1)] ?? 'person'

function lowestFree(placed: readonly Placed[]): number {
  let slot = 0
  while (placed.some((button) => button.slot === slot)) slot++
  return slot
}

/** Lets go of a button at `at`, in biscuit coordinates. Null means it drifts back to where it was. */
export function drop(round: Round, id: string, at: Point): Round | null {
  const waiting = round.dish.find((button) => button.id === id)
  const already = round.placed.find((button) => button.id === id)
  const settled = round.placed.filter((button) => button.id !== id)
  const clear = restOn(shapeOf(round), at, settled)
  const { rest, others } = clear ? { rest: clear, others: settled } : (budgeUp(shapeOf(round), at, settled) ?? { rest: null, others: settled })

  if (already && rest) return { ...round, placed: [...others, { ...already, ...rest }] }
  if (already) {
    // Taken off: back into the dish, in place of the one that was waiting there. A spare takes over its dot.
    const spare = already.slot < round.target ? others.find((button) => button.slot >= round.target) : undefined
    const placed = others.map((button) => (button === spare ? { ...button, slot: already.slot } : button))
    return { ...round, placed, dish: round.dish.map((button) => (button.icing === already.icing ? { id, icing: already.icing } : button)) }
  }
  if (!waiting || !rest || round.placed.length >= FULL) return null
  return {
    ...round,
    placed: [...others, { ...waiting, ...rest, slot: lowestFree(round.placed) }],
    dish: round.dish.map((button) => (button.id === id ? { id: `button-${round.next}`, icing: button.icing } : button)),
    next: round.next + 1,
    short: false,
  }
}

export const spares = (round: Round) => round.placed.filter((button) => button.slot >= round.target)
/** This order was hard for her: she offered it too soon, or put on more than was asked for. */
export const foundHard = (round: Round) => round.helped || spares(round).length > 0
export const enough = (round: Round) => round.placed.length >= round.target

/** She hands the biscuit over. Too few, and it comes back with a dot glowing; otherwise it's this visitor's. */
export function give(round: Round): { given: boolean; round: Round } {
  if (!enough(round)) return { given: false, round: { ...round, short: true, helped: true } }
  const buttons = round.placed.filter((button) => button.slot < round.target).map(({ icing, x, y }) => ({ icing, x, y }))
  return { given: true, round: { ...round, served: [...round.served, { guest: guestOf(round), shape: shapeOf(round), buttons }] } }
}

/** Ready for the next visitor, once `give` has served this one. */
export function nextVisitor(round: Round, skill: Skill, random: Random = Math.random): Round {
  return { ...round, target: chooseTarget(skill, round.target, false, random, foundHard(round)), placed: [], dish: round.dish, short: false, helped: false }
}

/* Saving */

export interface Draft {
  guests: Guest[]
  shapes: Shape[]
  served: Made[]
  target: number
  buttons: Made['buttons']
}
export interface Saved {
  /** The round she's in the middle of. */
  draft: Draft | null
  /** The last four biscuits she finished. They stand outside the bakery. */
  finished: Made[] | null
}

export const forSaving = ({ guests, shapes, served, target, placed }: Round): Draft => ({
  guests,
  shapes,
  served,
  target,
  buttons: [...placed].sort((a, b) => a.slot - b.slot).map(({ icing, x, y }) => ({ icing, x, y })),
})

export function resume(draft: Draft): Round {
  const { buttons, ...rest } = draft
  const placed = buttons.map((button, slot) => ({ ...button, slot, id: `button-${ICINGS + slot}` }))
  return { ...rest, placed, dish: freshDish(), next: ICINGS + placed.length, short: false, helped: false }
}

const record = (raw: unknown): Record<string, unknown> => (typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {})
const oneOf = <T extends string>(names: readonly T[], raw: unknown): T | undefined => names.find((name) => name === raw)
const whole = (raw: unknown, low: number, high: number): number | null => (typeof raw === 'number' && Number.isInteger(raw) && raw >= low && raw <= high ? raw : null)

function parseButtons(raw: unknown, shape: Shape): Made['buttons'] {
  if (!Array.isArray(raw)) return []
  let kept: Made['buttons'] = []
  for (const item of raw.slice(0, FULL)) {
    const { icing, x, y } = record(item)
    const known = whole(icing, 0, ICINGS - 1)
    if (known === null || typeof x !== 'number' || typeof y !== 'number') continue
    const rest = restOn(shape, { x, y }, kept)
    const moved = rest ? null : budgeUp(shape, { x, y }, kept)
    if (rest) kept.push({ icing: known, ...rest })
    else if (moved) kept = [...moved.others, { icing: known, ...moved.rest }]
  }
  return kept
}

function parseMade(raw: unknown): Made[] {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, VISITS).flatMap((item: unknown) => {
    const { guest, shape, buttons } = record(item)
    const [who, what] = [oneOf(GUESTS, guest), oneOf(SHAPES, shape)]
    return who && what ? [{ guest: who, shape: what, buttons: parseButtons(buttons, what) }] : []
  })
}

function parseDraft(raw: unknown): Draft | null {
  const { guests, shapes, served, target, buttons } = record(raw)
  const who = Array.isArray(guests) ? guests.flatMap((name: unknown) => oneOf(GUESTS, name) ?? []) : []
  const what = Array.isArray(shapes) ? shapes.flatMap((name: unknown) => oneOf(SHAPES, name) ?? []) : []
  const wanted = whole(target, 1, 10)
  const done = parseMade(served)
  const shape = what[done.length]
  if (new Set(who).size !== VISITS || what.length !== VISITS || !wanted || !shape) return null
  return { guests: who, shapes: what, served: done, target: wanted, buttons: parseButtons(buttons, shape) }
}

export function parseSaved(raw: unknown): Saved | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { draft, finished } = record(raw)
  const done = parseMade(finished)
  return { draft: parseDraft(draft), finished: done.length ? done : null }
}

export function parseSkill(raw: unknown): Skill | null {
  const { reach, run, rounds } = record(raw)
  const [far, times] = [whole(reach, EASIEST, 10), whole(rounds, 0, 1e6)]
  return far === null || times === null ? null : { reach: far, run: whole(run, -1, 1) ?? 0, rounds: times }
}
