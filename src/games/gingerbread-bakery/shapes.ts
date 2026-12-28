import { distance, type Point } from '../../core/geometry.ts'
import { blob, cut, type XY } from '../../art/cut.ts'

/** Biscuit outlines, about 440 across, around 0,0. The drawing and the rules share them. */
export const SHAPES = ['person', 'heart', 'star', 'house'] as const
export type Shape = (typeof SHAPES)[number]

const mirrored = (half: readonly XY[]): XY[] => [...half, ...half.filter(([x]) => x !== 0).map(([x, y]): XY => [-x, y]).reverse()]

const OUTLINES: Record<Shape, { points: XY[]; straight?: boolean }> = {
  person: {
    points: mirrored([[0, -226], [66, -206], [97, -146], [72, -84], [122, -72], [186, -92], [224, -50], [200, 0], [122, 20], [116, 70], [156, 146], [146, 206], [88, 218], [40, 176], [0, 118]]),
  },
  heart: { points: mirrored([[0, -122], [54, -186], [140, -196], [208, -138], [216, -46], [160, 64], [74, 156], [0, 218]]) },
  star: {
    points: Array.from({ length: 20 }, (_, i): XY => {
      const angle = -Math.PI / 2 + ((i - 0.5) * Math.PI) / 10
      const radius = i % 4 < 2 ? 226 : 148
      return [Math.cos(angle) * radius, 14 + Math.sin(angle) * radius]
    }),
  },
  house: { straight: true, points: [[0, -214], [96, -124], [96, -176], [146, -176], [146, -76], [214, -12], [160, -12], [156, 212], [-156, 212], [-160, -12], [-214, -12]] },
}

export function outline(shape: Shape): string {
  const { points, straight } = OUTLINES[shape]
  return straight ? cut(points, 4, 0.014) : blob(points)
}

/** The outline as a many-sided polygon, following the same curves that `blob` draws. */
function polygon(shape: Shape): Point[] {
  const { points, straight } = OUTLINES[shape]
  if (straight) return points.map(([x, y]) => ({ x, y }))
  const at = (i: number): XY => points[(i + points.length) % points.length] ?? [0, 0]
  return points.flatMap((_, i) =>
    [0, 0.25, 0.5, 0.75].map((t) => {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      const along = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
      return { x: along(0), y: along(1) }
    }),
  )
}

/** How far inside the edge a point is. Negative outside. */
function depth(at: Point, edge: readonly Point[]): number {
  let inside = false
  let gap = Infinity
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % edge.length] ?? a
    if (a.y > at.y !== b.y > at.y && at.x < ((b.x - a.x) * (at.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
    const length = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1
    const t = Math.min(1, Math.max(0, ((at.x - a.x) * (b.x - a.x) + (at.y - a.y) * (b.y - a.y)) / length))
    gap = Math.min(gap, distance(at, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }))
  })
  return inside ? gap : -gap
}

/** A button's middle stays this far in from the edge... */
const INSET = 43
/** ...and this far from the next button's, so they never pile up. */
export const SPACING = 86
/** Letting go this far outside still counts as on the biscuit. */
const REACH = 105
const STEP = 8

interface Area {
  edge: Point[]
  spots: Point[]
}
const areas = new Map<Shape, Area>()
function areaOf(shape: Shape): Area {
  const known = areas.get(shape)
  if (known) return known
  const edge = polygon(shape)
  const spots: Point[] = []
  for (let x = -224; x <= 224; x += STEP) for (let y = -224; y <= 224; y += STEP) if (depth({ x, y }, edge) >= INSET) spots.push({ x, y })
  const area = { edge, spots }
  areas.set(shape, area)
  return area
}

/** Twelve places on each biscuit, all at least SPACING apart: room for as many as she can put on. */
const SEATS: Record<Shape, readonly XY[]> = {
  person: [[46, -158], [-50, -152], [4, -74], [-176, -44], [178, -44], [-80, -26], [88, -20], [4, 22], [-68, 88], [70, 88], [-110, 172], [112, 172]],
  heart: [[-98, -152], [94, -152], [172, -86], [-170, -80], [-74, -56], [58, -56], [142, 10], [-134, 22], [-8, 22], [70, 82], [-68, 100], [10, 160]],
  star: [[-2, -170], [-50, -68], [46, -68], [-176, -44], [178, -44], [-104, 16], [4, 16], [100, 16], [-50, 94], [46, 100], [-110, 166], [112, 166]],
  house: [[22, -128], [-62, -92], [100, -80], [-116, -14], [-26, -8], [64, 4], [-80, 70], [16, 82], [112, 82], [-110, 160], [-20, 166], [76, 166]],
}

/**
 * Where a button let go at `at` comes to rest: right there if there's room, else the nearest clear spot.
 * Null if it was nowhere near the biscuit, or if there's no clear spot left: then see `budgeUp`.
 */
export function restOn(shape: Shape, at: Point, others: readonly Point[]): Point | null {
  const { edge, spots } = areaOf(shape)
  if (depth(at, edge) < -REACH) return null
  const clear = (spot: Point) => others.every((other) => distance(spot, other) >= SPACING)
  if (depth(at, edge) >= INSET && clear(at)) return { x: Math.round(at.x), y: Math.round(at.y) }
  let best: Point | null = null
  for (const spot of spots) if ((!best || distance(at, spot) < distance(at, best)) && clear(spot)) best = spot
  return best
}

/**
 * On a nearly full biscuit there can be room in all but in the wrong places. Then every button moves over to one of
 * the twelve seats, closest first, so none is refused and none ends up under another. `at` is the new one.
 */
export function budgeUp<T extends Point>(shape: Shape, at: Point, others: readonly T[]): { rest: Point; others: T[] } | null {
  if (depth(at, areaOf(shape).edge) < -REACH || others.length >= SEATS[shape].length) return null
  const all: readonly Point[] = [at, ...others]
  const pairs = all.flatMap((from, who) => SEATS[shape].map(([x, y], seat) => ({ who, seat, x, y, far: distance(from, { x, y }) })))
  const seated = new Map<number, Point>()
  const taken = new Set<number>()
  for (const { who, seat, x, y } of pairs.sort((a, b) => a.far - b.far)) {
    if (seated.has(who) || taken.has(seat)) continue
    seated.set(who, { x, y })
    taken.add(seat)
  }
  return { rest: seated.get(0) ?? at, others: others.map((other, i) => ({ ...other, ...seated.get(i + 1) })) }
}
