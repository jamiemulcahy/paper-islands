import { distance, type Point } from '../../core/geometry.ts'
import { SLOTS, STYLES, TINTS, type Outfit, type Slot } from '../../worlds/baby-house/shared/wardrobe.ts'

export const BABY = { x: 610, y: 838, scale: 1.24 } as const
/** Wear this many things and the camera is ready. */
export const ENOUGH = 2
/** After this many changes, Pip points the camera out once, even if she's busy. */
export const PLENTY = 16
/** After this many, the photo takes itself at her next pause. */
export const FULL = 36

/** The colour each garment has on its peg. */
export type Tints = Record<string, number>
/** Neighbours on the rail always differ. */
export const startTints = (): Tints => Object.fromEntries(SLOTS.flatMap((slot, i) => STYLES[slot].map((style, j) => [style, (i + j) % TINTS.length])))

/** Anywhere on or near the baby will do: each thing knows where it goes. */
export const onBaby = (at: Point) => distance(at, { x: BABY.x, y: BABY.y - 270 }) < 390 && at.x < 990

export function wear(outfit: Outfit, slot: Slot, style: string, tints: Tints): Outfit {
  return { ...outfit, [slot]: { style, tint: tints[style] ?? 0 } }
}
export function takeOff(outfit: Outfit, slot: Slot): Outfit {
  return Object.fromEntries(Object.entries(outfit).filter(([worn]) => worn !== slot))
}

/** What she touched, from the place on the baby: the nearest thing being worn there, or null for a tickle. */
export function touched(outfit: Outfit, at: Point): Slot | null {
  const x = Math.abs(at.x - BABY.x) / BABY.scale
  const y = (at.y - BABY.y) / BABY.scale
  const on = (slot: Slot) => (outfit[slot] ? slot : null)
  const onFace = outfit.extra?.style === 'glasses' || outfit.extra?.style === 'moustache'
  if (y < -322) return on('hat')
  if (y < -205) return onFace ? 'extra' : null
  if (y < -146 && !onFace && outfit.extra) return 'extra'
  if (y > -82 && x > 92) return on('feet') ?? on('bottom')
  if (y > -72) return on('bottom') ?? on('top')
  return on('top') ?? on('extra')
}

/** Moves what she touched on to its next colour and pattern. */
export function repaint(outfit: Outfit, slot: Slot): Outfit {
  const worn = outfit[slot]
  return worn ? { ...outfit, [slot]: { ...worn, tint: (worn.tint + 1) % TINTS.length } } : outfit
}
export const wornCount = (outfit: Outfit) => SLOTS.filter((slot) => outfit[slot]).length
