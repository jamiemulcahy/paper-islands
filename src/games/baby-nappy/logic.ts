import type { Point } from '../../core/geometry.ts'
import { makeMarks, rub, type Mark } from '../../worlds/baby-house/shared/marks.ts'

export const TOYS = ['rattle', 'duck', 'boat'] as const
export type Toy = (typeof TOYS)[number]
export const PUFFS = 3

export type Step = 'open' | 'bin' | 'wipe' | 'toy' | 'powder' | 'fresh' | 'fasten' | 'done'
export interface Change {
  step: Step
  /** Left and right tabs that have been dealt with in this step. */
  tabs: readonly [boolean, boolean]
  jam: readonly Mark[]
  /** What the baby would like to hold. */
  wish: Toy
  given: Toy | null
  puffs: number
  nappy: number | null
}

const JAM = makeMarks([[-74, -222, 1], [60, -206, 0.8], [30, -128, 1.25], [-52, -112, 1], [-104, -36, 1.05], [112, -44, 1]])
/** The wish takes turns, so it isn't the same twice running. */
export const start = (round = 0): Change => ({ step: 'open', tabs: [false, false], jam: JAM, wish: TOYS[round % TOYS.length] ?? 'rattle', given: null, puffs: 0, nappy: null })

export function tab(change: Change, side: 0 | 1): Change {
  if (change.step !== 'open' && change.step !== 'fasten') return change
  const tabs: [boolean, boolean] = [side === 0 || change.tabs[0], side === 1 || change.tabs[1]]
  if (!tabs[0] || !tabs[1]) return { ...change, tabs }
  return change.step === 'open' ? { ...change, step: 'bin', tabs: [false, false] } : { ...change, tabs, step: 'done' }
}
export const bin = (change: Change): Change => (change.step === 'bin' ? { ...change, step: 'wipe' } : change)
export function wipe(change: Change, at: Point, reach: number): Change {
  if (change.step !== 'wipe') return change
  const jam = rub(change.jam, at, reach)
  return jam === change.jam ? change : { ...change, jam, step: jam.length ? 'wipe' : 'toy' }
}
/** Only the toy being wished for is kept hold of. The others get a look and are handed back. */
export const give = (change: Change, toy: Toy): Change => (change.step === 'toy' && toy === change.wish ? { ...change, given: toy, step: 'powder' } : change)
export function puff(change: Change): Change {
  if (change.step !== 'powder') return change
  const puffs = change.puffs + 1
  return { ...change, puffs, step: puffs >= PUFFS ? 'fresh' : 'powder' }
}
export const putOn = (change: Change, nappy: number): Change => (change.step === 'fresh' ? { ...change, nappy, step: 'fasten', tabs: [false, false] } : change)
