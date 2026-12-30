import type { Point } from '../../core/geometry.ts'
import { makeMarks, rub, type Mark } from '../../worlds/baby-house/shared/marks.ts'
import type { Hood } from '../../worlds/baby-house/shared/saved.ts'

export const POURS = 3
export const SHAPES = ['tower', 'horns', 'mohawk', 'beard', 'cloud', 'ears'] as const
export type Shape = (typeof SHAPES)[number]
/** After this many foam shapes, Pip points out the jug once, even if she's busy. */
export const PLENTY = 8
/** After this many the foam slides off by itself. */
export const FULL = 24

export type Step = 'fill' | 'bubbles' | 'scrub' | 'foam' | 'towel' | 'done'
export interface Bath {
  step: Step
  /** Which bottles have gone in, in order: each leaves its own colour among the bubbles. */
  poured: readonly number[]
  mud: readonly Mark[]
  /** How many times she has shaped the foam. */
  shaped: number
  hood: Hood | null
}

const MUD = makeMarks([[-72, -214, 1.15], [58, -346, 1.25], [84, -236, 0.95], [-46, -368, 1], [-26, -120, 1.35], [46, -92, 1.1], [104, -110, 0.9], [-108, -102, 1]])
export const START: Bath = { step: 'fill', poured: [], mud: MUD, shaped: 0, hood: null }

export const fill = (bath: Bath): Bath => (bath.step === 'fill' ? { ...bath, step: 'bubbles' } : bath)
export function pour(bath: Bath, bottle: number): Bath {
  if (bath.step !== 'bubbles') return bath
  const poured = [...bath.poured, bottle]
  return { ...bath, poured, step: poured.length >= POURS ? 'scrub' : 'bubbles' }
}
export function scrub(bath: Bath, at: Point, reach: number): Bath {
  if (bath.step !== 'scrub') return bath
  const mud = rub(bath.mud, at, reach)
  return mud === bath.mud ? bath : { ...bath, mud, step: mud.length ? 'scrub' : 'foam' }
}
export function shape(bath: Bath): Bath {
  if (bath.step !== 'foam') return bath
  const shaped = bath.shaped + 1
  return shaped > FULL ? rinse(bath) : { ...bath, shaped }
}
export const shapeOf = ({ step, shaped }: Bath): Shape | null => (step === 'foam' && shaped > 0 ? (SHAPES[(shaped - 1) % SHAPES.length] ?? null) : null)
export const rinse = (bath: Bath): Bath => (bath.step === 'foam' ? { ...bath, step: 'towel' } : bath)
export const wrap = (bath: Bath, hood: Hood): Bath => (bath.step === 'towel' ? { ...bath, hood, step: 'done' } : bath)
