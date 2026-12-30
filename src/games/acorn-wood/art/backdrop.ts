/** The distance: a sky that stays put, and two bands of trees that slide by more slowly than she runs. */
import { blob, disc, random, ridge, scallop, type XY } from '../../../art/cut.ts'
import { mix } from '../../../art/palette.ts'
import type { Mood } from '../sim/trail.ts'
import { MOODS } from './moods.ts'
import { flat, light, paper, placed, type Art } from '../../../art/sheets.ts'
import { bush, tree } from './wood.ts'

/** Drawn for a view `w` by `h`, from its top left corner. */
export function skyArt(mood: Mood, w: number, h: number): Art {
  const c = MOODS[mood]
  const next = random(5)
  const bands = c.sky.slice(1).map((colour, i): Art => {
    const y = h * (0.12 + i * 0.13)
    const line: XY[] = Array.from({ length: 8 }, (_, k) => [-60 + (k * (w + 120)) / 7, y + Math.sin(k * 1.3 + i * 2) * 16 + next() * 8])
    return [flat(ridge(line, h + 80), colour)]
  })
  const sun = { x: w * 0.24, y: h * 0.27 }
  const hill = (y: number, swing: number, seed: number): XY[] => Array.from({ length: 9 }, (_, k) => [-80 + (k * (w + 160)) / 8, y + Math.sin(k * 0.9 + seed) * swing])
  return [
    flat(`M0 0H${w}V${h}H0Z`, c.sky[0] ?? '#ffffff'),
    ...bands.flat(),
    light(sun.x, sun.y, h * 0.42, 1.1),
    flat(disc(sun.x, sun.y, 50, 3, 0.01), c.sun),
    paper(blob(cloud(w * 0.62, h * 0.16, 1)), mix(c.sky[2] ?? '#ffffff', '#ffffff', 0.4), 2),
    paper(blob(cloud(w * 0.9, h * 0.3, 0.7)), mix(c.sky[3] ?? '#ffffff', '#ffffff', 0.35), 2),
    paper(ridge(hill(h * 0.56, 34, 1), h + 80), c.hills[0], 5),
    paper(ridge(hill(h * 0.64, 26, 3.4), h + 80), c.hills[1], 5),
  ]
}

const cloud = (x: number, y: number, k: number): XY[] =>
  [[-120, 14], [-96, -14], [-52, -20], [-30, -46], [22, -50], [52, -26], [100, -20], [124, 12], [40, 24], [-60, 24]].map(([dx = 0, dy = 0]) => [x + dx * k, y + dy * k])

export const FAR = { width: 2100, height: 620 } as const
export const MIDDLE = { width: 2600, height: 860 } as const

/** Everything that would stick out past one end comes in again at the other, so the band can repeat. */
function around(width: number, items: readonly [x: number, reach: number, art: Art][]): Art {
  return items.flatMap(([x, reach, art]) => [
    ...placed(art, x, 0),
    ...(x + reach > width ? placed(art, x - width, 0) : []),
    ...(x - reach < 0 ? placed(art, x + width, 0) : []),
  ])
}

/** Standing on its lower edge, which is y = 0. */
export function farArt(mood: Mood): Art {
  const c = MOODS[mood]
  const next = random(21)
  const { width } = FAR
  const kinds = mood === 'stream' ? [3, 3, 1, 3, 2] : mood === 'treetops' ? [0, 2, 0, 1, 2] : [2, 0, 3, 2, 1]
  const trees = Array.from({ length: 15 }, (_, i): [number, number, Art] => {
    const scale = 0.5 + next() * 0.26
    return [(i + 0.2 + next() * 0.6) * (width / 15), 240, placed(tree(kinds[i % 5] ?? 0, c.far, i + 2), 0, -36 - next() * 24, { scale })]
  })
  const ground: XY[] = Array.from({ length: 9 }, (_, i) => [(i * width) / 8, -58 + Math.sin((i / 8) * Math.PI * 4) * 14])
  return [...around(width, trees), paper(ridge(ground, 60), mix(c.hills[1], c.far.leaf[0], 0.4), 3)]
}

export function middleArt(mood: Mood): Art {
  const c = MOODS[mood]
  const next = random(8)
  const { width } = MIDDLE
  const kinds = mood === 'stream' ? [3, 1, 3, 2, 1] : mood === 'treetops' ? [0, 2, 1, 0, 4] : [0, 1, 2, 4, 3]
  const trees = Array.from({ length: 9 }, (_, i): [number, number, Art] => [
    (i + 0.2 + next() * 0.6) * (width / 9), 330,
    placed(tree(kinds[i % 5] ?? 0, i % 3 === 1 ? c.other : c.middle, i + 5), 0, -30 - next() * 30, { scale: 0.86 + next() * 0.24 }),
  ])
  const bushes = Array.from({ length: 7 }, (_, i): [number, number, Art] => [(i + next()) * (width / 7), 170, placed(bush(i % 2 ? c.other : c.middle, i + 3), 0, -34, { scale: 0.8 + next() * 0.3 })])
  const ground: XY[] = Array.from({ length: 11 }, (_, i) => [(i * width) / 10, -50 + Math.sin((i / 10) * Math.PI * 4) * 16])
  // In the treetops she's up among them, so there is only a sea of leaves below.
  const below = mood === 'treetops'
    ? around(width, Array.from({ length: 13 }, (_, i): [number, number, Art] => [i * (width / 13), 210, [paper(scallop(0, -40 + (i % 3) * 16, 190, 96, 14, i), i % 2 ? c.middle.leaf[0] : c.middle.leaf[1], 3)]]))
    : [paper(ridge(ground, 60), mix(c.middle.leaf[0], c.turf, 0.42), 4)]
  return [...around(width, trees), ...around(width, bushes), ...below]
}
/** What carries on below each band. */
export const underFar = (mood: Mood) => mix(MOODS[mood].hills[1], MOODS[mood].far.leaf[0], 0.4)
export const underMiddle = (mood: Mood) => (mood === 'treetops' ? MOODS[mood].middle.leaf[0] : mix(MOODS[mood].middle.leaf[0], MOODS[mood].turf, 0.42))
