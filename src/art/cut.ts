/** Path helpers for shapes that look cut out with scissors: smooth, but never quite perfect. */
export type XY = readonly [x: number, y: number]

/** The same seed always gives the same numbers, so scenes don't change between visits. */
export function random(seed: number): () => number {
  let state = seed * 2654435761
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n = (value: number) => Math.round(value * 10) / 10

function curveThrough(points: readonly XY[], closed: boolean): string {
  const count = points.length
  const at = (i: number): XY =>
    (closed ? points[(i + count) % count] : points[Math.min(count - 1, Math.max(0, i))]) ?? [0, 0]
  let d = ''
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1: XY = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: XY = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p2[0])} ${n(p2[1])}`
  }
  return d
}

/** A closed, rounded shape through these points. For bodies, clouds, snow. */
export function blob(points: readonly XY[]): string {
  const [x, y] = points[0] ?? [0, 0]
  return `M${n(x)} ${n(y)}${curveThrough(points, true)}Z`
}

/** Straight-sided shape whose edges bow very slightly, as scissors do. For walls, roofs, boxes. */
export function cut(points: readonly XY[], seed = 1, bow = 0.012): string {
  const next = random(seed)
  const [x0, y0] = points[0] ?? [0, 0]
  let d = `M${n(x0)} ${n(y0)}`
  points.forEach(([x, y], i) => {
    const [x2, y2] = points[(i + 1) % points.length] ?? [0, 0]
    const wander = (next() - 0.5) * 2 * bow
    d += `Q${n((x + x2) / 2 - (y2 - y) * wander)} ${n((y + y2) / 2 + (x2 - x) * wander)} ${n(x2)} ${n(y2)}`
  })
  return d + 'Z'
}

/** A rectangle cut by hand. */
export function slab(x: number, y: number, width: number, height: number, seed = 1, bow = 0.012): string {
  return cut([[x, y], [x + width, y], [x + width, y + height], [x, y + height]], seed, bow)
}

/** A smooth skyline through these points, filled down to `bottom`. For hills and drifts. */
export function ridge(points: readonly XY[], bottom: number): string {
  const [first, last] = [points[0] ?? [0, 0], points[points.length - 1] ?? [0, 0]]
  return `M${n(first[0])} ${n(bottom)}L${n(first[0])} ${n(first[1])}${curveThrough(points, false)}L${n(last[0])} ${n(bottom)}Z`
}

/** A slightly lumpy circle. */
export function disc(cx: number, cy: number, r: number, seed = 1, wobble = 0.03): string {
  const next = random(seed)
  const points: XY[] = []
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2
    const radius = r * (1 + (next() - 0.5) * 2 * wobble)
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius])
  }
  return blob(points)
}

/** Snow lying along a line of points: follows it on top, hangs in uneven soft lobes below. */
export function snowLine(line: readonly XY[], thickness: number, seed = 1): string {
  const next = random(seed)
  const top: XY[] = line.map(([x, y]) => [x, y - thickness * 0.45])
  const under: XY[] = []
  for (let i = line.length - 1; i > 0; i--) {
    const [x1, y1] = line[i] ?? [0, 0]
    const [x0, y0] = line[i - 1] ?? [0, 0]
    const lobes = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / (thickness * 2)))
    for (let j = 0; j < lobes; j++) {
      const drop = (t: number, amount: number): XY => [x1 + (x0 - x1) * t, y1 + (y0 - y1) * t + thickness * amount]
      under.push(drop((j + 0.12) / lobes, 0.35 + next() * 0.15))
      under.push(drop((j + 0.5) / lobes, 0.75 + next() * 0.6))
    }
  }
  return blob([...top, ...under])
}

/**
 * One tier of a paper fir tree, centred on x = 0: narrow at `top`, wide at `bottom`, with a fringe of
 * drooping points along a gently bulging lower edge.
 */
export function fringe(
  top: number,
  topHalf: number,
  bottom: number,
  bottomHalf: number,
  points: number,
  seed = 1,
  droop = 0.5,
): string {
  const next = random(seed)
  const height = bottom - top
  const bulge = height * 0.16
  const edge = (u: number) => bottom + bulge * (1 - u * u)
  let d = `M${n(-topHalf)} ${n(top)}Q${n(-topHalf - (bottomHalf - topHalf) * 0.34)} ${n(top + height * 0.62)} ${n(-bottomHalf)} ${n(edge(-1))}`
  const width = (bottomHalf * 2) / points
  for (let i = 0; i < points; i++) {
    const x0 = -bottomHalf + width * i
    const x1 = x0 + width
    // Each point hangs a little outwards, away from the trunk.
    const mid = (x0 + x1) / 2 + ((x0 + x1) / 2 / bottomHalf) * width * 0.22
    const tip = edge(mid / bottomHalf) + width * droop * (0.85 + next() * 0.35)
    const notch = edge(x1 / bottomHalf) - (i === points - 1 ? 0 : width * 0.16)
    d += `Q${n(x0 + width * 0.16)} ${n(tip - width * 0.1)} ${n(mid)} ${n(tip)}Q${n(x1 - width * 0.1)} ${n(tip - width * 0.12)} ${n(x1)} ${n(notch)}`
  }
  return d + `Q${n(topHalf + (bottomHalf - topHalf) * 0.34)} ${n(top + height * 0.62)} ${n(topHalf)} ${n(top)}Q0 ${n(top - Math.min(14, topHalf * 1.6))} ${n(-topHalf)} ${n(top)}Z`
}

/** A cloud of leaves: an oval with an uneven scalloped edge. */
export function scallop(cx: number, cy: number, rx: number, ry: number, lobes: number, seed = 1): string {
  const next = random(seed)
  const at = Array.from({ length: lobes }, (_, i): XY => {
    const angle = ((i + (next() - 0.5) * 0.35) / lobes) * Math.PI * 2
    const k = 0.93 + next() * 0.12
    return [cx + Math.cos(angle) * rx * k, cy + Math.sin(angle) * ry * k]
  })
  let d = `M${n(at[0]?.[0] ?? 0)} ${n(at[0]?.[1] ?? 0)}`
  at.forEach((from, i) => {
    const to = at[(i + 1) % lobes] ?? from
    const radius = Math.hypot(to[0] - from[0], to[1] - from[1]) * (0.52 + next() * 0.07)
    d += `A${n(radius)} ${n(radius)} 0 0 1 ${n(to[0])} ${n(to[1])}`
  })
  return d + 'Z'
}
