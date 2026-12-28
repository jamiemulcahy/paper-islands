import type { XY } from '../../art/cut.ts'

/** 'half' is a square cut corner to corner; 'dome' is half a circle. Two of either fill a whole space. */
export type Shape = 'circle' | 'square' | 'triangle' | 'star' | 'heart' | 'oblong' | 'hexagon' | 'half' | 'dome'

/** Corners softened a little, and edges bowed a hair, as scissors would. */
function softened(corners: readonly XY[], radius: number): XY[] {
  const points: XY[] = []
  corners.forEach((corner, i) => {
    const before = corners[(i + corners.length - 1) % corners.length] ?? corner
    const after = corners[(i + 1) % corners.length] ?? corner
    const towards = (to: XY): XY => {
      const length = Math.hypot(to[0] - corner[0], to[1] - corner[1]) || 1
      const t = Math.min(0.45, radius / length)
      return [corner[0] + (to[0] - corner[0]) * t, corner[1] + (to[1] - corner[1]) * t]
    }
    const [a, b] = [towards(before), towards(after)]
    for (let step = 0; step <= 4; step++) {
      const t = step / 4
      const at = (k: 0 | 1) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * corner[k] + t ** 2 * b[k]
      points.push([at(0), at(1)])
    }
    const bow = (i % 2 ? 0.006 : -0.006)
    points.push([(corner[0] + after[0]) / 2 - (after[1] - corner[1]) * bow, (corner[1] + after[1]) / 2 + (after[0] - corner[0]) * bow])
  })
  return points
}

const arc = (r: number, from: number, to: number, steps: number): XY[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / steps
    return [Math.cos(angle) * r, Math.sin(angle) * r]
  })

/** How far a half's own middle sits from the middle of the whole space. */
export const halfOffset = (size: number) => size / 6
export const domeOffset = (size: number) => size * 0.212

function draw(shape: Shape, size: number): XY[] {
  const h = size / 2
  switch (shape) {
    case 'circle':
      return arc(h, 0, Math.PI * 2, 56).slice(0, -1)
    case 'square':
      return softened([[-h, -h], [h, -h], [h, h], [-h, h]], 12)
    case 'oblong':
      return softened([[-size * 0.35, -h], [size * 0.35, -h], [size * 0.35, h], [-size * 0.35, h]], 12)
    case 'triangle':
      return softened([[0, -h], [h * 1.1, h], [-h * 1.1, h]], 14)
    case 'hexagon':
      return softened(Array.from({ length: 6 }, (_, i): XY => [Math.cos((i * Math.PI) / 3) * h * 1.08, Math.sin((i * Math.PI) / 3) * h * 1.08]), 10)
    case 'star':
      return softened(
        Array.from({ length: 10 }, (_, i): XY => {
          const [angle, r] = [-Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? h * 0.62 : h * 1.12]
          return [Math.cos(angle) * r, Math.sin(angle) * r + h * 0.1]
        }),
        10,
      )
    case 'heart':
      return Array.from({ length: 60 }, (_, i): XY => {
        const t = (i / 60) * Math.PI * 2
        return [Math.sin(t) ** 3 * h * 1.04, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) * (h / 14.6)]
      })
    case 'half': {
      const o = halfOffset(size)
      return softened([[-h + o, -h - o], [h + o, h - o], [-h + o, h - o]], 8)
    }
    case 'dome': {
      const o = domeOffset(size)
      return arc(h, Math.PI, Math.PI * 2, 32).map(([x, y]) => [x, y + o])
    }
  }
}

const known = new Map<string, XY[]>()

/** The outline as points round 0,0. The present and its space both come from here, so they always match. */
export function outline(shape: Shape, size: number): XY[] {
  const key = `${shape}${size}`
  const points = known.get(key) ?? draw(shape, size)
  known.set(key, points)
  return points
}

export interface Bounds {
  left: number
  right: number
  top: number
  bottom: number
}

/** The box round a shape after turning it, relative to its own 0,0. */
export function bounds(shape: Shape, size: number, degrees = 0): Bounds {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
  const turned = outline(shape, size).map(([x, y]) => [x * cos - y * sin, x * sin + y * cos] as const)
  const [xs, ys] = [turned.map(([x]) => x), turned.map(([, y]) => y)]
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

const n = (value: number) => Math.round(value * 10) / 10
export const toPath = (points: readonly XY[]) => (points.length ? `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z` : '')

function keepBelow(points: readonly XY[], nx: number, ny: number, limit: number): XY[] {
  const kept: XY[] = []
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a
    const [da, db] = [a[0] * nx + a[1] * ny - limit, b[0] * nx + b[1] * ny - limit]
    if (da <= 0) kept.push(a)
    if (da <= 0 !== db <= 0) {
      const t = da / (da - db)
      kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  })
  return kept
}

/** The part of a shape inside a straight band: ribbons and stripes, without the cost of an SVG clip path. */
export function band(points: readonly XY[], degrees: number, from: number, to: number): string {
  const [nx, ny] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
  return toPath(keepBelow(keepBelow(points, nx, ny, to), -nx, -ny, -from))
}

/** Whether a small thing of this radius fits wholly inside. */
export function holds(points: readonly XY[], x: number, y: number, radius: number): boolean {
  let inside = false
  let close = Infinity
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length] ?? [x1, y1]
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside
    const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1)))
    close = Math.min(close, Math.hypot(x - x1 - (x2 - x1) * t, y - y1 - (y2 - y1) * t))
  })
  return inside && close >= radius
}
