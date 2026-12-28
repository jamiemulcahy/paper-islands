import type { Point } from '../../core/index.ts'
import type { TuneId } from './logic.ts'

/** Where the bells hang from: the underside of the beam. */
export const BEAM = 206

/** Touch areas sit edge to edge, so there's no gap to miss into. Lower bells are bigger. */
const SPACES = [204, 194, 184, 172, 164, 160, 160, 160]
const WIDTHS = [194, 183, 172, 160, 149, 138, 128, 118]
const LEFT = 38

export interface Hang {
  x: number
  /** Width of the touch area. */
  space: number
  /** Width across the lip. */
  width: number
}

export const HANGS: readonly Hang[] = SPACES.map((space, i) => ({
  x: LEFT + SPACES.slice(0, i).reduce((sum, w) => sum + w, 0) + space / 2,
  space,
  width: WIDTHS[i] ?? 0,
}))

/** The strap between beam and bell, and how tall a bell is for its width. */
export const STRAP = 26
export const TALL = 1.1

export const middleOf = (bell: number): Point => {
  const { x = 0, width = 0 } = HANGS[bell] ?? {}
  return { x, y: BEAM + STRAP + width * TALL * 0.6 }
}

export const PARAPET = 716
export const CARDS: Record<TuneId, Point> = { star: { x: 580, y: 836 }, angel: { x: 800, y: 836 }, sleigh: { x: 1020, y: 836 } }
export const ROPE = { x: 1518, grip: 560 } as const
export const PIP: Point = { x: 142, y: 712 }
