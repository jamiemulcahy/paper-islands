/** The wood itself: trees, plants and the small things in it. Everything stands on 0,0 unless it says otherwise. */
import { blob, cut, disc, fringe, random, slab, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, light, line, paper, placed, type Art } from './sheets.ts'

const r1 = (n: number) => Math.round(n * 10) / 10

/** A cloud of leaves: an oval with an uneven scalloped edge. */
export function scallop(cx: number, cy: number, rx: number, ry: number, lobes: number, seed = 1): string {
  const next = random(seed)
  const at = Array.from({ length: lobes }, (_, i): XY => {
    const angle = ((i + (next() - 0.5) * 0.35) / lobes) * Math.PI * 2
    const k = 0.93 + next() * 0.12
    return [cx + Math.cos(angle) * rx * k, cy + Math.sin(angle) * ry * k]
  })
  let d = `M${r1(at[0]?.[0] ?? 0)} ${r1(at[0]?.[1] ?? 0)}`
  at.forEach((from, i) => {
    const to = at[(i + 1) % lobes] ?? from
    const radius = Math.hypot(to[0] - from[0], to[1] - from[1]) * (0.52 + next() * 0.07)
    d += `A${r1(radius)} ${r1(radius)} 0 0 1 ${r1(to[0])} ${r1(to[1])}`
  })
  return d + 'Z'
}

const SMALL_LEAF = 'M0 0Q8 -10 22 -8Q31 -5 38 2Q30 9 20 10Q8 10 0 0Z'

/** A few loose leaves cut from another sheet, scattered over a shape. */
function leaves(cx: number, cy: number, rx: number, ry: number, count: number, colour: string, seed: number, size = 1): Art {
  const next = random(seed)
  return Array.from({ length: count }, () => {
    const [angle, far] = [next() * Math.PI * 2, Math.sqrt(next()) * 0.8]
    return placed([flat(SMALL_LEAF, colour)], cx + Math.cos(angle) * rx * far, cy + Math.sin(angle) * ry * far, { scale: size * (0.6 + next() * 0.5), turn: next() * 360 })
  }).flat()
}

export interface Tones {
  /** Leaves, dark to light. */
  leaf: readonly [string, string, string]
  bark: string
}

