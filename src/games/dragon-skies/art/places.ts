/** The three skies: their colours, what's in the distance, and what grows below. */
import { blob, cut, disc, random, ridge, scallop, slab, snowLine, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { around, flat, light, line, paper, placed, type Art } from '../../../art/sheets.ts'
import type { FlightId } from '../sim/flight.ts'

export interface Place {
  /** Bands of sky, from the top down. */
  sky: readonly string[]
  /** The ground: a lit edge, then nearer and nearer. */
  edge: string
  land: string
  near: string
  deep: string
  underFar: string
  underMiddle: string
}

const cream = mix('snow', 'honey', 0.2)
const peach = mix(mix('berry', 'honey', 0.45), 'snow', 0.56)

export const PLACES: Record<FlightId, Place> = {
  // The end of a warm day.
  valley: {
    sky: [mix('dusk', 'plum', 0.22), mix(mix('dusk', 'haze', 0.4), 'plum', 0.16), mix(mix('haze', 'berry', 0.2), 'snow', 0.2), peach, mix(mix('honey', 'berry', 0.12), 'snow', 0.46), mix('honey', 'snow', 0.55)],
    edge: mix(mix('moss', 'honey', 0.42), 'snow', 0.08),
    land: mix(mix('moss', 'pine', 0.24), 'honey', 0.2),
    near: mix(mix('moss', 'pine', 0.56), 'honey', 0.08),
    deep: mix('pine', 'night', 0.18),
    underFar: mix(mix('plum', 'haze', 0.55), 'berry', 0.16),
    underMiddle: mix(mix('moss', 'honey', 0.3), 'plum', 0.2),
  },
  // Early, and very cold.
  peaks: {
    sky: [mix('dusk', 'haze', 0.45), mix('haze', 'dusk', 0.16), mix('haze', 'snow', 0.22), mix(mix('haze', 'berry', 0.16), 'snow', 0.45), mix(mix('snow', 'berry', 0.16), 'honey', 0.1), mix('snow', 'honey', 0.24)],
    edge: palette.snow,
    land: mix('snow', 'haze', 0.32),
    near: mix('haze', 'snow', 0.24),
    deep: mix('haze', 'dusk', 0.42),
    underFar: mix(mix('haze', 'dusk', 0.34), 'snow', 0.14),
    underMiddle: mix('haze', 'dusk', 0.2),
  },
  // Above the clouds, in the middle of the night.
  stars: {
    sky: [mix('night', shade.shadow, 0.34), palette.night, mix('night', 'plum', 0.24), mix('night', 'plum', 0.5), mix(mix('dusk', 'plum', 0.58), 'night', 0.14), mix(mix('dusk', 'plum', 0.5), 'haze', 0.2)],
    edge: mix('haze', 'snow', 0.34),
    land: mix('haze', 'dusk', 0.18),
    near: mix(mix('haze', 'dusk', 0.52), 'plum', 0.1),
    deep: mix(mix('dusk', 'plum', 0.2), 'night', 0.26),
    underFar: mix(mix('dusk', 'plum', 0.45), 'night', 0.2),
    underMiddle: mix(mix('dusk', 'haze', 0.16), 'plum', 0.16),
  },
}

const SEED: Record<FlightId, number> = { valley: 4, peaks: 9, stars: 14 }
/** Long and flat, like something torn. */
const streak = (x: number, y: number, k: number) => blob([[-150, 6], [-90, -10], [-40, -12], [6, -30], [54, -22], [90, -8], [160, 4], [90, 16], [-70, 18]].map(([dx = 0, dy = 0]): XY => [x + dx * k, y + dy * k]))

/** Drawn for a view `w` by `h`, from its top left corner. */
export function skyArt(id: FlightId, w: number, h: number): Art {
  const { sky } = PLACES[id]
  const next = random(SEED[id])
  const all: Art = [
    flat(`M0 0H${w}V${h}H0Z`, sky[0] ?? palette.haze),
    ...sky.slice(1).map((tone, i) => {
      const y = h * (0.12 + i * 0.115)
      return flat(ridge(Array.from({ length: 8 }, (_, k): XY => [-60 + (k * (w + 120)) / 7, y + Math.sin(k * 1.2 + i * 1.8) * 16 + next() * 8]), h + 80), tone)
    }),
  ]
  if (id === 'stars') {
    const [x, y, r] = [w * 0.7, h * 0.2, h * 0.095]
    const moon = mix('snow', 'honey', 0.3)
    return [
      ...all,
      ...Array.from({ length: 80 }, () => flat(disc(next() * w, next() * h * 0.62, 1.4 + next() * 2.6, 3, 0.1), next() < 0.3 ? palette.honey : palette.snow, 0.45 + next() * 0.5)),
      light(x, y, r * 3.4, 1), paper(disc(x, y, r, 3, 0.008), moon, 2),
      ...[[-0.3, -0.2, 0.2], [0.34, 0.24, 0.15], [-0.1, 0.46, 0.12], [0.3, -0.42, 0.1]].map(([a = 0, b = 0, s = 0], i) => flat(disc(x + a * r, y + b * r, s * r, i + 2, 0.06), mix(moon, 'ginger', 0.18), 0.7)),
    ]
  }
  const sun = id === 'valley' ? { x: w * 0.68, y: h * 0.47, r: 84 } : { x: w * 0.24, y: h * 0.3, r: 54 }
  const wisp = id === 'valley' ? mix(peach, 'snow', 0.3) : mix('snow', 'haze', 0.1)
  return [
    ...all, light(sun.x, sun.y, h * (id === 'valley' ? 0.46 : 0.3), id === 'valley' ? 1.5 : 0.8), flat(disc(sun.x, sun.y, sun.r, 3, 0.01), mix('snow', 'honey', id === 'valley' ? 0.5 : 0.22)),
    paper(streak(w * 0.3, h * 0.17, 1.1), wisp, 2), paper(streak(w * 0.82, h * 0.26, 0.9), wisp, 2), paper(streak(w * 0.08, h * 0.36, 0.8), wisp, 1.6),
  ]
}

export const FAR = { width: 2200, height: 560 } as const
export const MIDDLE = { width: 2600, height: 560 } as const

const spread = (width: number, count: number, seed: number, make: (i: number, next: () => number) => [reach: number, art: Art]): Art => {
  const next = random(seed)
  return around(width, Array.from({ length: count }, (_, i): [number, number, Art] => [((i + 0.25 + next() * 0.5) * width) / count, ...make(i, next)]))
}
/** A line of hills that meets itself at the ends. */
const rolling = (width: number, y: number, swing: number, waves: number): string =>
  ridge(Array.from({ length: 25 }, (_, i): XY => [(i * width) / 24, y - Math.sin((i / 24) * Math.PI * 2 * waves) * swing - Math.sin((i / 24) * Math.PI * 2 * (waves + 1)) * swing * 0.5]), 60)

const cottage = (wall: string, roof: string, k: number): Art => [
  paper(slab(-46, -56, 92, 62, 3), wall, 2), paper(cut([[-62, -50], [-34, -104], [34, -104], [62, -50]], 4), roof, 2.4), paper(slab(18, -122, 15, 34, 2), mix(roof, 'night', 0.25), 1),
  light(-20, -28, 46 * k, 0.8), flat(slab(-33, -42, 24, 24, 5), palette.honey), line('M-21 -42V-18M-33 -30H-9', roof, 2.6), flat('M8 6L8 -26Q20 -40 32 -26L32 6Z', mix(roof, 'night', 0.2)),
]
const peak = (r: number, h: number, rock: string, snow: string, seed: number): Art => {
  const next = random(seed)
  const lean = (next() - 0.5) * r * 0.3
  return [
    paper(cut([[-r, 40], [-r * 0.45, -h * 0.55], [lean, -h], [r * 0.4, -h * 0.6], [r, 40]], seed, 0.03), rock, 4),
    flat(cut([[lean, -h], [r * 0.4, -h * 0.6], [r, 40], [r * 0.2, 40], [lean + r * 0.06, -h * 0.5]], seed), mix(rock, 'night', 0.12), 0.8),
    flat(`M${lean} ${-h}L${r * 0.36} ${-h * 0.63}L${r * 0.2} ${-h * 0.55}L${r * 0.08} ${-h * 0.67}L${-r * 0.08} ${-h * 0.5}L${-r * 0.2} ${-h * 0.62}L${-r * 0.42} ${-h * 0.56}Z`, snow),
  ]
}
const puffs = (x: number, w: number, tone: string, seed: number): Art => [paper(scallop(x, 30, w, w * 0.42, 9, seed), tone, 4)]

export function farArt(id: FlightId): Art {
  const c = PLACES[id]
  if (id === 'valley') {
    const pale = mix(c.underFar, 'snow', 0.24)
    return [paper(rolling(FAR.width, -210, 44, 2), pale, 3), paper(rolling(FAR.width, -110, 34, 3), mix(c.underFar, 'snow', 0.1), 3), paper(rolling(FAR.width, -30, 14, 2), c.underFar, 3)]
  }
  if (id === 'peaks') {
    return [
      ...spread(FAR.width, 5, 5, (i, next) => { const r = 240 + next() * 90; return [r, peak(r, 330 + next() * 170, mix(mix('haze', 'dusk', 0.3), 'snow', 0.26), mix('snow', 'berry', 0.06), i + 2)] }),
      ...spread(FAR.width, 6, 12, (i, next) => { const r = 180 + next() * 60; return [r, peak(r, 180 + next() * 110, mix('haze', 'dusk', 0.36), palette.snow, i + 11)] }),
      paper(rolling(FAR.width, -30, 14, 3), c.underFar, 3),
    ]
  }
  // Towers of cloud.
  return [
    ...spread(FAR.width, 6, 7, (i, next) => { const w = 150 + next() * 90; const tone = mix(c.underFar, 'night', 0.24); return [w * 1.2, [...placed(puffs(0, w, tone, i + 2), 0, -190 - next() * 60), ...placed(puffs(30, w * 1.15, tone, i + 5), 0, -90)]] }),
    ...spread(FAR.width, 8, 17, (i, next) => { const w = 170 + next() * 70; return [w * 1.2, placed(puffs(0, w, c.underFar, i + 3), 0, -40 - next() * 40)] }),
    flat(`M0 -40H${FAR.width}V60H0Z`, c.underFar),
  ]
}

export function middleArt(id: FlightId): Art {
  const c = PLACES[id]
  if (id === 'valley') {
    const hill = mix(c.underMiddle, 'plum', 0.14)
    const roofs = [mix('berry', 'plum', 0.36), mix('dusk', 'plum', 0.3), mix('ginger', 'plum', 0.4)]
    return [
      paper(rolling(MIDDLE.width, -150, 36, 2), hill, 4),
      // A village with its lamps lit already.
      ...spread(MIDDLE.width, 9, 21, (i, next) => { const k = 0.6 + next() * 0.22; return [70, placed(cottage(mix(cream, 'plum', 0.2), roofs[i % 3] ?? palette.plum, 1), 0, -118 + next() * 22, { scale: k })] }),
      paper(rolling(MIDDLE.width, -76, 20, 3), mix(hill, c.underMiddle, 0.6), 4),
      ...spread(MIDDLE.width, 13, 8, (i, next) => { const k = 0.55 + next() * 0.4; return [60, placed(roundTree(mix(c.underMiddle, 'pine', 0.12 + (i % 3) * 0.07), mix(c.underMiddle, 'plum', 0.5), i + 2), 0, -58 + next() * 20, { scale: k })] }),
      paper(rolling(MIDDLE.width, -26, 10, 2), c.underMiddle, 4),
    ]
  }
  if (id === 'peaks') {
    return [
      paper(rolling(MIDDLE.width, -130, 40, 2), mix(c.underMiddle, 'snow', 0.4), 4),
      ...spread(MIDDLE.width, 16, 31, (i, next) => { const k = 0.5 + next() * 0.45; return [60, placed(fir(mix(mix('pine', 'dusk', 0.42), 'haze', 0.24 + (i % 3) * 0.1), i + 3), 0, -92 + next() * 34, { scale: k })] }),
      paper(rolling(MIDDLE.width, -40, 18, 3), mix(c.underMiddle, 'snow', 0.16), 4),
      flat(`M0 -14H${MIDDLE.width}V60H0Z`, c.underMiddle),
    ]
  }
  return [
    ...spread(MIDDLE.width, 9, 27, (i, next) => { const w = 180 + next() * 80; return [w * 1.2, placed(puffs(0, w, mix(c.underMiddle, 'night', 0.16), i + 4), 0, -70 - next() * 60)] }),
    ...spread(MIDDLE.width, 10, 37, (i, next) => { const w = 170 + next() * 60; return [w * 1.2, placed(puffs(0, w, c.underMiddle, i + 6), 0, -10 - next() * 20)] }),
    flat(`M0 -10H${MIDDLE.width}V60H0Z`, c.underMiddle),
  ]
}

// --- What stands along the way ------------------------------------------------------------------------------------

const roundTree = (leaf: string, bark: string, seed: number): Art => [
  paper(cut([[-11, 6], [-7, -110], [7, -110], [11, 6]], seed), bark, 2),
  paper(scallop(-36, -138, 52, 42, 9, seed), mix(leaf, 'night', 0.16), 3), paper(scallop(36, -146, 52, 44, 9, seed + 1), mix(leaf, 'night', 0.1), 3),
  paper(scallop(0, -188, 70, 58, 11, seed + 2), leaf, 4), flat(scallop(-20, -210, 36, 22, 7, seed + 3), mix(leaf, 'honey', 0.32)),
]
const fir = (leaf: string, seed: number): Art => [
  paper(slab(-8, -34, 16, 40, seed), shade.woodDark, 1.4),
  ...[[-20, 74, 92], [-82, 58, 84], [-138, 40, 76]].flatMap(([y = 0, half = 0, h = 0], i): Art => [
    paper(cut([[-half, y], [0, y - h], [half, y]], seed + i, 0.05), mix(leaf, 'snow', i * 0.08), 3),
    paper(snowLine([[-half * 0.52, y - h * 0.48], [0, y - h], [half * 0.52, y - h * 0.48]], 15, seed + i), palette.snow, 0.8),
  ]),
]
const bush = (leaf: string, berry: string, seed: number): Art => [
  paper(scallop(-34, -26, 44, 36, 8, seed), mix(leaf, 'night', 0.14), 2.4), paper(scallop(22, -34, 54, 44, 10, seed + 1), leaf, 3),
  ...[[0, -52], [30, -30], [48, -48], [14, -18], [-34, -34]].map(([x = 0, y = 0], i) => flat(disc(x, y, 5.6, i + 2, 0.05), berry)),
]
const posy = (petal: string, leaf: string, seed: number): Art => {
  const next = random(seed)
  return [-34, 0, 32].flatMap((x, i): Art => {
    const h = 46 + next() * 30
    return [line(`M${x} 4Q${x - 5} ${-h / 2} ${x + 2} ${-h}`, leaf, 5), paper(scallop(x + 2, -h - 6, 17, 16, 6, seed + i), petal, 1.2), flat(disc(x + 2, -h - 6, 5.5, 3), cream)]
  })
}
const grasses = (tone: string, seed: number): Art => {
  const next = random(seed)
  return [-30, -16, -4, 10, 24].map((x, i) => flat(`M${x - 5} 4Q${x - 3} -24 ${x + (i - 2) * 6} ${-44 - next() * 24}Q${x + 7} -20 ${x + 6} 4Z`, mix(tone, 'honey', (i % 2) * 0.22)))
}
const drift = (seed: number): Art => [paper(blob([[-96, 10], [-70, -22], [-22, -36], [30, -30], [78, -14], [104, 10], [0, 20]]), palette.snow, 2.4), flat(blob([[-60, 6], [0, -4], [70, 4], [50, 12], [-30, 14]]), shade.snowShade, 0.7 + (seed % 2) * 0.1)]
const crystal = (tone: string, seed: number): Art => [
  paper(cut([[-34, 8], [-48, -46], [-30, -66], [-14, 8]], seed), mix(tone, 'dusk', 0.2), 2), paper(cut([[-14, 8], [-24, -88], [2, -118], [22, -84], [18, 8]], seed + 1), tone, 2.6), paper(cut([[16, 8], [24, -52], [46, -70], [44, 8]], seed + 2), mix(tone, 'snow', 0.3), 2),
  flat('M-24 -88L2 -118L4 8L-12 8Z', palette.snow, 0.4),
]
const cloudlet = (tone: string, seed: number): Art => [paper(scallop(0, 6, 96, 44, 8, seed), tone, 3), flat(scallop(-26, -10, 38, 16, 6, seed + 1), palette.snow, 0.28)]
const starflower = (tone: string, seed: number): Art => [
  line('M0 6Q-10 -40 4 -78', mix('moss', 'dusk', 0.4), 6), light(4, -90, 62, 0.8),
  paper(cut([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i): XY => { const [a, r] = [(i / 10) * Math.PI * 2 - Math.PI / 2, i % 2 ? 13 : 30]; return [4 + Math.cos(a) * r, -90 + Math.sin(a) * r] }), seed, 0.03), tone, 1.6), flat(disc(4, -90, 6, 3), palette.snow),
]

