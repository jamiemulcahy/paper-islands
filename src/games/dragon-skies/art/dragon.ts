/** Toast: a small, round, rather pleased dragon. Drawn facing right with her middle on 0,0; standing, the ground is 62 below. */
import { blob, disc } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, line, paper, placed, type Art } from '../../../art/sheets.ts'

export interface Coat {
  body: string
  belly: string
  wing: string
  /** The lining of the wings, the crest and the spots. */
  trim: string
}
const cream = mix('snow', 'honey', 0.24)
/** Touching Toast on the map puts on the next one. */
export const COATS: readonly [Coat, ...Coat[]] = [
  { body: mix(mix('moss', 'pine', 0.36), 'honey', 0.1), belly: cream, wing: mix('honey', 'ginger', 0.14), trim: mix('berry', 'honey', 0.22) },
  { body: mix('berry', 'honey', 0.12), belly: cream, wing: mix('dusk', 'haze', 0.35), trim: palette.honey },
  { body: mix('dusk', 'haze', 0.16), belly: palette.snow, wing: mix('berry', 'snow', 0.4), trim: mix('berry', 'plum', 0.12) },
  { body: mix('honey', 'ginger', 0.1), belly: palette.snow, wing: mix('pine', 'moss', 0.5), trim: mix('pine', 'night', 0.1) },
  { body: mix(mix('berry', 'snow', 0.52), 'honey', 0.06), belly: palette.snow, wing: mix('honey', 'snow', 0.3), trim: mix('berry', 'plum', 0.2) },
  { body: mix('snow', 'haze', 0.35), belly: palette.snow, wing: mix('dusk', 'moss', 0.3), trim: mix('dusk', 'night', 0.35) },
]

export type Mood = 'fly' | 'blow' | 'happy' | 'asleep'
const INK = palette.night
const pink = mix('berry', 'snow', 0.42)

function face(mood: Mood, coat: Coat): Art {
  const shut = mood === 'asleep'
  const eye = (x: number, y: number, r: number): Art =>
    mood === 'fly' || mood === 'blow'
      ? [flat(disc(x, y, r + 3.8, 3, 0.02), palette.snow), flat(disc(x + 1.6, y + 0.6, r, 2, 0.02), INK), flat(disc(x - 0.6, y - 2.6, r * 0.34, 2, 0.02), palette.snow)]
      : [line(shut ? `M${x - 9} ${y - 1}Q${x} ${y + 8} ${x + 9} ${y - 1}` : `M${x - 9} ${y + 4}Q${x} ${y - 9} ${x + 9} ${y + 4}`, INK, 4.6)]
  const mouth: Art =
    mood === 'blow'
      ? [flat(blob([[88, -27], [103, -29], [108, -21], [102, -13], [89, -14], [84, -20]]), mix('berry', 'plum', 0.55))]
      : mood === 'happy'
        ? [flat('M64 -20Q82 -14 101 -22Q98 -3 82 -3Q68 -4 64 -20Z', mix('berry', 'plum', 0.55)), flat('M73 -8Q82 -14 91 -8Q83 -1 73 -8Z', pink)]
        : [line(shut ? 'M78 -16Q86 -12 94 -17' : 'M68 -18Q82 -7 99 -20', INK, 3.6)]
  return [
    ...eye(57, -50, 9),
    flat(disc(45, -30, 9, 4, 0.03), pink, 0.7),
    ...mouth,
    flat(disc(95, -40, 3, 2, 0.05), mix(coat.body, 'night', 0.5)),
    flat(disc(84, -43, 2.6, 3, 0.05), mix(coat.body, 'night', 0.5)),
  ]
}

/** Everything but the wings and the legs. */
export function bodyArt(coat: Coat, mood: Mood): Art {
  const { body, belly, trim } = coat
  const dark = mix(body, 'night', 0.2)
  const light = mix(body, 'snow', 0.26)
  const horn = mix('snow', 'honey', 0.4)
  return [
    // The tail, with a leaf-shaped paddle at the end to steer by.
    paper(blob([[-150, -24], [-168, -52], [-150, -76], [-126, -66], [-118, -38], [-132, -22]]), trim, 2),
    line('M-138 -30Q-146 -48 -148 -62', mix(trim, 'snow', 0.35), 3.4),
    paper('M-34 -22Q-78 -2 -106 -20Q-122 -30 -128 -46Q-140 -40 -142 -28Q-134 10 -92 24Q-56 36 -22 32Z', body, 2.4),
    ...([[-108, -22, -42], [-78, -10, -16], [-48, -20, 8]] as const).map(([x, y, turn]) => placed([paper('M-13 6Q-6 -18 5 -19Q14 -6 13 6Z', trim, 1)], x, y, { turn })).flat(),
    // Body and belly.
    paper(blob([[-56, 4], [-44, -28], [-8, -44], [30, -34], [48, -4], [42, 30], [10, 48], [-30, 44], [-52, 28]]), body, 3),
    flat(blob([[2, -14], [30, -20], [46, 0], [40, 29], [12, 45], [-14, 38], [-12, 10]]), belly),
    line('M2 8Q22 14 44 6M-6 24Q16 32 38 25', mix(belly, 'ginger', 0.26), 3.2),
    // Back of the head: two little horns and an ear frill.
    paper('M22 -74Q8 -92 -8 -92Q-2 -76 10 -62Z', horn, 1.6),
    paper('M40 -84Q34 -104 20 -110Q22 -90 26 -76Z', horn, 1.6),
    paper(blob([[16, -50], [-10, -64], [-24, -52], [-14, -46], [-24, -34], [-8, -34], [-6, -22], [14, -32]]), trim, 1.6),
    // Head and snout in one.
    paper(blob([[10, -46], [18, -74], [44, -88], [68, -78], [78, -58], [98, -50], [109, -34], [104, -16], [84, -4], [54, -2], [26, -10], [12, -26]]), body, 3),
    flat(blob([[60, -20], [84, -22], [105, -28], [104, -14], [84, -5], [58, -3], [36, -9]]), mix(belly, body, 0.1)),
    flat(blob([[30, -76], [46, -84], [62, -76], [56, -70], [40, -70]]), light, 0.8),
    ...([[-30, -20, 6], [-16, -30, 4.5], [-38, -4, 4], [27, -60, 4]] as const).map(([x, y, r], i) => flat(disc(x, y, r, i + 2, 0.08), dark, 0.55)),
    ...face(mood, coat),
    // A small arm, held out in front.
    paper(blob([[22, 10], [36, 4], [58, 10], [64, 18], [56, 24], [34, 22], [22, 20]]), body, 1.4),
  ]
}