/** 0 oak, 1 birch, 2 round beech, 3 fir, 4 old apple tree. Trees are 420 to 760 tall. */
export function tree(type: number, tones: Tones, seed = 1): Art {
  const [dark, middle, pale] = tones.leaf
  const { bark } = tones
  const slit = mix(bark, 'plum', 0.35)
  const lit = mix(bark, 'snow', 0.18)
  if (type === 1) {
    const birch = mix(bark, 'snow', 0.62)
    return [
      line('M-6 -330Q-40 -400 -96 -430M2 -390Q44 -450 88 -470', birch, 13),
      paper(cut([[-17, 4], [-12, -330], [-6, -560], [8, -560], [13, -320], [19, 4]], seed, 0.03), birch, 3),
      ...[-60, -150, -205, -300, -372, -470].map((y, i) => flat(cut(i % 2 ? [[-14, y], [2, y - 5], [-13, y + 11]] : [[15, y], [-3, y - 6], [14, y + 10]], i), slit)),
      paper(scallop(-86, -452, 92, 66, 11, seed), dark, 3),
      paper(scallop(82, -500, 96, 74, 12, seed + 1), dark, 3),
      paper(scallop(-8, -580, 124, 92, 14, seed + 2), middle, 4),
      paper(scallop(-44, -622, 64, 40, 9, seed + 3), pale, 2),
      ...leaves(20, -520, 130, 100, 16, pale, seed + 4, 0.8),
    ]
  }
  if (type === 3) {
    const tiers = [[-90, 78, 40, 176], [-218, 58, -76, 150], [-342, 40, -204, 122], [-458, 22, -330, 92], [-556, 8, -446, 62]] as const
    return [
      paper(slab(-17, -90, 34, 94, seed), bark, 2),
      ...tiers.map(([top, half, bottom, wide], i) => paper(fringe(top - 70, half * 0.6, bottom - 90, wide, 8 - i, seed + i), mix(mix('pine', dark, 0.3), pale, i * 0.05), 3.5)),
    ]
  }
  if (type === 4) {
    return [
      paper(blob([[-60, 6], [-34, -40], [-40, -150], [-70, -250], [-40, -270], [-8, -200], [30, -290], [66, -280], [30, -170], [34, -60], [62, 6]]), bark, 4),
      line('M20 -210Q80 -300 170 -318', bark, 24),
      line('M-14 -30Q-22 -110 -30 -170M14 -40Q10 -120 26 -190', slit, 5),
      paper(disc(2, -112, 17, seed), slit, 0),
      paper(scallop(-112, -330, 140, 96, 13, seed), dark, 4),
      paper(scallop(150, -380, 154, 98, 14, seed + 1), dark, 4),
      paper(scallop(6, -440, 176, 120, 16, seed + 2), middle, 5),
      paper(scallop(-60, -492, 96, 54, 11, seed + 3), pale, 2),
      ...leaves(10, -400, 210, 110, 18, pale, seed + 4),
    ]
  }
  const oak = type === 0
  const high = oak ? 640 : 470
  const trunk = oak
    ? blob([[-74, 8], [-40, -26], [-34, -160], [-40, -330], [-10, -420], [26, -400], [36, -300], [32, -150], [40, -30], [78, 8], [0, 0]])
    : blob([[-48, 8], [-26, -30], [-20, -150], [-16, -300], [14, -300], [20, -150], [28, -28], [50, 8], [0, 0]])
  return [
    ...(oak ? [line('M-14 -290Q-90 -350 -150 -356M18 -330Q90 -380 150 -384', bark, 26)] : []),
    paper(trunk, bark, 4),
    line(oak ? 'M-14 -40Q-20 -150 -14 -250M12 -90Q16 -200 8 -300M24 -30Q20 -80 22 -120' : 'M-6 -40Q-8 -120 -2 -190M10 -70Q10 -130 6 -210', slit, 5),
    flat(cut(oak ? [[-34, -160], [-24, -160], [-26, -40], [-38, -30]] : [[-19, -150], [-12, -150], [-14, -40], [-24, -32]], seed), lit, 0.6),
    ...(oak ? [flat(disc(4, -196, 19, seed), slit), flat(disc(6, -193, 12, seed + 1), mix(slit, 'night', 0.35))] : []),
    paper(scallop(oak ? -150 : -92, -high * 0.62, oak ? 150 : 110, oak ? 100 : 92, 14, seed), dark, 4),
    paper(scallop(oak ? 156 : 96, -high * 0.68, oak ? 156 : 112, oak ? 108 : 96, 14, seed + 1), dark, 4),
    paper(scallop(0, -high * 0.86, oak ? 214 : 148, oak ? 136 : 124, 18, seed + 2), middle, 5),
    paper(scallop(oak ? -84 : -50, -high * 0.98, oak ? 112 : 78, oak ? 60 : 50, 11, seed + 3), pale, 2.4),
    ...leaves(10, -high * 0.78, oak ? 250 : 170, 130, oak ? 26 : 18, pale, seed + 4),
    ...leaves(30, -high * 0.66, oak ? 220 : 150, 90, 10, middle, seed + 5),
  ]
}

