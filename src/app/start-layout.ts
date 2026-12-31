import type { Point } from '../core/geometry.ts'

export interface Spot extends Point {
  scale: number
}
export interface Layout {
  /** Where the sea meets the sky. */
  horizon: number
  /** The low sun, which is the moon at night. */
  sun: Point
  /** One per world, in order. Pictures stand on y. */
  islands: readonly Spot[]
  boat: Spot
  /** The sea answers a touch down to here: past the bottom of any screen, so there are fish everywhere. */
  shore: number
}

/** How big a Picture is at scale 1: this wide, this far above the water and this far below. */
export const PICTURE = { width: 640, above: 500, below: 40 } as const

const WIDE: readonly Layout[] = [
  { horizon: 520, sun: { x: 330, y: 400 }, islands: [{ x: 930, y: 770, scale: 1.34 }], boat: { x: 300, y: 890, scale: 1 }, shore: 1300 },
  { horizon: 480, sun: { x: 800, y: 330 }, islands: [{ x: 420, y: 670, scale: 1.08 }, { x: 1180, y: 700, scale: 1.08 }], boat: { x: 790, y: 905, scale: 0.88 }, shore: 1300 },
  { horizon: 430, sun: { x: 1130, y: 270 }, islands: [{ x: 350, y: 730, scale: 0.92 }, { x: 800, y: 500, scale: 0.74 }, { x: 1250, y: 730, scale: 0.92 }], boat: { x: 800, y: 890, scale: 0.8 }, shore: 1300 },
  { horizon: 360, sun: { x: 800, y: 230 }, islands: [{ x: 470, y: 455, scale: 0.68 }, { x: 1130, y: 455, scale: 0.68 }, { x: 300, y: 820, scale: 0.72 }, { x: 1300, y: 820, scale: 0.72 }], boat: { x: 800, y: 880, scale: 0.86 }, shore: 1300 },
  { horizon: 340, sun: { x: 545, y: 215 }, islands: [{ x: 290, y: 470, scale: 0.62 }, { x: 800, y: 440, scale: 0.62 }, { x: 1310, y: 470, scale: 0.62 }, { x: 370, y: 850, scale: 0.68 }, { x: 1230, y: 850, scale: 0.68 }], boat: { x: 800, y: 890, scale: 0.8 }, shore: 1300 },
]

/** A screen held upright sees far above and below the stage, so the islands take the room. */
const UPRIGHT: readonly Layout[] = [
  { horizon: 330, sun: { x: 330, y: 90 }, islands: [{ x: 830, y: 800, scale: 2 }], boat: { x: 620, y: 1260, scale: 1.5 }, shore: 2300 },
  { horizon: 60, sun: { x: 1180, y: -110 }, islands: [{ x: 600, y: 330, scale: 1.42 }, { x: 1010, y: 1000, scale: 1.42 }], boat: { x: 460, y: 1330, scale: 1.3 }, shore: 2300 },
  { horizon: -60, sun: { x: 1200, y: -220 }, islands: [{ x: 520, y: 140, scale: 1.15 }, { x: 1080, y: 620, scale: 1.15 }, { x: 460, y: 1080, scale: 1.1 }], boat: { x: 1130, y: 1300, scale: 1.2 }, shore: 2300 },
  { horizon: 20, sun: { x: 800, y: -130 }, islands: [{ x: 420, y: 270, scale: 1.08 }, { x: 1180, y: 330, scale: 1.08 }, { x: 420, y: 870, scale: 1.08 }, { x: 1180, y: 930, scale: 1.08 }], boat: { x: 800, y: 1300, scale: 1.3 }, shore: 2300 },
  { horizon: -40, sun: { x: 800, y: -190 }, islands: [{ x: 400, y: 150, scale: 1 }, { x: 1200, y: 190, scale: 1 }, { x: 800, y: 660, scale: 1 }, { x: 400, y: 1130, scale: 1 }, { x: 1200, y: 1170, scale: 1 }], boat: { x: 800, y: 1400, scale: 1.05 }, shore: 2300 },
]

export const MOST_WORLDS = WIDE.length

export function layoutFor(worlds: number, upright: boolean): Layout {
  const layouts = upright ? UPRIGHT : WIDE
  return layouts[Math.min(Math.max(1, worlds), MOST_WORLDS) - 1] as Layout
}

/** The touchable area of an island. */
export function hitOf({ x, y, scale }: Spot) {
  const [width, above] = [PICTURE.width * scale, PICTURE.above * scale * 0.94]
  return { x: x - width / 2, y: y - above, width, height: above + PICTURE.below * scale }
}

/** Where the boat puts in: just off the near shore of an island, on the side it comes from. */
export function landing(island: Spot, boat: Spot): Point {
  const side = Math.abs(boat.x - island.x) < 60 ? 0 : Math.sign(boat.x - island.x)
  return { x: island.x + side * 170 * island.scale, y: island.y + 62 * island.scale }
}