/** One leg, hanging from 0,0. */
export function legArt({ body }: Coat): Art {
  return [
    paper(blob([[-15, -10], [0, -16], [15, -8], [14, 12], [24, 20], [24, 27], [-8, 27], [-12, 12]]), mix(body, 'night', 0.08), 1.6),
    flat('M10 27L14 19L18 27ZM18 27L22 20L26 27Z', cream),
  ]
}

/** A wing, spread upwards from the shoulder on 0,0. The far one is darker. */
export function wingArt({ wing, trim }: Coat, far: boolean): Art {
  const tone = far ? mix(wing, 'night', 0.26) : wing
  const rib = far ? mix(trim, 'night', 0.26) : trim
  return [
    paper('M10 6Q26 -62 -8 -132Q-26 -122 -44 -128Q-54 -104 -80 -104Q-82 -78 -106 -70Q-90 -48 -98 -30Q-60 -34 -16 10Z', tone, 2.6),
    flat('M2 0Q12 -58 -12 -114Q-24 -108 -42 -114Q-38 -60 -8 0Z', mix(tone, 'snow', 0.22), 0.55),
    line('M4 4Q18 -62 -8 -130M-2 2Q-20 -70 -44 -126M-6 4Q-40 -60 -80 -102M-10 6Q-56 -36 -104 -70', rib, 5),
  ]
}

/** Curled up in the nest on the map, or sat on her tail beside it. */
export const toastSitting = (coat: Coat, mood: Mood = 'fly'): Art => [
  ...placed(wingArt(coat, true), -4, -26, { scale: 0.72, turn: -4 }),
  ...placed(legArt(coat), 20, 36),
  ...bodyArt(coat, mood),
  ...placed(legArt(coat), -14, 37),
  ...placed(wingArt(coat, false), -18, -14, { scale: 0.78, turn: -22 }),
]
/** In the air, for the pictures that don't move. */
export const toastFlying = (coat: Coat, mood: Mood = 'happy'): Art => [
  ...placed(wingArt(coat, true), 4, -24, { scale: 0.92, turn: 16 }),
  ...placed(legArt(coat), -12, 38, { turn: 58 }),
  ...bodyArt(coat, mood),
  ...placed(legArt(coat), -32, 36, { turn: 62 }),
  ...placed(wingArt(coat, false), -14, -16, { turn: -14 }),
]

/** A tongue of flame, pointing right from 0,0, about 320 long. Three of them take turns. */
export function flameArt(i: number): Art {
  const lick = [
    'M0 -8Q70 -44 150 -52Q142 -34 176 -34Q236 -36 316 -6Q250 0 226 20Q214 16 196 40Q150 34 128 42Q60 34 0 8Z',
    'M0 -8Q60 -34 128 -48Q134 -32 160 -44Q200 -50 300 -14Q252 -8 262 14Q206 14 204 34Q160 30 152 48Q70 38 0 8Z',
    'M0 -8Q76 -40 140 -40Q150 -58 190 -46Q188 -28 226 -28Q264 -20 308 4Q246 8 236 30Q196 24 172 42Q96 46 0 8Z',
  ][i % 3] ?? ''
  const ember = mix('berry', 'honey', 0.42)
  return [
    flat(lick, ember, 0.92),
    ...placed([flat(lick, palette.honey)], 0, 0, { scaleX: 0.8, scaleY: 0.68 }),
    ...placed([flat(lick, mix('honey', 'snow', 0.72))], 0, 0, { scaleX: 0.52, scaleY: 0.4 }),
  ]
}
/** Out of a wet dragon there's only steam. */
export const steamArt = (): Art => [flat(blob([[-20, 6], [-24, -8], [-8, -20], [10, -18], [24, -4], [16, 12], [-4, 15]]), palette.snow, 0.82)]
/** What a white cloud leaves on her head. */
export const fluffArt = (): Art => [
  paper(blob([[-34, 6], [-40, -8], [-26, -18], [-20, -32], [2, -36], [18, -26], [34, -20], [38, -4], [28, 7], [0, 10]]), palette.snow, 2),
  flat(blob([[-26, 2], [-6, -4], [16, -2], [30, 1], [22, 6], [-2, 8]]), shade.snowShade, 0.7),
]