/** The tree she grows: an oak seedling, a sapling, then a young tree with her acorns on it. */
export function planted(stage: number): Art {
  const [dark, middle, pale] = [mix('ginger', 'honey', 0.35), mix('honey', 'ginger', 0.22), mix('honey', 'snow', 0.3)]
  if (stage === 0) {
    return [
      line('M0 2Q-3 -22 2 -46', mix('pine', 'moss', 0.5), 7),
      ...placed([paper(SMALL_LEAF, mix('moss', 'honey', 0.3), 1)], 2, -42, { scale: 1.3, turn: -32 }),
      ...placed([paper(SMALL_LEAF, mix('moss', 'pine', 0.3), 1)], 0, -40, { scale: 1.2, turn: 212, scaleY: -1.2 }),
    ]
  }
  if (stage === 1) {
    return [
      line('M0 4Q-6 -70 3 -150M0 -84Q24 -110 44 -118M-1 -70Q-24 -92 -40 -98', shade.woodDark, 10),
      paper(scallop(-34, -118, 44, 34, 8, 3), dark, 2),
      paper(scallop(42, -138, 46, 36, 8, 5), dark, 2),
      paper(scallop(2, -182, 58, 46, 9, 7), middle, 3),
      ...leaves(2, -170, 50, 40, 6, pale, 4, 0.7),
    ]
  }
  const hanging = [[-104, -196], [-42, -238], [92, -226], [34, -190], [128, -286], [-138, -292]] as const
  return [
    paper(blob([[-34, 8], [-18, -20], [-13, -110], [-20, -210], [8, -240], [20, -200], [15, -100], [20, -18], [38, 8], [0, 2]]), shade.woodDark, 3),
    line('M-6 -160Q-54 -212 -90 -220M8 -170Q56 -230 92 -240', shade.woodDark, 15),
    line('M-3 -30Q-6 -90 -2 -140', mix(shade.woodDark, 'night', 0.3), 4),
    paper(scallop(-96, -264, 96, 70, 11, 3), dark, 3.5),
    paper(scallop(98, -290, 100, 74, 11, 5), dark, 3.5),
    paper(scallop(0, -362, 134, 92, 14, 7), middle, 4.5),
    paper(scallop(-46, -402, 70, 40, 9, 9), pale, 2),
    ...leaves(6, -320, 150, 90, 16, pale, 11),
    ...hanging.map(([x, y]) => placed(acorn(), x, y, { scale: 0.62 })).flat(),
  ]
}

/** An acorn, about 44 tall, centred on 0,0. */
export function acorn(gold = false): Art {
  const nut = gold ? mix('honey', 'snow', 0.12) : mix('ginger', 'honey', 0.3)
  const cap = gold ? mix('honey', 'ginger', 0.5) : mix('ginger', 'plum', 0.5)
  return [
    line('M1 -20Q2 -27 7 -30', mix(cap, 'plum', 0.3), 4.5),
    paper(blob([[-15, -7], [-13, 8], [-5, 18], [0, 23], [5, 18], [13, 8], [15, -7], [0, -9]]), nut, 1.6),
    flat(blob([[-10, -4], [-9, 7], [-4, 13], [-5, -3]]), mix(nut, 'snow', 0.5), 0.85),
    paper(blob([[-19, -7], [-14, -17], [0, -21], [14, -17], [19, -7], [10, -4], [-10, -4]]), cap, 1),
    line('M-12 -10L-8 -15M-3 -8L1 -17M7 -8L11 -14', mix(cap, 'plum', 0.35), 2.2),
  ]
}

export const goldenAcorn = (): Art => [light(0, 0, 84, 1.5), ...placed(acorn(true), 0, 2, { scale: 1.55 })]

export function apple(): Art {
  return [
    line('M1 -22Q0 -34 7 -40', shade.woodDark, 4.5),
    ...placed([paper(SMALL_LEAF, palette.moss, 0.8)], 4, -33, { scale: 0.72, turn: -12 }),
    paper(blob([[0, -20], [14, -25], [27, -14], [28, 6], [17, 24], [2, 25], [-14, 25], [-27, 8], [-27, -12], [-14, -25]]), palette.berry, 2),
    flat(blob([[-18, -13], [-12, -18], [-12, -4], [-18, 5], [-22, -3]]), mix('berry', 'snow', 0.45), 0.8),
  ]
}

export function lantern(lit = true): Art {
  return [
    ...(lit ? [light(0, 8, 130, 1.5)] : []),
    line('M-13 -20Q0 -44 13 -20', shade.woodDark, 4.5),
    paper(cut([[-17, -14], [17, -14], [21, 28], [-21, 28]], 3), lit ? shade.lamplight : shade.darkGlass, 1.6),
    ...(lit ? [flat(blob([[-6, 20], [-8, 8], [0, -6], [8, 8], [6, 20]]), palette.honey)] : []),
    flat(cut([[-2, -14], [2, -14], [2.4, 28], [-2.4, 28]], 2), shade.woodDark),
    paper(cut([[-24, -12], [0, -28], [24, -12]], 5), shade.woodDark, 1),
    paper(slab(-23, 25, 46, 9, 4), shade.woodDark, 1),
  ]
}

