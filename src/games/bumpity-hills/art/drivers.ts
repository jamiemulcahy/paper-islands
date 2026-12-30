/** Who's driving. Heads and shoulders, facing right, with the neck on 0,0. About 90 tall without the ears. */
import { blob, disc } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, line, paper, type Art } from '../../../art/sheets.ts'

export type Face = 'drive' | 'happy' | 'asleep'
export type DriverName = 'kitten' | 'hare' | 'tortoise' | 'duck'

const INK = palette.night
const eye = (x: number, y: number, face: Face, r = 6.5): Art =>
  face === 'drive'
    ? [flat(disc(x, y, r, 3, 0.02), INK), flat(disc(x - 2, y - 2.6, r * 0.32, 2, 0.02), palette.snow)]
    : [line(face === 'happy' ? `M${x - 8} ${y + 3}Q${x} ${y - 9} ${x + 8} ${y + 3}` : `M${x - 8} ${y - 2}Q${x} ${y + 7} ${x + 8} ${y - 2}`, INK, 4.4)]
const smile = (x: number, y: number, face: Face, size = 1): Art =>
  face === 'happy'
    ? [flat(`M${x - 11 * size} ${y}Q${x} ${y + 3} ${x + 11 * size} ${y - 1}Q${x + 8 * size} ${y + 15 * size} ${x} ${y + 15 * size}Q${x - 9 * size} ${y + 14 * size} ${x - 11 * size} ${y}Z`, mix('berry', 'plum', 0.5))]
    : [line(`M${x - 9 * size} ${y}Q${x - 3 * size} ${y + 6 * size} ${x + 2 * size} ${y}Q${x + 6 * size} ${y + 5 * size} ${x + 11 * size} ${y - 1}`, INK, 3)]
const blush = (x: number, y: number): Art => [flat(disc(x, y, 7, 4, 0.03), mix('berry', 'snow', 0.45), 0.6)]

const FUR = mix(mix('ginger', 'honey', 0.42), 'berry', 0.08)
const FUR_DARK = mix(FUR, 'plum', 0.38)
const CREAM = mix('snow', 'honey', 0.14)

/** Nutmeg, a ginger kitten with a pair of driving goggles. */
function kitten(face: Face): Art {
  return [
    paper(blob([[-24, 26], [-27, 4], [-12, -10], [12, -10], [26, 4], [26, 26]]), FUR, 2),
    paper('M-36 -58Q-42 -92 -33 -104Q-14 -94 -6 -74Z', FUR, 2),
    flat('M-31 -66Q-35 -86 -31 -93Q-20 -86 -14 -74Z', mix('berry', 'snow', 0.5)),
    paper('M10 -76Q22 -96 38 -102Q45 -84 38 -56Z', FUR, 2),
    flat('M18 -76Q26 -88 34 -92Q38 -80 34 -66Z', mix('berry', 'snow', 0.5)),
    paper(blob([[-42, -36], [-38, -62], [-18, -80], [8, -82], [32, -70], [44, -46], [40, -22], [20, -8], [-10, -6], [-34, -16]]), FUR, 2.5),
    flat(blob([[-4, -26], [10, -38], [30, -38], [42, -28], [36, -14], [18, -7], [0, -11]]), CREAM),
    line('M-41 -40Q-34 -40 -28 -36M-41 -27Q-34 -29 -28 -28', FUR_DARK, 4.6),
    // The goggles, pushed up.
    line('M-39 -58Q-4 -74 37 -60', shade.woodDark, 7),
    paper(disc(2, -70, 13, 3, 0.02), mix('haze', 'snow', 0.4), 1.4),
    line(disc(2, -70, 13, 3, 0.02), shade.woodDark, 4),
    paper(disc(28, -67, 11, 4, 0.02), mix('haze', 'snow', 0.4), 1.4),
    line(disc(28, -67, 11, 4, 0.02), shade.woodDark, 4),
    ...eye(1, -41, face),
    ...eye(29, -41, face),
    ...blush(-10, -28),
    flat('M15 -32Q21 -35 27 -32Q24 -25 21 -25Q18 -25 15 -32Z', mix('berry', 'plum', 0.2)),
    ...smile(20, -22, face, 0.8),
    line('M-8 -22L-26 -20M-7 -16L-24 -10M38 -22L55 -22M37 -16L53 -11', CREAM, 2.2),
  ]
}

