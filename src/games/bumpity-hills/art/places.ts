/** The four places: their colours, what's in the distance, and what grows and stands beside the road. */
import { blob, cut, disc, random, ridge, scallop, slab, snowLine, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { around, flat, light, line, paper, placed, type Art } from '../../../art/sheets.ts'
import type { TrackId } from '../sim/track.ts'

export interface Place {
  /** Bands of sky, from the top down. */
  sky: readonly string[]
  /** Behind the road, the road, its edges, the bank in front, and the deep of it. */
  verge: string
  vergeLight: string
  road: string
  edge: string
  dash: string
  bank: string
  deep: string
  puddle: string
  puddleLight: string
  /** What the puddles leave on a car. */
  splat: string
  /** Below each band of the distance. */
  underFar: string
  underMiddle: string
}

const cream = mix('snow', 'honey', 0.2)
const pink = mix(mix('berry', 'snow', 0.6), 'plum', 0.08)
const choc = mix('ginger', 'plum', 0.72)
const farmAir = mix(mix('haze', 'moss', 0.3), 'snow', 0.45)
const seaAir = mix('haze', 'snow', 0.5)
const cakeAir = mix(mix('berry', 'snow', 0.82), 'honey', 0.12)
const moonAir = mix('dusk', 'night', 0.5)
const sand = mix(mix('honey', 'snow', 0.48), 'ginger', 0.1)

export const PLACES: Record<TrackId, Place> = {
  farm: {
    sky: [mix('dusk', 'haze', 0.62), mix('haze', 'snow', 0.08), mix('haze', 'snow', 0.35), mix(mix('honey', 'snow', 0.78), 'haze', 0.2), mix('honey', 'snow', 0.68)],
    verge: mix(mix('moss', 'pine', 0.22), 'honey', 0.16),
    vergeLight: mix(mix('moss', 'honey', 0.36), 'pine', 0.04),
    road: mix(mix('ginger', 'snow', 0.5), 'plum', 0.06),
    edge: mix(mix('ginger', 'snow', 0.24), 'plum', 0.16),
    dash: mix(mix('ginger', 'snow', 0.72), 'honey', 0.1),
    bank: mix(mix('moss', 'pine', 0.4), 'honey', 0.12),
    deep: mix('pine', 'moss', 0.28),
    puddle: mix('ginger', 'plum', 0.55),
    puddleLight: mix(mix('ginger', 'plum', 0.45), 'snow', 0.3),
    splat: mix('ginger', 'plum', 0.6),
    underFar: mix(farmAir, 'moss', 0.5),
    underMiddle: mix(farmAir, 'pine', 0.42),
  },
  beach: {
    sky: [mix('dusk', 'haze', 0.45), mix('haze', 'dusk', 0.12), mix('haze', 'snow', 0.25), mix('haze', 'snow', 0.55), mix('snow', 'honey', 0.18)],
    verge: mix(sand, 'ginger', 0.14),
    vergeLight: mix(sand, 'snow', 0.3),
    road: mix(mix('ginger', 'snow', 0.42), 'dusk', 0.1),
    edge: mix(mix('ginger', 'snow', 0.2), 'plum', 0.18),
    dash: mix(mix('ginger', 'snow', 0.62), 'dusk', 0.04),
    bank: sand,
    deep: mix(sand, 'ginger', 0.28),
    puddle: mix('dusk', 'moss', 0.35),
    puddleLight: mix('haze', 'snow', 0.62),
    splat: mix(sand, 'ginger', 0.42),
    underFar: mix('dusk', 'moss', 0.24),
    underMiddle: mix(sand, seaAir, 0.3),
  },
  cakes: {
    sky: [mix(mix('dusk', 'berry', 0.24), 'snow', 0.48), mix(mix('haze', 'berry', 0.24), 'snow', 0.42), mix(mix('berry', 'snow', 0.8), 'haze', 0.24), mix('berry', 'snow', 0.86), mix('honey', 'snow', 0.72)],
    verge: mix(pink, 'snow', 0.12),
    vergeLight: mix(pink, 'snow', 0.5),
    road: mix(mix('ginger', 'honey', 0.4), 'snow', 0.42),
    edge: mix(mix('ginger', 'honey', 0.2), 'snow', 0.12),
    dash: palette.snow,
    bank: mix('snow', 'honey', 0.1),
    deep: mix(mix('ginger', 'honey', 0.5), 'snow', 0.32),
    puddle: choc,
    puddleLight: mix(choc, 'snow', 0.32),
    splat: choc,
    underFar: mix(cakeAir, pink, 0.45),
    underMiddle: mix(pink, cakeAir, 0.3),
  },
  moon: {
    sky: [mix('night', shade.shadow, 0.34), palette.night, mix('night', 'plum', 0.24), mix('night', 'plum', 0.46), mix(mix('dusk', 'plum', 0.5), 'night', 0.2)],
    verge: mix('haze', 'dusk', 0.42),
    vergeLight: mix('haze', 'dusk', 0.1),
    road: mix(mix('haze', 'snow', 0.45), 'honey', 0.06),
    edge: mix('haze', 'dusk', 0.62),
    dash: palette.snow,
    bank: mix('dusk', 'haze', 0.3),
    deep: mix('dusk', 'night', 0.4),
    puddle: mix('plum', 'dusk', 0.35),
    puddleLight: mix(mix('plum', 'haze', 0.6), 'snow', 0.25),
    splat: mix(mix('plum', 'haze', 0.35), 'snow', 0.12),
    underFar: mix(moonAir, 'plum', 0.18),
    underMiddle: mix('dusk', 'night', 0.24),
  },
}

const cloud = (x: number, y: number, k: number): XY[] =>
  [[-120, 14], [-96, -14], [-52, -20], [-30, -46], [22, -50], [52, -26], [100, -20], [124, 12], [40, 24], [-60, 24]].map(([dx = 0, dy = 0]) => [x + dx * k, y + dy * k])

/** Drawn for a view `w` by `h`, from its top left corner. */
export function skyArt(id: TrackId, w: number, h: number): Art {
  const { sky } = PLACES[id]
  const next = random(TRACK_SEED[id])
  const bands = sky.slice(1).map((colour, i): Art => {
    const y = h * (0.1 + i * 0.13)
    return [flat(ridge(Array.from({ length: 8 }, (_, k): XY => [-60 + (k * (w + 120)) / 7, y + Math.sin(k * 1.3 + i * 2) * 15 + next() * 8]), h + 80), colour)]
  })
  const all: Art = [flat(`M0 0H${w}V${h}H0Z`, sky[0] ?? palette.haze), ...bands.flat()]
  if (id === 'moon') {
    const stars = Array.from({ length: 70 }, () => flat(disc(next() * w, next() * h * 0.62, 1.4 + next() * 2.6, 3, 0.1), next() < 0.3 ? palette.honey : palette.snow, 0.5 + next() * 0.5))
    const [x, y, r] = [w * 0.72, h * 0.25, h * 0.115]
    // Home, a long way off.
    return [
      ...all, ...stars, light(x, y, r * 2.6, 0.7),
      paper(disc(x, y, r, 3, 0.008), mix('dusk', 'haze', 0.3), 3),
      ...placed([paper(blob([[-0.72, -0.4], [-0.3, -0.78], [0.12, -0.7], [0.02, -0.34], [-0.3, -0.2], [-0.34, 0.16], [-0.66, 0.1]]), palette.moss, 0), paper(blob([[0.2, -0.1], [0.6, -0.26], [0.84, 0.1], [0.56, 0.5], [0.26, 0.64], [0.3, 0.24]]), mix('moss', 'honey', 0.3), 0), flat(blob([[-0.5, 0.52], [-0.1, 0.4], [0.16, 0.7], [-0.1, 0.9], [-0.36, 0.8]]), palette.moss)].map((s) => ({ ...s, edge: false })), x, y, { scale: r }),
      line(`M${x - r * 0.62} ${y - r * 0.06}q${r * 0.4} ${-r * 0.16} ${r * 0.8} ${r * 0.02}M${x - r * 0.1} ${y + r * 0.44}q${r * 0.3} ${-r * 0.1} ${r * 0.6} 0`, palette.snow, r * 0.08, 0.85),
    ]
  }
  const sun = { x: w * 0.22, y: h * 0.23 }
  const white = mix(sky[2] ?? palette.haze, palette.snow, 0.72)
  return [
    ...all, light(sun.x, sun.y, h * 0.42, 1.1), flat(disc(sun.x, sun.y, 52, 3, 0.01), mix('snow', 'honey', 0.3)),
    paper(blob(cloud(w * 0.56, h * 0.13, 1.05)), white, 2.4), paper(blob(cloud(w * 0.86, h * 0.27, 0.72)), white, 2), paper(blob(cloud(w * 0.08, h * 0.38, 0.6)), white, 2),
  ]
}
const TRACK_SEED: Record<TrackId, number> = { farm: 5, beach: 6, cakes: 7, moon: 8 }

export const FAR = { width: 2200, height: 640 } as const
export const MIDDLE = { width: 2600, height: 760 } as const

/** Evenly spread along a band, with a little wandering. */
function spread(width: number, count: number, seed: number, make: (i: number, next: () => number) => [reach: number, art: Art]): Art {
  const next = random(seed)
  return around(width, Array.from({ length: count }, (_, i): [number, number, Art] => {
    const x = ((i + 0.25 + next() * 0.5) * width) / count
    return [x, ...make(i, next)]
  }))
}
/** A line of hills that meets itself at the ends. */
const rolling = (width: number, y: number, swing: number, waves: number): string =>
  ridge(Array.from({ length: 25 }, (_, i): XY => [(i * width) / 24, y - Math.sin((i / 24) * Math.PI * 2 * waves) * swing - Math.sin((i / 24) * Math.PI * 2 * (waves + 1)) * swing * 0.5]), 60)

// --- Farm ---------------------------------------------------------------------------------------------------------

const roundTree = (leaf: string, bark: string, seed: number): Art => [
  paper(cut([[-13, 6], [-8, -150], [8, -150], [13, 6]], seed), bark, 2),
  paper(scallop(-44, -178, 66, 52, 10, seed), mix(leaf, 'pine', 0.24), 3),
  paper(scallop(46, -190, 66, 54, 10, seed + 1), mix(leaf, 'pine', 0.16), 3),
  paper(scallop(0, -244, 88, 74, 12, seed + 2), leaf, 4),
  paper(scallop(-26, -274, 46, 30, 8, seed + 3), mix(leaf, 'honey', 0.3), 2),
]
const poplar = (leaf: string, bark: string, seed: number): Art => [
  paper(cut([[-8, 6], [-5, -120], [5, -120], [8, 6]], seed), bark, 1.6),
  paper(blob([[0, -330], [28, -250], [36, -150], [18, -70], [-18, -70], [-36, -150], [-26, -250]]), leaf, 3.4),
  flat(blob([[-6, -300], [4, -240], [-4, -140], [-22, -140], [-20, -230]]), mix(leaf, 'honey', 0.3), 0.7),
]
const barn = (red: string, roof: string, pale: string): Art => [
  paper(slab(-150, -150, 300, 156, 3), red, 4),
  paper(cut([[-150, -146], [-150, -190], [-92, -262], [0, -300], [92, -262], [150, -190], [150, -146]], 4), red, 0),
  paper('M-172 -176L-98 -272L0 -314L98 -272L172 -176L156 -168L90 -252L0 -290L-90 -252L-156 -168Z', roof, 4),
  paper(slab(-56, -104, 112, 108, 5), mix(red, 'plum', 0.4), 1),
  line('M-52 -100L52 0M52 -100L-52 0M-54 -102H54V2M-54 -102V2', pale, 7),
  paper(disc(0, -206, 25, 3), mix(red, 'plum', 0.45), 1),
  line(disc(0, -206, 25, 3), pale, 6),
]
export const windmill = (wall: string, roof: string, sail: string): Art => [
  paper(cut([[-46, 6], [-28, -210], [28, -210], [46, 6]], 3), wall, 4),
  paper(blob([[-38, -206], [-26, -246], [0, -262], [26, -246], [38, -206]]), roof, 3),
  paper('M-13 6L-13 -36Q-13 -52 0 -52Q13 -52 13 -36L13 6Z', mix(roof, 'night', 0.2), 1),
  flat(slab(-9, -140, 18, 24, 2), mix(roof, 'night', 0.2)),
  ...[20, 110, 200, 290].flatMap((turn) => placed([line('M0 0L0 -150', roof, 6), paper(cut([[5, -32], [38, -36], [42, -146], [5, -150]], turn), sail, 2), line('M6 -62L38 -64M6 -92L39 -94M6 -122L40 -124', mix(sail, roof, 0.4), 3)], 0, -222, { turn })),
  flat(disc(0, -222, 10, 2), roof),
]
export const haystack = (seed = 1): Art => {
  const gold = mix('honey', 'ginger', 0.24)
  const next = random(seed)
  return [
    paper(blob([[-92, 6], [-88, -50], [-60, -104], [0, -132], [58, -106], [88, -48], [94, 6]]), gold, 4),
    ...Array.from({ length: 16 }, () => {
      const [x, y] = [(next() - 0.5) * 130, -8 - next() * 84]
      return line(`M${x} ${y}l${(next() - 0.5) * 14} ${16 + next() * 10}`, next() < 0.5 ? mix(gold, 'ginger', 0.5) : mix(gold, 'snow', 0.45), 3.6)
    }),
  ]
}
const fence = (wood: string): Art => [
  ...[-120, -40, 40, 120].map((x, i) => paper(cut([[x - 9, 6], [x - 9, -84], [x, -96], [x + 9, -84], [x + 9, 6]], i + 1), wood, 2)),
  paper(slab(-150, -70, 300, 13, 2), wood, 2), paper(slab(-150, -38, 300, 13, 3), wood, 2),
]
export const sunflower = (tall = 190, seed = 1): Art => [
  line(`M0 6Q-8 ${-tall * 0.5} 2 ${-tall}`, mix('pine', 'moss', 0.3), 9),
  ...placed([paper('M0 0Q20 -30 58 -22Q42 10 0 0Z', mix('pine', 'moss', 0.5), 1)], -2, -tall * 0.38, {}),
  ...placed([paper('M0 0Q20 -30 58 -22Q42 10 0 0Z', mix('pine', 'moss', 0.4), 1)], -2, -tall * 0.52, { scaleX: -1, scaleY: 1 }),
  paper(scallop(2, -tall, 45, 45, 13, seed), palette.honey, 2), flat(disc(2, -tall, 23, 3), shade.woodDark), flat(disc(-2, -tall - 4, 13, 4), mix(shade.woodDark, 'ginger', 0.4)),
]
const tuft = (colour: string, seed: number): Art => {
  const next = random(seed)
  return Array.from({ length: 6 }, (_, i) => {
    const [x, tall, lean] = [-26 + i * 10, 26 + next() * 26, (next() - 0.5) * 30]
    return flat(`M${x - 5} 5Q${x + lean * 0.2} ${-tall * 0.6} ${x + lean} ${-tall}Q${x + lean * 0.4 + 5} ${-tall * 0.4} ${x + 5} 5Z`, i % 2 ? colour : mix(colour, 'honey', 0.24))
  })
}
const flowers = (petal: string, stalk: string, seed: number): Art => {
  const next = random(seed)
  return [[-24, 34], [2, 46], [26, 30]].flatMap(([x = 0, tall = 30], i): Art => [
    line(`M${x * 0.6} 6L${x} ${-tall}`, stalk, 4), paper(scallop(x, -tall, 12 + next() * 3, 12, 6, seed + i), petal, 1), flat(disc(x, -tall, 4.6, 2), i === 1 ? cream : palette.honey),
  ])
}

// --- Beach --------------------------------------------------------------------------------------------------------

export const hut = (colour: string, seed = 1): Art => [
  paper(slab(-62, -150, 124, 156, seed), palette.snow, 4),
  ...[0, 1, 2].map((i) => flat(slab(-52 + i * 38, -148, 19, 152, i + seed), colour)),
  paper(cut([[-84, -140], [0, -214], [84, -140], [70, -130], [0, -190], [-70, -130]], seed), mix(colour, 'plum', 0.2), 3),
  flat(cut([[-58, -148], [0, -192], [58, -148]], seed), palette.snow),
  flat(disc(0, -162, 11, 3), colour),
  paper(slab(-25, -98, 50, 102, 3), mix(colour, 'plum', 0.35), 1), flat(disc(14, -46, 4, 1), palette.honey),
  paper(slab(-80, -2, 160, 12, 2), shade.wood, 2),
]
export const lighthouse = (stripe: string, wall: string): Art => [
  paper(cut([[-46, 6], [-28, -250], [28, -250], [46, 6]], 3, 0.004), wall, 4),
  flat('M-42 -50L42 -50L38 -104L-38 -104Z', stripe), flat('M-35 -150L35 -150L31 -204L-31 -204Z', stripe),
  light(0, -276, 130, 1), paper(slab(-22, -300, 44, 52, 2), shade.lamplight, 2),
  paper(slab(-40, -256, 80, 11, 2), stripe, 2), paper(cut([[-32, -298], [0, -334], [32, -298]], 3), stripe, 2),
]
const sailboat = (sail: string, k: number): Art => placed([
  line('M0 -4L0 -96', shade.woodDark, 5), paper('M6 -94Q50 -50 52 -14L6 -12Z', sail, 1), paper('M-6 -80Q-36 -48 -40 -14L-6 -12Z', palette.snow, 1), paper('M-54 -8Q0 4 58 -10Q48 16 28 20L-28 20Q-46 14 -54 -8Z', mix('berry', 'plum', 0.2), 1),
], 0, 0, { scale: k })
const windbreak = (a: string): Art => [
  ...[0, 1, 2, 3, 4].map((i) => paper(slab(-110 + i * 44, -86, 44, 74, i + 1), i % 2 ? palette.snow : a, 1.4)), ...[-112, 0, 110].map((x) => line(`M${x} 6L${x} -102`, shade.wood, 7)),
]
const bucket = (c: string): Art => [
  line('M-26 -48Q0 -92 26 -48', palette.snow, 5), paper(cut([[-32, -52], [32, -52], [22, 6], [-22, 6]], 3), c, 2), flat(cut([[-29, -36], [29, -36], [27, -24], [-27, -24]], 4), palette.snow),
  line('M58 6L74 -58', shade.wood, 7), paper(blob([[64, -52], [86, -46], [88, -80], [78, -92], [66, -82]]), mix(c, 'honey', 0.6), 1.4),
]
const shell = (c: string, seed: number): Art => [paper(scallop(0, -13, 22, 17, 8, seed), c, 1.4), line('M0 2L-12 -20M0 2L0 -26M0 2L12 -20', mix(c, 'plum', 0.25), 2.6)]

// --- Cakes --------------------------------------------------------------------------------------------------------

/** A cake as big as a hill: tiers of sponge with icing running down. */
export const bigCake = (tiers: readonly (readonly [half: number, high: number])[], sponge: string, icing: string, candle: string, seed = 1): Art => {
  let y = 6
  const art: Art[] = tiers.map(([half, high], i) => {
    const top = y - high
    const tier: Art = [
      paper(slab(-half, top, half * 2, high, seed + i, 0.006), sponge, 4),
      flat(slab(-half, top + high * 0.56, half * 2, high * 0.12, seed + i, 0.004), mix(sponge, 'snow', 0.55)),
      paper(snowLine([[-half - 6, top + 6], [-half * 0.4, top], [half * 0.4, top], [half + 6, top + 6]], high * 0.42, seed + i * 3), icing, 2),
      ...Array.from({ length: Math.floor(half / 26) }, (_, k) => flat(disc(-half + 22 + k * 52, top - 8, 9, k + 1), i % 2 ? candle : mix('berry', 'plum', 0.1))),
    ]
    y = top
    return tier
  })
  return [...art.flat(), paper(slab(-7, y - 62, 14, 58, 2), candle, 1.4), light(0, y - 78, 70, 1), flat(blob([[-8, y - 66], [0, y - 98], [8, y - 66], [0, y - 60]]), palette.honey)]
}
const cupcake = (icing: string, seed: number): Art => [
  paper(cut([[-54, -70], [54, -70], [40, 6], [-40, 6]], 3), mix(icing, 'plum', 0.35), 3),
  line('M-32 -66L-25 2M-11 -66L-9 2M11 -66L9 2M32 -66L25 2', mix(icing, 'snow', 0.3), 5),
  paper(scallop(0, -82, 66, 32, 9, seed), icing, 3), paper(scallop(0, -114, 46, 26, 8, seed + 1), mix(icing, 'snow', 0.3), 2), paper(scallop(0, -140, 25, 18, 7, seed + 2), mix(icing, 'snow', 0.5), 2),
  paper(disc(2, -164, 13, 3), palette.berry, 1.4), line('M4 -176Q6 -190 16 -194', mix('pine', 'moss', 0.3), 3.4),
]
const lollipop = (a: string, b: string, tall: number, seed: number): Art => [
  paper(slab(-6, -tall, 12, tall + 6, seed), palette.snow, 2),
  paper(disc(0, -tall - 40, 56, seed, 0.012), a, 3.4),
  line(`M0 ${-tall - 40}Q14 ${-tall - 54} 18 ${-tall - 36}Q14 ${-tall - 10} -10 ${-tall - 14}Q-38 ${-tall - 24} -32 ${-tall - 56}Q-16 ${-tall - 86} 18 ${-tall - 78}Q46 ${-tall - 64} 44 ${-tall - 32}`, b, 10),
]
const cane = (c: string): Art => [
  line('M0 4L0 -126Q0 -172 38 -172Q74 -172 74 -132', palette.snow, 22),
  line('M-9 -8L9 -24M-9 -46L9 -62M-9 -84L9 -100M-8 -126L10 -136M10 -166L24 -152M48 -182L46 -160M83 -160L64 -152', c, 11),
]
const drops = (seed: number): Art => {
  const next = random(seed)
  const c = [palette.berry, palette.honey, palette.dusk, mix('moss', 'pine', 0.2)]
  return Array.from({ length: 5 }, (_, i) => placed([paper(slab(-12, -4, 24, 8, i + 1), c[(i + seed) % 4] ?? palette.berry, 1)], -50 + i * 25, -6 - next() * 16, { turn: next() * 170 })).flat()
}
const gumdrop = (c: string): Art => [paper('M-30 6Q-34 -46 0 -50Q34 -46 30 6Z', c, 2), flat(blob([[-18, -8], [-18, -30], [-6, -40], [-8, -16]]), mix(c, 'snow', 0.55), 0.8)]

// --- Moon ---------------------------------------------------------------------------------------------------------

const moonRock = (c: string, seed: number): Art => {
  const next = random(seed)
  return [
    paper(cut([[-70, 6], [-58, -40 - next() * 20], [-20, -84 - next() * 20], [22, -74], [56, -34 - next() * 20], [74, 6]], seed, 0.05), c, 4),
    flat(cut([[-54, -40], [-20, -80], [-6, -50], [-30, 2], [-62, 2]], seed + 1, 0.05), mix(c, 'snow', 0.2)),
  ]
}
/** A tall moonflower with a lamp in it. */
const moonflower = (c: string, tall: number, seed: number): Art => [
  light(0, -tall, 110, 0.9),
  line(`M0 6Q-16 ${-tall * 0.5} 0 ${-tall}`, mix('moss', 'dusk', 0.4), 8),
  ...placed([paper('M0 0Q20 -30 58 -22Q42 10 0 0Z', mix('moss', 'dusk', 0.3), 1)], -7, -tall * 0.4, { scale: 0.8 }),
  ...[-52, -18, 18, 52].flatMap((turn, i) => placed([paper('M0 6Q-20 -26 0 -64Q20 -26 0 6Z', i % 2 ? c : mix(c, 'snow', 0.25), 1.4)], 0, -tall, { turn })),
  flat(disc(0, -tall - 6, 14, seed), shade.lamplight),
]
export const moonRocket = (c: string, body: string): Art => [
  paper('M-40 -50L-84 6L-34 -8Z', c, 2), paper('M40 -50L84 6L34 -8Z', c, 2),
  paper(blob([[0, -290], [40, -210], [48, -110], [34, -14], [-34, -14], [-48, -110], [-40, -210]]), body, 4),
  paper(blob([[0, -292], [30, -240], [38, -206], [-38, -206], [-30, -240]]), c, 1),
  paper(disc(0, -150, 24, 3, 0.02), shade.lamplight, 1), line(disc(0, -150, 24, 3, 0.02), c, 8), paper('M-9 -60L9 -60L12 4L-12 4Z', c, 1),
]
const dome = (c: string): Art => [
  light(0, -50, 170, 0.8),
  paper('M-120 6Q-120 -110 0 -112Q120 -110 120 6Z', c, 4), line('M-116 -20Q0 -44 116 -20M-60 -98Q-74 -50 -70 2M60 -98Q74 -50 70 2', mix(c, 'dusk', 0.4), 4),
  paper('M-26 6L-26 -34Q-26 -60 0 -60Q26 -60 26 -34L26 6Z', mix(c, 'plum', 0.5), 1), flat(disc(-54, -62, 12, 3), shade.lamplight), flat(disc(54, -62, 12, 4), shade.lamplight), line('M0 -110L0 -150', c, 5), flat(disc(0, -154, 8, 2), palette.berry),
]
const crater = (c: string): Art => [paper(blob([[-58, 0], [-34, -16], [30, -17], [60, -2], [34, 13], [-32, 14]]), mix(c, 'snow', 0.25), 1), flat(blob([[-44, 1], [-24, -9], [24, -9], [46, 0], [24, 8], [-24, 8]]), mix(c, 'night', 0.34))]
const pebbles = (c: string, seed: number): Art => [[-30, 15], [4, 20], [34, 12]].flatMap(([x = 0, r = 12], i) => [paper(blob([[x - r, 4], [x - r * 0.6, -r], [x + r * 0.5, -r * 1.1], [x + r, 2]]), mix(c, 'snow', ((i + seed) % 3) * 0.14), 1.4)])

// --- The distance -------------------------------------------------------------------------------------------------

const air = (id: TrackId, amount: number) => (c: string) => mix(c, { farm: farmAir, beach: seaAir, cakes: cakeAir, moon: moonAir }[id], amount)

/** Standing on its lower edge, which is y = 0. It repeats. */
export function farArt(id: TrackId): Art {
  const { width } = FAR
  const far = air(id, 0.62)
  const under = PLACES[id].underFar
  if (id === 'farm') {
    const stripes = spread(width, 7, 4, (i, next) => [170, placed(
      i % 2
        ? [flat(blob([[-130, 6], [-90, -48], [80, -62], [140, -10], [70, 26]]), far(mix('honey', 'moss', 0.3))), line('M-90 -8L70 -28M-80 8L90 -8M-60 -28L60 -44', far(palette.ginger), 4, 0.6)]
        : [flat(blob([[-120, 0], [-60, -52], [90, -46], [130, 4], [20, 30]]), far(mix('moss', 'pine', 0.3)))], 0, -70 - next() * 70)])
    return [
      paper(rolling(width, -250, 40, 2), far(mix('moss', 'dusk', 0.4)), 4),
      ...around(width, [[1620, 170, placed(windmill(far(palette.snow), far(palette.plum), far(palette.snow)), 0, -236, { scale: 0.62 })]]),
      paper(rolling(width, -150, 46, 3), mix(under, 'snow', 0.12), 4), ...stripes,
      ...spread(width, 16, 9, (i, next) => [60, placed(i % 3 ? [paper(scallop(0, -26, 34, 28, 8, i), far(palette.pine), 1.6)] : poplar(far(palette.pine), far(shade.woodDark), i), 0, -120 + next() * 60, { scale: i % 3 ? 0.9 : 0.36 })]),
      paper(rolling(width, -34, 16, 4), under, 3),
    ]
  }
  if (id === 'beach') {
    const next = random(3)
    return [
      paper(slab(-10, -230, width + 20, 300, 1, 0), mix('dusk', 'haze', 0.2), 0), flat(slab(-10, -150, width + 20, 220, 1, 0), mix('dusk', 'moss', 0.24)),
      ...around(width, [[430, 420, [
        paper(blob([[-380, -214], [-250, -262], [-90, -300], [60, -306], [170, -272], [250, -214]]), far(mix('moss', 'honey', 0.2)), 3),
        ...placed(lighthouse(far(palette.berry), far(palette.snow)), 40, -292, { scale: 0.6 }),
      ]]]),
      ...Array.from({ length: 34 }, () => line(`M${20 + next() * (width - 90)} ${-214 + next() * 190}q14 -7 28 0`, palette.snow, 3.4, 0.55)),
      ...around(width, [[1000, 60, placed(sailboat(palette.honey, 0.8), 0, -196)], [1390, 80, placed(sailboat(mix('berry', 'honey', 0.3), 1.15), 0, -160)], [1880, 60, placed(sailboat(palette.snow, 0.7), 0, -204)]]),
    ]
  }
  if (id === 'cakes') {
    const cakes = spread(width, 5, 12, (i, next) => [300, placed(bigCake([[220 - i * 12, 130], [150, 110], [82, 90 + i * 8]].slice(0, i % 2 ? 2 : 3) as [number, number][], far(mix('ginger', 'honey', 0.5)), far(i % 2 ? palette.snow : pink), far(palette.dusk), i + 2), 0, -50, { scale: 0.92 + next() * 0.2 })])
    return [paper(rolling(width, -190, 34, 2), mix(under, 'snow', 0.4), 4), ...cakes, paper(rolling(width, -64, 22, 3), under, 4)]
  }
  return [
    paper(rolling(width, -200, 54, 2), far(palette.dusk), 4),
    ...around(width, [[600, 90, placed(moonRocket(far(palette.berry), far(palette.snow)), 0, -200, { scale: 0.6, turn: 5 })], [1560, 130, placed(dome(far(palette.haze)), 0, -150, { scale: 0.8 })]]),
    paper(rolling(width, -96, 34, 3), under, 4), ...spread(width, 8, 6, (i, next) => [70, placed(crater(under), 0, -44 + next() * 30, { scale: 0.7 + (i % 3) * 0.24 })]),
  ]
}

export function middleArt(id: TrackId): Art {
  const { width } = MIDDLE
  const near = air(id, 0.34)
  const under = PLACES[id].underMiddle
  if (id === 'farm') {
    return [
      ...around(width, [[560, 180, placed(barn(near(palette.berry), near(shade.woodDark), near(palette.snow)), 0, -60, { scale: 0.94 })], [1960, 160, placed(windmill(near(cream), near(shade.woodDark), near(palette.snow)), 0, -60, { scale: 1.1 })]]),
      ...spread(width, 11, 5, (i, next) => [120, i === 2 || i === 8 ? [] : placed(i % 4 === 1 ? poplar(near(palette.pine), near(shade.woodDark), i) : roundTree(near(i % 2 ? palette.moss : mix('pine', 'moss', 0.4)), near(shade.woodDark), i + 3), 0, -46, { scale: 0.78 + next() * 0.3 })]),
      ...spread(width, 20, 7, (i) => [90, [paper(scallop(0, -60, 80, 36, 10, i + 1), near(i % 2 ? palette.pine : mix('pine', 'moss', 0.4)), 2.4)]]),
      paper(rolling(width, -46, 10, 4), under, 3),
    ]
  }
  if (id === 'beach') {
    const paint = [palette.berry, palette.dusk, mix('honey', 'ginger', 0.2), mix('moss', 'pine', 0.3), mix('plum', 'berry', 0.3)]
    return [
      paper(rolling(width, -74, 16, 2), mix(under, 'snow', 0.3), 3),
      ...around(width, [...[0, 1, 2, 3, 4].map((i): [number, number, Art] => [330 + i * 170, 95, placed(hut(near(paint[i] ?? palette.berry), i + 1), 0, -66)]), ...[0, 1, 2].map((i): [number, number, Art] => [1700 + i * 170, 95, placed(hut(near(paint[(i + 2) % 5] ?? palette.dusk), i + 6), 0, -62)])]),
      ...spread(width, 12, 8, (i) => [40, placed(tuft(near(palette.moss), i + 1), 0, -52, { scale: 1.5 })]),
      paper(rolling(width, -46, 12, 4), under, 3),
    ]
  }
  if (id === 'cakes') {
    return [
      ...spread(width, 10, 14, (i, next) => [130, placed(i % 5 === 2 ? bigCake([[120, 100], [70, 80]], near(mix('ginger', 'honey', 0.4)), near(palette.snow), near(palette.dusk), i) : i % 2 ? lollipop(near(i % 4 === 1 ? palette.berry : palette.dusk), near(palette.snow), 170 + next() * 80, i + 1) : cupcake(near(i % 4 ? mix('haze', 'dusk', 0.3) : pink), i + 1), 0, -46, { scale: 1 + next() * 0.24 })]),
      paper(rolling(width, -50, 12, 4), under, 4),
      ...spread(width, 18, 3, (i, next) => [20, placed([paper(slab(-9, -3, 18, 7, i + 1), near([palette.honey, palette.dusk, palette.snow][i % 3] ?? palette.snow), 0.8)], 0, -26 + next() * 26, { turn: next() * 170 })]),
    ]
  }
  return [
    ...around(width, [[1300, 150, placed(dome(near(palette.haze)), 0, -44)], [2240, 100, placed(moonRocket(near(palette.berry), near(palette.snow)), 0, -44, { scale: 1.1 })]]),
    ...spread(width, 9, 11, (i, next) => [90, i === 4 || i === 7 ? [] : placed(i % 3 ? moonRock(near(mix('haze', 'dusk', 0.4)), i + 1) : moonflower(near(i % 2 ? pink : palette.honey), 190 + next() * 60, i + 1), 0, -42, { scale: 0.9 + next() * 0.5 })]),
    paper(rolling(width, -46, 14, 4), under, 4), ...spread(width, 7, 16, (i, next) => [60, placed(crater(under), 0, -14 + next() * 12, { scale: 0.7 + (i % 3) * 0.2 })]),
  ]
}

// --- Beside the road ----------------------------------------------------------------------------------------------

/** What stands behind the road, by turns, and what grows in front of it. */
export function besides(id: TrackId): { back: readonly Art[]; front: readonly Art[] } {
  const c = PLACES[id]
  switch (id) {
    case 'farm': {
      const [leaf, bark] = [mix('moss', 'pine', 0.3), shade.woodDark]
      return {
        back: [fence(shade.woodLight), roundTree(leaf, bark, 3), [...placed(sunflower(200, 1), -66, 0), ...placed(sunflower(160, 2), 64, 0), ...placed(sunflower(230, 3), 0, 0)], fence(shade.woodLight), haystack(2), poplar(mix('pine', 'moss', 0.35), bark, 4), roundTree(mix('moss', 'honey', 0.26), bark, 7)],
        front: [tuft(mix(c.bank, 'pine', 0.3), 1), flowers(palette.berry, mix('pine', 'moss', 0.3), 1), tuft(mix(c.bank, 'pine', 0.4), 3), flowers(palette.snow, mix('pine', 'moss', 0.3), 4), flowers(palette.honey, mix('pine', 'moss', 0.3), 7)],
      }
    }
    case 'beach':
      return {
        back: [windbreak(palette.dusk), placed(tuft(palette.moss, 2), 0, 0, { scale: 2 }), hut(palette.berry, 2), bucket(palette.berry), windbreak(mix('honey', 'ginger', 0.2)), hut(mix('moss', 'pine', 0.3), 4), bucket(palette.dusk)],
        front: [shell(pink, 2), tuft(palette.moss, 1), shell(mix('honey', 'snow', 0.4), 4), pebbles(mix('haze', 'ginger', 0.3), 1), shell(palette.snow, 6)],
      }
    case 'cakes':
      return {
        back: [lollipop(palette.berry, palette.snow, 190, 1), cupcake(mix('haze', 'dusk', 0.2), 2), cane(palette.berry), lollipop(palette.dusk, mix('honey', 'snow', 0.4), 230, 3), cupcake(mix('honey', 'snow', 0.4), 5), [...placed(cane(mix('moss', 'pine', 0.3)), 24, 0), ...placed(cane(palette.berry), -24, 0, { scaleX: -1, scaleY: 1 })], bigCake([[110, 96], [64, 74]], mix('ginger', 'honey', 0.45), palette.snow, palette.dusk, 3)],
        front: [drops(1), gumdrop(palette.berry), drops(3), gumdrop(mix('moss', 'pine', 0.2)), gumdrop(palette.honey)],
      }
    case 'moon':
      return {
        back: [moonRock(mix('haze', 'dusk', 0.36), 1), moonflower(pink, 210, 1), placed(crater(c.verge), 0, 0, { scale: 1.3 }), moonflower(palette.honey, 170, 3), dome(palette.haze), moonRock(mix('haze', 'plum', 0.3), 5), [...placed(moonflower(mix('haze', 'snow', 0.3), 150, 2), -40, 0), ...placed(moonflower(pink, 220, 4), 30, 0)]],
        front: [pebbles(mix('haze', 'dusk', 0.4), 1), crater(c.bank), pebbles(mix('haze', 'plum', 0.3), 2), placed(crater(c.bank), 0, 0, { scale: 0.7 }), pebbles(palette.haze, 3)],
      }
  }
}