export function bush(tones: Tones, seed = 1): Art {
  const [dark, middle, pale] = tones.leaf
  return [
    paper(scallop(-58, -44, 78, 52, 10, seed), dark, 2.5),
    paper(scallop(62, -40, 82, 48, 10, seed + 1), dark, 2.5),
    paper(scallop(2, -70, 84, 62, 11, seed + 2), middle, 3),
    ...leaves(0, -56, 110, 46, 9, pale, seed + 3, 0.8),
    ...Array.from({ length: 5 }, (_, i) => flat(disc(-70 + i * 34, -40 - ((i * 29) % 44), 6.5, i + seed), i % 2 ? palette.berry : mix('berry', 'plum', 0.3))),
  ]
}

export function fern(colour: string, seed = 1): Art {
  const next = random(seed)
  const frond = (lean: number, long: number): Art => {
    const art: Art = [line(`M0 0Q${r1(lean * 0.25)} ${r1(-long * 0.7)} ${r1(lean)} ${r1(-long)}`, mix(colour, 'plum', 0.25), 4)]
    const leaflets: Art[] = []
    for (let i = 1; i < 8; i++) {
      const t = i / 8
      const x = 2 * (1 - t) * t * lean * 0.25 + t * t * lean
      const y = -(2 * (1 - t) * t * long * 0.7 + t * t * long)
      const size = (1 - t * 0.75) * 0.9
      const turn = (Math.atan2(-long * 0.6, lean) * 180) / Math.PI
      leaflets.push(placed([flat(SMALL_LEAF, colour)], x, y, { scale: size, turn: turn + 62 }), placed([flat(SMALL_LEAF, mix(colour, 'pine', 0.16))], x, y, { scale: size, turn: turn - 62 }))
    }
    return [...art, ...leaflets.flat()]
  }
  return [...frond(-78 - next() * 20, 74), ...frond(74 + next() * 24, 78), ...frond(-34, 112 + next() * 16), ...frond(28 + next() * 12, 120)]
}

export function grass(colour: string, seed = 1): Art {
  const next = random(seed)
  return Array.from({ length: 6 }, (_, i) => {
    const x = -30 + i * 12
    const [lean, tall] = [(next() - 0.5) * 34 + x * 0.35, 30 + next() * 32]
    return flat(`M${r1(x - 5)} 4Q${r1(x + lean * 0.2 - 3)} ${r1(-tall * 0.6)} ${r1(x + lean)} ${r1(-tall)}Q${r1(x + lean * 0.4 + 5)} ${r1(-tall * 0.5)} ${r1(x + 5)} 4Z`, i % 2 ? colour : mix(colour, 'honey', 0.2))
  })
}

/** Leaves lying about. */
export function litter(seed = 1): Art {
  const next = random(seed)
  const colours = [mix('honey', 'ginger', 0.3), mix('ginger', 'berry', 0.35), palette.honey, mix('honey', 'snow', 0.25)]
  return Array.from({ length: 5 }, (_, i) => placed([paper(SMALL_LEAF, colours[Math.floor(next() * 4)] ?? palette.honey, 0.7)], -44 + i * 21 + next() * 10, -2 - next() * 5, { scale: 0.62 + next() * 0.25, turn: -20 + next() * 40 })).flat()
}

/** A heap of leaves to run through. */
export function pile(big: boolean, seed = 1): Art {
  const [w, h] = big ? [150, 92] : [92, 56]
  const colours = [mix('ginger', 'berry', 0.2), mix('honey', 'ginger', 0.35), palette.honey, mix('honey', 'snow', 0.25), mix('ginger', 'plum', 0.25)]
  const next = random(seed)
  return [
    paper(blob([[-w, 6], [-w * 0.8, -h * 0.3], [-w * 0.4, -h * 0.82], [0, -h], [w * 0.46, -h * 0.78], [w * 0.82, -h * 0.28], [w, 6], [0, 10]]), mix('ginger', 'honey', 0.2), 3),
    ...Array.from({ length: big ? 46 : 26 }, (_, i) => {
      const u = next() * 2 - 1
      const y = -h * (1 - u * u) * next() * 0.96
      return placed([paper(SMALL_LEAF, colours[i % 5] ?? palette.honey, 0.7)], u * w * 0.92 - 14, y, { scale: 0.7 + next() * 0.4, turn: next() * 360 })
    }).flat(),
  ]
}