const HARE = mix(mix('ginger', 'snow', 0.42), 'plum', 0.14)
function hare(face: Face): Art {
  const down = face === 'asleep'
  const ear = (x: number, turn: number) => (down ? `M${x} -66Q${x - 40} -82 ${x - 70} ${-60 + turn}Q${x - 52} -46 ${x - 8} -52Z` : `M${x - 8} -66Q${x - 38 + turn} -112 ${x - 34 + turn} -146Q${x - 8 + turn} -132 ${x + 13} -72Z`)
  return [
    paper(blob([[-22, 26], [-25, 4], [-12, -10], [12, -10], [24, 4], [24, 26]]), HARE, 2),
    paper(ear(10, 14), mix(HARE, 'plum', 0.18), 2),
    paper(ear(-6, 0), HARE, 2),
    flat(down ? 'M-14 -64Q-44 -74 -64 -58Q-44 -52 -16 -56Z' : 'M-10 -72Q-32 -108 -33 -132Q-16 -118 -2 -76Z', mix('berry', 'snow', 0.55)),
    paper(blob([[-34, -36], [-28, -62], [-6, -76], [18, -70], [36, -50], [48, -32], [42, -14], [20, -6], [-14, -6], [-32, -18]]), HARE, 2.5),
    flat(blob([[8, -28], [24, -38], [44, -34], [46, -20], [30, -8], [10, -10]]), CREAM),
    ...eye(14, -48, face, 7),
    ...blush(2, -28),
    flat(disc(47, -34, 6, 3, 0.04), mix('berry', 'plum', 0.3)),
    ...(face === 'drive' ? [flat('M28 -18L36 -18L35 -9L29 -9Z', palette.snow)] : []),
    ...smile(32, -20, face, 0.8),
  ]
}

const SHELL = mix('pine', 'moss', 0.4)
const SKIN = mix(mix('moss', 'honey', 0.35), 'snow', 0.12)
function tortoise(face: Face): Art {
  return [
    paper(blob([[-62, 28], [-64, -6], [-46, -34], [-18, -42], [6, -28], [14, 0], [12, 28]]), SHELL, 3),
    ...[[-36, -14], [-10, -12], [-24, 12]].map(([x = 0, y = 0], i) => flat(disc(x, y, 11, i + 2, 0.08), mix(SHELL, 'honey', 0.34))),
    paper(blob([[-2, 22], [2, -14], [6, -38], [24, -40], [28, -14], [26, 22]]), SKIN, 2),
    paper(blob([[-8, -42], [-2, -66], [20, -78], [44, -70], [56, -50], [48, -32], [22, -26], [0, -30]]), SKIN, 2.5),
    // A flat cap.
    paper(blob([[-10, -62], [0, -84], [24, -92], [46, -80], [52, -66], [20, -70]]), mix('plum', 'berry', 0.25), 2),
    line('M44 -70Q58 -70 66 -63', mix('plum', 'night', 0.2), 7),
    // Little round glasses.
    ...eye(29, -52, face, 5.5),
    line(disc(29, -52, 12, 3, 0.02), shade.woodDark, 3),
    line('M17 -53L-2 -56', shade.woodDark, 3),
    ...blush(16, -38),
    line(face === 'happy' ? 'M32 -36Q42 -30 51 -40' : 'M36 -36Q44 -33 51 -39', INK, 3.2),
  ]
}

const DOWN = mix('honey', 'snow', 0.28)
function duck(face: Face): Art {
  const beak = mix('ginger', 'honey', 0.32)
  return [
    paper(blob([[-34, 28], [-38, 0], [-18, -18], [12, -16], [28, 2], [28, 28]]), DOWN, 2),
    line('M-6 -76Q-14 -92 -24 -92M0 -78Q0 -94 -6 -100', DOWN, 6),
    paper(blob([[-32, -40], [-26, -66], [-4, -80], [22, -74], [36, -52], [32, -28], [12, -12], [-14, -14], [-28, -24]]), DOWN, 2.5),
    ...(face === 'happy' ? [paper(blob([[28, -32], [48, -30], [58, -20], [44, -16], [28, -20]]), mix(beak, 'plum', 0.25), 1)] : []),
    paper(blob([[24, -48], [44, -48], [66, -38], [62, -30], [42, -28], [24, -30]]), beak, 1.6),
    line('M30 -35Q46 -32 60 -34', mix(beak, 'plum', 0.35), 2.4, face === 'happy' ? 0 : 1),
    ...eye(14, -52, face, 7),
    ...blush(4, -36),
    // A shower cap for the bath.
    paper(blob([[-34, -56], [-30, -80], [-8, -98], [18, -92], [30, -70], [10, -76], [-12, -72]]), mix('dusk', 'haze', 0.4), 2),
    ...[[-18, -78], [0, -86], [14, -80]].map(([x = 0, y = 0], i) => flat(disc(x, y, 4, i + 1, 0.05), palette.snow)),
  ]
}

const PEOPLE: Record<DriverName, (face: Face) => Art> = { kitten, hare, tortoise, duck }
export const driverArt = (who: DriverName, face: Face): Art => PEOPLE[who](face)

/** Where the scarf is tied, and its colours. It's drawn afresh every frame, streaming out behind her. */
export const SCARF = { x: -12, y: -4, colour: mix('dusk', 'night', 0.12), stripe: mix('haze', 'snow', 0.3) } as const
