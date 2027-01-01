import { clamp, MIN_TARGET, type Point } from '../core/geometry.ts'

export interface Spot extends Point {
  scale: number
}
export interface Layout {
  /** Where the sea meets the sky. */
  horizon: number
  /** The low sun, which is the moon at night. */
  sun: Point
  boat: Spot
  /** The island Pip is beside. Pictures stand on y. */
  front: Spot
  /** The one to its right. The one to its left is its mirror image. */
  side: Spot
  /** All the others, in two rows along the horizon. */
  far: { rows: readonly [number, number]; scale: number; /** Between neighbours, if there's room. */ gap: number; /** Furthest from the middle. */ reach: number }
  arrows: { y: number; scale: number }
  /** What can be seen from side to side on any screen this way up, and how far down the sea moves. */
  view: { left: number; right: number; bottom: number }
}

/** How big a Picture is at scale 1: this wide, this far above the water and this far below. */
export const PICTURE = { width: 640, above: 500, below: 40 } as const

const WIDE: Layout = {
  horizon: 190,
  sun: { x: 800, y: 95 },
  boat: { x: 385, y: 930, scale: 0.66 },
  front: { x: 830, y: 868, scale: 0.98 },
  side: { x: 1350, y: 655, scale: 0.59 },
  far: { rows: [268, 364], scale: 0.3, gap: 250, reach: 600 },
  arrows: { y: 830, scale: 1 },
  view: { left: -400, right: 2000, bottom: 1120 },
}

/** A screen held upright sees far above and below the stage, so the islands take the room. */
const UPRIGHT: Layout = {
  horizon: -250,
  sun: { x: 800, y: -385 },
  boat: { x: 500, y: 1410, scale: 1 },
  front: { x: 850, y: 1175, scale: 1.35 },
  side: { x: 1250, y: 535, scale: 0.94 },
  far: { rows: [-60, 90], scale: 0.46, gap: 300, reach: 600 },
  arrows: { y: 1390, scale: 1.25 },
  view: { left: 0, right: 1600, bottom: 1600 },
}

/** With fewer there's no ring to sail round. With more, the far ones are too close together for a fingertip. */
export const FEWEST_WORLDS = 4
export const MOST_WORLDS = 12

export const layoutFor = (upright: boolean): Layout => (upright ? UPRIGHT : WIDE)

/** `value` brought round into 0 up to `count`. */
export const wrap = (value: number, count: number) => ((value % count) + count) % count

/** How many places island `i` is from the front, the short way round: minus is to the left. */
export const placesFrom = (i: number, turn: number, count: number) => wrap(i - turn + count / 2, count) - count / 2

/** Close enough to step ashore. */
export const isNear = (i: number, turn: number, count: number) => Math.abs(placesFrom(i, turn, count)) < 1.25

const soft = (t: number) => t * t * (3 - 2 * t)
const between = (a: Spot, b: Spot, t: number): Spot => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, scale: a.scale + (b.scale - a.scale) * t })

/**
 * Where island `i` is when the ring has turned by `turn` islands. A whole number is a resting place, with that island
 * in front. They keep their order all the way round, so she can learn who lives next to whom.
 */
export function spotOf(i: number, turn: number, count: number, { front, side, far }: Layout): Spot {
  const places = placesFrom(i, turn, count)
  const away = Math.abs(places)
  const mirror = places < 0 ? -1 : 1
  const beside = { ...side, x: 800 + (side.x - 800) * mirror }
  if (away <= 1) return between(front, beside, soft(away))
  const reach = Math.min(far.reach, ((count - 4) / 2) * far.gap)
  const along = (t: number): Spot => ({ x: 800 + mirror * reach * (1 - t), y: far.rows[i % 2 ? 1 : 0], scale: far.scale })
  return away < 2 ? between(beside, along(0), soft(away - 1)) : along((away - 2) / Math.max(0.5, count / 2 - 2))
}

/** The touchable area of an island, never less than a fingertip. */
export function hitOf({ x, y, scale }: Spot) {
  const width = Math.max(MIN_TARGET, PICTURE.width * scale)
  const above = Math.max(MIN_TARGET, PICTURE.above * scale * 0.94)
  return { x: x - width / 2, y: y - above, width, height: above + PICTURE.below * scale }
}

/** The island she touched, or -1 for the sea. Nearer ones come first. Where small ones crowd, it's the closest. */
export function islandAt(at: Point, spots: readonly Spot[], { far }: Layout): number {
  let best = -1
  let bestRank = Infinity
  spots.forEach((spot, i) => {
    const hit = hitOf(spot)
    if (at.x < hit.x || at.x > hit.x + hit.width || at.y < hit.y || at.y > hit.y + hit.height) return
    const big = spot.scale > far.scale * 1.4
    const rank = big ? -spot.y - 1e4 : Math.hypot(at.x - spot.x, at.y - (spot.y - PICTURE.above * 0.45 * spot.scale))
    if (rank < bestRank) [best, bestRank] = [i, rank]
  })
  return best
}

/** Where the boat puts in: just off the near shore of an island, on the side it comes from. */
export function landing(island: Spot, boat: Spot): Point {
  const side = Math.abs(boat.x - island.x) < 60 ? 0 : Math.sign(boat.x - island.x)
  return { x: island.x + side * 170 * island.scale, y: island.y + 62 * island.scale }
}

/** One torn strip of sea. `near` is 0 at the horizon and 1 close to. */
export interface SeaRow {
  y: number
  near: number
  seed: number
}
export function seaRows(horizon: number): SeaRow[] {
  const rows: SeaRow[] = []
  for (let i = 0, y = horizon; y < 2400; i++, y += 26 + i * 5.5) rows.push({ y: Math.round(y), near: clamp((y - horizon) / 760, 0, 1), seed: i + 3 })
  return rows
}

/** Rows that slide by together as the boat sails, and where they stop. */
export interface SeaBand {
  rows: readonly SeaRow[]
  bottom: number
  /** How far it slides for each island that goes by. */
  slide: number
}
const BANDS = 3
/** The sea between the sun's path on the water and the bottom of the view. Nearer bands slide further. */
export function seaBands({ horizon, view }: Layout): SeaBand[] {
  const all = seaRows(horizon)
  const first = all.findIndex((row) => row.y > horizon + 140)
  const last = all.findIndex((row) => row.y >= view.bottom)
  const each = Math.ceil((last - first) / BANDS)
  return Array.from({ length: BANDS }, (_, band) => {
    const end = Math.min(last, first + (band + 1) * each)
    const rows = all.slice(first + band * each, end)
    const next = all[end]?.y ?? 2400
    const near = rows.reduce((sum, row) => sum + row.near, 0) / rows.length
    // Tucked under the next band. The last one stops just short of the next still row, in the same colour.
    return { rows, bottom: band === BANDS - 1 ? next - 20 : next + 44, slide: 60 + near * 480 }
  })
}