/** Single leaves for the air, centred. */
export const looseLeaf = (i: number): Art =>
  placed([flat(SMALL_LEAF, [palette.honey, mix('ginger', 'berry', 0.3), mix('honey', 'ginger', 0.5), mix('honey', 'snow', 0.3)][i % 4] ?? palette.honey), line('M2 0L34 2', mix('ginger', 'plum', 0.3), 1.6, 0.5)], -18, 0)

export function stoneInEarth(colour: string, seed = 1): Art {
  const next = random(seed)
  const [w, h] = [22 + next() * 30, 14 + next() * 16]
  return [paper(blob([[-w, 2], [-w * 0.6, -h], [w * 0.3, -h * 1.05], [w, -h * 0.2], [w * 0.7, h * 0.8], [-w * 0.5, h]]), colour, 1.4)]
}

export function root(colour: string, seed = 1): Art {
  const next = random(seed)
  const [a, b, c] = [next() * 60 - 30, next() * 80 - 40, 70 + next() * 70]
  return [line(`M0 0Q${r1(a)} ${r1(c * 0.4)} ${r1(b)} ${r1(c)}`, colour, 9), line(`M${r1(a * 0.5)} ${r1(c * 0.35)}Q${r1(a + 30)} ${r1(c * 0.5)} ${r1(a + 50)} ${r1(c * 0.8)}`, colour, 5)]
}

export function reeds(seed = 1): Art {
  const next = random(seed)
  return Array.from({ length: 4 }, (_, i): Art => {
    const [x, tall, lean] = [i * 15 - 22, 100 + next() * 70, (next() - 0.5) * 26]
    return [
      line(`M${x} 6Q${r1(x)} ${r1(-tall * 0.5)} ${r1(x + lean)} ${r1(-tall)}`, mix('moss', 'pine', 0.4), 5),
      ...(i % 2 ? [line(`M${r1(x + lean * 0.86)} ${r1(-tall * 0.8)}L${r1(x + lean)} ${r1(-tall)}`, shade.woodDark, 13)] : []),
    ]
  }).flat()
}

/** Leaves hung like a curtain across a secret place, from its top left corner. */
export function curtain(width: number, height: number, tones: Tones, seed = 1): Art {
  const [dark, middle, pale] = tones.leaf
  const [cx, cy] = [width / 2, height / 2]
  return [
    paper(scallop(cx, cy, width * 0.6, height * 0.6, 17, seed), dark, 3),
    paper(scallop(cx - width * 0.16, cy - height * 0.14, width * 0.4, height * 0.4, 13, seed + 1), middle, 3),
    ...leaves(cx, cy, width * 0.55, height * 0.5, 22, pale, seed + 2),
    ...leaves(cx, cy, width * 0.55, height * 0.5, 12, middle, seed + 3),
  ]
}

/** A picture on a post: where she's going, without a word. */
export function sign(shows: 'plant' | 'nest' | 'leaf' | 'raft'): Art {
  const board = shade.woodLight
  const picture: Record<typeof shows, Art> = {
    plant: placed(planted(2), 0, -84, { scale: 0.27 }),
    nest: [...placed(nest(), 0, -96, { scale: 0.5 })],
    leaf: placed([paper('M-50 0Q-30 -34 6 -34Q40 -32 58 -4Q30 22 -4 20Q-34 18 -50 0Z', palette.honey, 1), line('M-46 0L52 -4', mix('ginger', 'berry', 0.3), 3)], 0, -122),
    raft: [paper(slab(-46, -122, 88, 13, 3), shade.woodDark, 1), paper(slab(-50, -108, 96, 13, 5), shade.wood, 1), line('M-64 -84Q-44 -94 -24 -84T16 -84T56 -84', palette.dusk, 6)],
  }
  return [
    paper(cut([[-11, -90], [11, -92], [13, 8], [-13, 8]], 4), shade.woodDark, 2.5),
    paper(cut([[-86, -196], [62, -202], [104, -134], [64, -72], [-82, -76]], 7, 0.01), board, 4),
    ...picture[shows],
  ]
}