/** Behind her, and in front of the picture. */
export function besides(id: FlightId): { back: readonly Art[]; front: readonly Art[] } {
  const c = PLACES[id]
  if (id === 'valley') {
    const leaf = mix(mix('moss', 'pine', 0.42), 'honey', 0.12)
    const bark = mix('plum', 'ginger', 0.3)
    return {
      back: [placed(roundTree(leaf, bark, 3), 0, 0, { scale: 0.8 }), bush(mix(leaf, 'honey', 0.14), palette.berry, 5), placed(roundTree(mix(leaf, 'ginger', 0.24), bark, 8), 0, 0, { scale: 0.62 }), placed(cottage(cream, mix('berry', 'plum', 0.3), 1.6), 0, 0, { scale: 1.1 }), bush(leaf, palette.honey, 9)],
      front: [posy(palette.berry, c.edge, 3), grasses(mix('moss', 'pine', 0.3), 4), posy(palette.honey, c.edge, 6), grasses(c.edge, 7), posy(mix('dusk', 'haze', 0.4), c.edge, 9)],
    }
  }
  if (id === 'peaks') {
    const leaf = mix('pine', 'dusk', 0.24)
    return { back: [fir(leaf, 3), drift(1), fir(mix(leaf, 'haze', 0.16), 6), crystal(mix('haze', 'dusk', 0.2), 2), placed(fir(leaf, 9), 0, 0, { scale: 0.74 })], front: [drift(2), crystal(mix(mix('haze', 'berry', 0.2), 'snow', 0.2), 5), drift(3)] }
  }
  return { back: [cloudlet(c.edge, 3), starflower(palette.honey, 2), cloudlet(mix(c.edge, 'haze', 0.4), 6), starflower(mix('berry', 'snow', 0.46), 5)], front: [cloudlet(mix(c.near, 'snow', 0.12), 4), starflower(palette.honey, 7), cloudlet(mix(c.near, 'snow', 0.2), 8)] }
}