export function nest(): Art {
  return [
    paper(blob([[-92, -34], [-70, 6], [-20, 24], [30, 24], [74, 6], [94, -34], [40, -22], [-40, -22]]), shade.wood, 3),
    line('M-84 -26Q-20 6 84 -28M-74 -8Q0 26 76 -10M-88 -34L-104 -46M80 -30L104 -48M-50 12L-70 26', shade.woodDark, 5),
    line('M-80 -22Q0 14 88 -20', shade.woodLight, 4),
  ]
}

/** The great leaf she flies on, about 330 long, its middle at 0,0. */
export function greatLeaf(): Art {
  return [
    line('M150 -4Q186 -8 206 -34', shade.woodDark, 9),
    paper('M-176 -44Q-150 -14 -110 2Q-40 32 50 24Q120 18 158 -8Q110 -8 60 -4Q-60 6 -176 -44Z', mix('ginger', 'berry', 0.35), 4),
    paper('M-176 -44Q-120 -34 -84 -26Q-20 -14 60 -16Q124 -18 158 -8Q110 -2 50 4Q-60 10 -120 -8Q-160 -24 -176 -44Z', palette.honey, 1),
    line('M-164 -38Q-60 2 154 -8M-92 -14L-116 -30M-40 -5L-62 -23M20 -2L4 -18M74 -4L62 -15', mix('honey', 'ginger', 0.6), 3.4),
  ]
}

/** A low bough across the way. */
export function snag(tones: Tones): Art {
  return [
    paper(blob([[-46, 8], [-34, -26], [-8, -44], [24, -66], [44, -58], [30, -34], [40, 8]]), tones.bark, 3),
    line('M-30 -20Q-50 -44 -44 -66M20 -56Q36 -84 58 -88', tones.bark, 11),
    paper(scallop(-44, -70, 34, 24, 8, 3), mix('moss', 'pine', 0.35), 2),
    paper(scallop(52, -84, 38, 26, 8, 5), mix('moss', 'pine', 0.2), 2),
    flat(disc(-2, -14, 9, 2), mix(tones.bark, 'night', 0.4)),
  ]
}

/** A pine cone on a long thread, its middle at 0,0. */
export function cone(): Art {
  const [dark, pale] = [mix('ginger', 'plum', 0.55), mix('ginger', 'honey', 0.25)]
  const scales: Art[number][] = []
  for (let row = 0; row < 5; row++) {
    const [y, half, count] = [-40 + row * 19, [22, 32, 34, 27, 15][row] ?? 20, [3, 4, 4, 3, 2][row] ?? 3]
    for (let i = 0; i < count; i++) {
      const x = count > 1 ? -half + (i * half * 2) / (count - 1) : 0
      scales.push(paper(`M${r1(x - 13)} ${y - 8}Q${r1(x - 13)} ${y + 13} ${r1(x)} ${y + 17}Q${r1(x + 13)} ${y + 13} ${r1(x + 13)} ${y - 8}Z`, mix(pale, dark, ((row + i) % 3) * 0.24), 0.8))
    }
  }
  return [
    line('M0 -58Q4 -240 0 -420', mix('moss', 'plum', 0.4), 4),
    paper(blob([[-18, -54], [18, -54], [38, -20], [32, 28], [0, 58], [-32, 28], [-38, -20]]), dark, 3),
    ...scales.reverse(),
    ...placed([paper(SMALL_LEAF, mix('pine', 'moss', 0.3), 0.8)], 2, -54, { scale: 1.1, turn: -30 }),
    ...placed([paper(SMALL_LEAF, mix('pine', 'moss', 0.5), 0.8)], -2, -54, { scale: 1.1, turn: 205 }),
  ]
}

export function bubble(): Art {
  return [
    flat(disc(0, 0, 92, 3, 0.012), mix('haze', 'snow', 0.4), 0.42),
    line(disc(0, 0, 90, 3, 0.012), palette.snow, 5, 0.8),
    line('M-58 -34Q-44 -60 -16 -68', palette.snow, 11, 0.9),
    flat(disc(44, 42, 9, 2), palette.snow, 0.7),
  ]
}
