/** Everything there is to catch, light, toast, melt and go through. */
import { blob, cut, disc, random, scallop, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { PIP } from '../../../art/Pip.tsx'
import { flat, light, line, paper, placed, type Art } from '../../../art/sheets.ts'
import type { FlightId } from '../sim/flight.ts'

const cream = mix('snow', 'honey', 0.2)
const pink = mix('berry', 'snow', 0.5)

/** One colour for each kind of gem, and for its pane in the great lantern. */
export const GEMS = [palette.honey, mix('berry', 'snow', 0.12), mix('dusk', 'haze', 0.3), mix(mix('moss', 'pine', 0.4), 'honey', 0.12), mix(mix('berry', 'plum', 0.35), 'snow', 0.42)] as const

/** Round, heart, diamond, square and teardrop, each cut in facets, on a paper edge that shows up against anything. */
export function gemArt(tone: number): Art {
  const stone = stoneArt(tone)
  const [outline] = stone
  return outline ? [{ ...line(outline.d, palette.snow, 9), lift: 2.2 }, ...stone] : stone
}
function stoneArt(tone: number): Art {
  const colour = GEMS[tone] ?? palette.honey
  const [pale, deep] = [mix(colour, 'snow', 0.5), mix(colour, 'night', 0.24)]
  switch (tone) {
    case 0: return [paper(cut([[-12, -29], [12, -29], [29, -12], [29, 12], [12, 29], [-12, 29], [-29, 12], [-29, -12]], 3), colour, 0), flat('M-29 12L-12 8L12 12L29 12L12 29L-12 29Z', deep, 0.75), flat('M-12 -29L12 -29L10 -11L-11 -12L-29 -12Z', pale), flat('M-11 -12L10 -11L12 12L-12 8Z', mix(colour, 'snow', 0.18))]
    case 1: return [paper('M0 32Q-40 4 -33 -18Q-26 -34 -10 -28Q-2 -25 0 -17Q3 -26 12 -28Q28 -33 33 -17Q38 4 0 32Z', colour, 0), flat('M0 32Q-24 16 -31 -2L-12 -3L0 32ZM0 32L13 -3L32 -3Q26 14 0 32Z', deep, 0.6), flat('M-31 -4L-22 -25Q-10 -31 -3 -20L-12 -4Z', pale)]
    case 2: return [paper(cut([[0, -38], [27, -4], [0, 38], [-27, -4]], 2), colour, 0), flat('M-27 -4L0 5L0 38ZM0 5L27 -4L0 38Z', deep, 0.5), flat('M0 -38L-27 -4L0 5Z', pale), flat('M0 5L27 -4L0 38Z', deep, 0.4)]
    case 3: return [paper(slab(-28, -26, 56, 52, 4, 0.02), colour, 0), flat('M-28 26L-15 13L15 13L28 26ZM15 13L28 26L28 -26L15 -13Z', deep, 0.6), flat('M-28 -26L28 -26L15 -13L-15 -13L-15 13L-28 26Z', pale)]
    default: return [paper('M0 -38Q8 -20 22 -4Q36 18 18 30Q0 40 -18 30Q-36 18 -22 -4Q-8 -20 0 -38Z', colour, 0), flat('M0 -38L6 6L-8 34Q-36 26 -22 -4Q-8 -20 0 -38Z', pale, 0.8), flat('M6 6L27 12Q28 30 6 34L-8 34Z', deep, 0.6)]
  }
}

// --- Lanterns ---------------------------------------------------------------------------------------------------

/** The paper colours of the lanterns along the way. */
const SHADES = [palette.berry, palette.honey, mix('dusk', 'haze', 0.2)] as const
/** Hangs round 0,0. A lit one's glow is painted with it. */
export function lanternArt(i: number, lit: boolean): Art {
  const tone = SHADES[i % 3] ?? palette.berry
  const skin = lit ? mix(tone, mix('honey', 'snow', 0.45), 0.52) : mix(tone, 'night', 0.24)
  const rib = lit ? mix(tone, 'honey', 0.3) : mix(tone, 'night', 0.46)
  return [
    ...(lit ? [light(0, 4, 150, 1.5)] : []),
    line('M0 -62L0 -46', shade.woodDark, 5),
    paper(blob([[-20, -40], [20, -40], [44, -14], [46, 14], [22, 42], [-22, 42], [-46, 14], [-44, -14]]), skin, lit ? 1.4 : 3),
    ...(lit ? [flat(blob([[-10, -28], [12, -28], [22, -4], [18, 28], [-14, 30], [-23, 2]]), mix('honey', 'snow', 0.62), 0.85)] : []),
    line('M-12 -40Q-34 0 -13 42M12 -40Q34 0 13 42M0 -42L0 42', rib, 2.6),
    paper(slab(-23, -50, 46, 12, 3), shade.woodDark, 1),
    paper(slab(-23, 38, 46, 11, 4), shade.woodDark, 1),
    line('M0 50L0 66M-7 50L-8 62M7 50L8 62', palette.honey, 3.4),
  ]
}
/** The crook at the top of a post, whose post is drawn to length. The lantern hangs at 0,0. */
export const crookArt = (): Art => [line('M58 4Q60 -78 24 -80Q0 -80 0 -62', shade.woodDark, 9)]

// --- Friends ----------------------------------------------------------------------------------------------------

export type Friend = 'mouse' | 'penguin' | 'owl'
export const FRIEND: Record<FlightId, Friend> = { valley: 'mouse', peaks: 'penguin', stars: 'owl' }

const dot = (x: number, y: number, r = 5.4): Art => [flat(disc(x, y, r, 2, 0.02), palette.night), flat(disc(x - r * 0.3, y - r * 0.4, r * 0.34, 2), palette.snow)]
const glad = (x: number, y: number): Art => [line(`M${x - 7} ${y + 3}Q${x} ${y - 7} ${x + 7} ${y + 3}`, palette.night, 4)]

/** Standing on 0,0, facing left, the way she comes from. About 100 tall. */
export function friendArt(who: Friend, happy: boolean): Art {
  const eyes = (x1: number, x2: number, y: number) => (happy ? [...glad(x1, y), ...glad(x2, y)] : [...dot(x1, y), ...dot(x2, y)])
  if (who === 'mouse') {
    const fur = mix(mix('haze', 'plum', 0.28), 'snow', 0.12)
    return [
      line('M26 -14Q58 -10 56 -38', mix(fur, 'berry', 0.3), 5),
      flat('M-24 2Q-24 -8 -10 -8Q2 -8 2 2ZM4 2Q6 -8 18 -8Q28 -6 28 2Z', mix(fur, 'plum', 0.3)),
      paper(blob([[-26, -4], [-28, -34], [-12, -54], [14, -54], [30, -32], [28, -4], [0, 2]]), fur, 2),
      paper(blob([[-27, -10], [-28, -34], [-14, -46], [14, -46], [29, -30], [28, -10], [0, -4]]), mix('berry', 'honey', 0.25), 1),
      line('M-12 -44L-12 -20M12 -44L12 -20', cream, 4),
      paper(disc(-30, -98, 20, 3), fur, 2), flat(disc(-30, -97, 12, 4), pink), paper(disc(26, -100, 20, 4), fur, 2), flat(disc(26, -99, 12, 5), pink),
      paper(blob([[-42, -62], [-30, -86], [-4, -96], [22, -86], [30, -64], [14, -48], [-20, -46], [-38, -52]]), fur, 2.4),
      ...eyes(-22, 6, -70), flat(disc(-40, -60, 5, 2), mix('berry', 'plum', 0.3)),
      ...(happy ? [flat('M-30 -58Q-18 -54 -8 -60Q-10 -46 -20 -46Q-28 -48 -30 -58Z', mix('berry', 'plum', 0.5))] : [line('M-30 -57Q-22 -51 -14 -57', palette.night, 3)]),
    ]
  }
  if (who === 'penguin') {
    const coat = mix('night', 'dusk', 0.2)
    const beak = mix('honey', 'ginger', 0.3)
    return [
      flat('M-26 3Q-26 -8 -10 -8Q0 -6 0 3ZM4 3Q6 -8 18 -8Q28 -6 28 3Z', beak),
      paper(blob([[-34, -8], [-38, -50], [-28, -92], [0, -108], [28, -92], [38, -50], [34, -8], [0, 0]]), coat, 2.6),
      flat(blob([[-28, -10], [-31, -44], [-24, -62], [-32, -78], [-20, -92], [-5, -84], [10, -92], [22, -78], [18, -60], [24, -40], [20, -10], [-4, -5]]), palette.snow),
      paper(blob([[-34, -56], [0, -48], [36, -56], [38, -46], [0, -36], [-36, -46]]), palette.berry, 1.4), paper('M14 -46Q28 -34 24 -14L8 -16Q12 -32 6 -42Z', palette.berry, 1.2),
      ...eyes(-20, 8, -76),
      paper(happy ? blob([[-16, -68], [-34, -64], [-26, -58], [-32, -52], [-8, -58], [0, -66]]) : blob([[-14, -69], [-34, -62], [-12, -57], [0, -64]]), beak, 1),
      paper(happy ? 'M34 -62Q62 -84 60 -98Q42 -96 28 -78Z' : 'M32 -64Q52 -40 44 -22Q30 -32 28 -50Z', mix(coat, 'dusk', 0.2), 1.4),
    ]
  }
  const feather = mix(mix('ginger', 'plum', 0.28), 'snow', 0.18)
  return [
    line('M-14 0L-14 -8M-6 0L-8 -8M8 0L8 -8M16 0L14 -8', palette.honey, 5),
    paper(blob([[-34, -8], [-40, -48], [-34, -84], [0, -98], [34, -84], [40, -48], [34, -8], [0, -2]]), feather, 2.6),
    paper('M-34 -78Q-42 -104 -36 -112Q-18 -102 -10 -90ZM34 -78Q42 -104 36 -112Q18 -102 10 -90Z', feather, 1),
    flat(blob([[-24, -10], [-28, -36], [0, -48], [28, -36], [24, -10], [0, -4]]), cream), line('M-16 -32l6 6l6 -6M4 -32l6 6l6 -6M-6 -20l6 6l6 -6', mix(feather, 'snow', 0.25), 3),
    flat(disc(-17, -70, 19, 3), cream), flat(disc(15, -70, 19, 4), cream), ...eyes(-19, 13, -70),
    paper('M-8 -62L-16 -52L-2 -56Z', palette.honey, 1),
    paper(happy ? 'M36 -58Q64 -82 62 -100Q42 -96 28 -76Z' : 'M34 -62Q52 -36 40 -14Q28 -26 28 -46Z', mix(feather, 'plum', 0.3), 1.4),
  ]
}
/** The stick is held from 0,0 up to a marshmallow at its end. */
export const stickArt = (): Art => [line('M8 44Q0 12 -28 -26', shade.wood, 6)]
export function mallowArt(done: boolean): Art {
  const skin = done ? mix('honey', 'ginger', 0.55) : palette.snow
  return [
    paper(blob([[-24, -16], [0, -22], [24, -16], [27, 0], [24, 17], [0, 23], [-24, 17], [-27, 0]]), skin, 2),
    flat(blob([[-22, -13], [0, -18], [22, -13], [14, -7], [-14, -7]]), done ? mix('honey', 'snow', 0.4) : shade.snowShade, 0.8),
    ...(done ? [flat(blob([[-22, 6], [-4, 10], [22, 5], [22, 15], [0, 20], [-22, 15]]), mix('ginger', 'plum', 0.4), 0.7)] : []),
  ]
}

/** Two cobs on a leafy stalk, standing on 0,0. Popped, it's all fluff. */
export function cornArt(popped: boolean): Art {
  const leaf = mix('moss', 'pine', 0.4)
  const cob = (x: number, y: number, turn: number, seed: number): Art =>
    placed(
      popped
        ? [paper(scallop(0, -34, 34, 46, 9, seed), palette.snow, 2.4), ...[[-12, -52], [10, -44], [-6, -24], [14, -18], [-18, -34]].map(([a = 0, b = 0], i) => flat(scallop(a, b, 10, 9, 5, i + seed), mix('honey', 'snow', 0.62)))]
        : [paper(blob([[-16, 0], [-19, -40], [0, -78], [19, -40], [16, 0]]), palette.honey, 2), ...[0, 1, 2, 3, 4].flatMap((r) => [-1, 0, 1].map((c) => flat(disc(c * 10 * (1 - r * 0.12), -10 - r * 13, 4, r + c + 3, 0.06), mix('honey', 'ginger', 0.28))))],
      x, y, { turn },
    )
  return [
    line('M0 4Q-6 -80 0 -170', mix(leaf, 'pine', 0.3), 11),
    paper('M0 -40Q-60 -60 -88 -20Q-54 -46 0 -14ZM2 -60Q58 -86 92 -48Q54 -64 2 -34Z', leaf, 2),
    ...cob(-22, -84, -20, 3), ...cob(20, -106, 16, 7),
    paper('M-34 -72Q-42 -104 -26 -124Q-14 -98 -14 -74ZM8 -94Q14 -128 34 -136Q42 -114 32 -92Z', mix(leaf, 'honey', 0.2), 1.6),
  ]
}
export const popcornArt = (i: number): Art => [paper(scallop(0, 0, 15, 14, 5 + (i % 2), i + 2), palette.snow, 1.2), flat(scallop(2, 2, 7, 6, 5, i + 4), mix('honey', 'snow', 0.45))]

/** A gem frozen in, about 170 across round 0,0. */
export const iceArt = (): Art => [
  paper(cut([[-70, -58], [-22, -84], [44, -74], [82, -24], [70, 50], [16, 80], [-54, 66], [-84, 8]], 4), mix('haze', 'snow', 0.42), 3, 0.62),
  flat('M-70 -58L-22 -84L-8 -40L-46 -18L-84 8ZM16 80L30 34L70 50Z', palette.snow, 0.55),
  line('M-46 -18L-8 -40L44 -74M-46 -18L-54 66M30 34L82 -24M30 34L-46 -18', palette.snow, 3.4, 0.7),
]
export const shardArt = (i: number): Art => [flat(cut([[-11, -8], [4, -14], [13, 2], [0, 13]], i + 1), mix('haze', 'snow', 0.4 + (i % 2) * 0.3), 0.9)]

// --- Balloons and rockets -----------------------------------------------------------------------------------------

const STRIPES: readonly (readonly [string, string])[] = [[palette.berry, cream], [mix('dusk', 'haze', 0.15), palette.honey], [mix('pine', 'moss', 0.5), pink]]
/** The basket hangs on 0,0 with a friend in it. Full of warm air, it's 300 tall. */
export function balloonArt(i: number, who: Friend, up: boolean): Art {
  const [a, b] = STRIPES[i % 3] ?? [palette.berry, cream]
  const basket: Art = [
    ...placed(friendArt(who, up), 0, -8, { scale: 0.62 }),
    paper(blob([[-40, -34], [40, -34], [34, 6], [28, 14], [-28, 14], [-34, 6]]), shade.wood, 2.4),
    line('M-36 -20L36 -20M-34 -6L34 -6', shade.woodLight, 3.4), paper(slab(-45, -42, 90, 12, 3), shade.woodDark, 1.2),
  ]
  if (!up)
    // Floppy, and waiting for a dragon.
    return [paper(blob([[20, 6], [46, -34], [96, -44], [150, -32], [204, -44], [238, -16], [220, 8], [120, 12]]), a, 3), flat(blob([[66, 2], [84, -36], [124, -36], [132, 4], [96, 10]]), b), flat(blob([[170, 6], [176, -32], [204, -38], [212, 2]]), b), ...basket]
  return [
    line('M-38 -40L-52 -132M38 -40L52 -132M-14 -40L-18 -128M14 -40L18 -128', shade.woodDark, 3.2),
    paper(blob([[-34, -122], [-84, -176], [-104, -244], [-74, -314], [0, -344], [74, -314], [104, -244], [84, -176], [34, -122], [0, -116]]), a, 4),
    flat('M-16 -118Q-66 -230 -30 -338Q0 -346 30 -338Q66 -230 16 -118Z', b), flat('M-3 -117Q-14 -230 -5 -343L5 -343Q14 -230 3 -117Z', a),
    flat(blob([[-84, -262], [-64, -306], [-46, -318], [-62, -274], [-72, -236]]), palette.snow, 0.3),
    paper(slab(-38, -132, 76, 15, 5), mix(a, 'plum', 0.4), 1.2),
    ...basket,
  ]
}

export function rocketArt(i: number): Art {
  const tone = [palette.berry, mix('dusk', 'haze', 0.3), palette.honey][i % 3] ?? palette.berry
  return [
    line('M0 -10L0 64', shade.wood, 6),
    paper(slab(-19, -58, 38, 74, 3), palette.snow, 2.4), flat('M-19 -34L19 -52L19 -34L-19 -16ZM-19 -4L19 -22L19 -4L-19 14Z', tone),
    paper('M-28 -54Q-6 -76 0 -102Q8 -74 28 -54Z', tone, 2),
    line('M-6 16Q-22 26 -14 40', shade.woodDark, 4),
  ]
}
/** A paper flower opening in the sky, where a rocket gets to. */
export function bloomArt(i: number): Art {
  const [a, b] = ([[mix('berry', 'snow', 0.2), palette.honey], [palette.honey, palette.snow], [mix('dusk', 'haze', 0.5), pink]] as const)[i % 3] ?? [palette.berry, palette.honey]
  const ring = (n: number, r: number, size: number, tone: string, off: number) => Array.from({ length: n }, (_, k) => placed([paper(blob([[-0.24, 0.1], [-0.3, -0.5], [0, -1], [0.3, -0.5], [0.24, 0.1]].map(([x = 0, y = 0]) => [x * size, y * size] as const)), tone, 1)], Math.sin(((k + off) / n) * Math.PI * 2) * r, -Math.cos(((k + off) / n) * Math.PI * 2) * r, { turn: ((k + off) / n) * 360 })).flat()
  return [light(0, 0, 200, 1.1), ...ring(12, 74, 58, a, 0), ...ring(10, 42, 48, b, 0.5), ...ring(7, 16, 30, a, 0), paper(disc(0, 0, 15, 3), b, 1)]
}

// --- Sky ----------------------------------------------------------------------------------------------------------

export function cloudArt(rain: boolean): Art {
  // Three round puffs on a flat foot.
  const shape = 'M-92 36Q-136 34 -134 0Q-130 -32 -94 -32Q-88 -72 -48 -72Q-30 -104 8 -100Q48 -98 54 -58Q88 -64 100 -34Q136 -32 136 0Q134 36 94 36Q0 44 -92 36Z'
  if (!rain) return [paper(shape, mix('snow', 'haze', 0.06), 4), flat('M-128 12Q-96 26 -62 14Q-30 32 10 18Q50 32 82 14Q108 24 132 8Q130 34 94 34Q0 42 -92 34Q-122 32 -128 12Z', shade.snowShade, 0.8), flat(blob([[-60, -52], [-24, -76], [12, -62], [-10, -56], [-34, -44]]), palette.snow)]
  const grey = mix(mix('dusk', 'night', 0.34), 'haze', 0.18)
  // Not cross: just full of cold.
  return [
    line([-84, -44, -4, 38, 78].map((x, i) => `M${x} ${56 + (i % 2) * 12}l-10 26`).join(''), mix('haze', 'dusk', 0.25), 6),
    paper(shape, grey, 4), flat(blob([[-60, -52], [-24, -76], [12, -62], [-10, -56], [-34, -44]]), mix(grey, 'haze', 0.4)),
    line('M-46 -10Q-38 -4 -30 -10M12 -10Q20 -4 28 -10', palette.snow, 5), line('M-20 12Q-14 7 -9 12Q-4 17 2 12', palette.snow, 5), flat(disc(-56, 6, 9, 3), pink, 0.55), flat(disc(38, 6, 9, 3), pink, 0.55),
  ]
}
/** What's over a rain cloud once it's warm. */
export const rainbowArt = (): Art =>
  [palette.berry, palette.honey, mix('moss', 'honey', 0.2), mix('dusk', 'haze', 0.2)].map((tone, i) => {
    const r = 170 - i * 17
    const k = r * 0.55
    return line(`M${-r} 60C${-r} ${60 - k} ${-k} ${60 - r} 0 ${60 - r}C${k} ${60 - r} ${r} ${60 - k} ${r} 60`, tone, 17.6)
  })
/** The cloud that's left: white, and smiling. */
export const gladCloudArt = (): Art => [...cloudArt(false), line('M-48 -8Q-38 -20 -28 -8M10 -8Q20 -20 30 -8M-20 6Q-9 18 2 6', mix('dusk', 'night', 0.3), 5), flat(disc(-58, 6, 9, 3), pink, 0.7), flat(disc(40, 6, 9, 3), pink, 0.7)]

/** A ring of leaves and ribbon. The half behind her and the half in front are separate, so she really goes through. */
export function hoopArt(front: boolean): Art {
  const next = random(front ? 8 : 5)
  const side = front ? 1 : -1
  const arc = `M0 -140Q${side * 62} -138 ${side * 62} 0Q${side * 62} 138 0 140`
  const at = (t: number): readonly [number, number] => [side * 60 * Math.sin(t * Math.PI), -140 * Math.cos(t * Math.PI)]
  return [
    line(arc, front ? palette.berry : mix('berry', 'plum', 0.4), 19),
    line(arc, front ? mix('berry', 'honey', 0.6) : mix('berry', 'plum', 0.15), 5),
    ...Array.from({ length: 7 }, (_, i) => {
      const [x, y] = at((i + 0.5) / 7)
      return placed([flat('M0 0Q-13 -14 0 -34Q13 -14 0 0Z', i % 2 ? palette.honey : mix('honey', 'snow', 0.6))], x, y, { turn: next() * 360, scale: 0.9 })
    }).flat(),
  ]
}

// --- The start and the great lantern -----------------------------------------------------------------------------

/** Pip, waving. The same bird as everywhere. */
export const pipArt = (happy: boolean): Art =>
  placed([
    flat(PIP.FOOT, PIP.brownDark), ...placed([flat(PIP.FOOT, PIP.brownDark)], 30, 0), paper(PIP.TAIL, PIP.brownDark, 2), paper(PIP.BODY, PIP.brown, 3), flat(PIP.BELLY, palette.snow), flat(PIP.COLLAR, mix('haze', 'snow', 0.15)), paper(PIP.BREAST, PIP.breast, 1),
    paper(cut([[70, -127], [103, -112], [70, -101]], 2, 0.05), mix('honey', 'plum', 0.3), 1),
    ...(happy ? [line('M30 -114Q41 -130 52 -114', palette.night, 6)] : dot(41, -118, 10)),
    ...placed([paper(PIP.WING, PIP.brownDark, 2), flat(PIP.FEATHERS, mix(PIP.brownDark, shade.shadow, 0.18))], 0, 0, happy ? { turn: 24 } : {}),
  ], 0, 0, { scale: 0.62 })

/** Straw and twigs, poking out all ways. */
export function nestArt(): Art {
  const next = random(12)
  const straw = mix(mix('honey', 'ginger', 0.5), 'plum', 0.1)
  const twig = (i: number): Art => {
    const x = -88 + next() * 176
    const y = -14 + next() * 30 - (x / 100) ** 2 * 14
    const [long, tilt] = [34 + next() * 30, (next() - 0.5) * 34]
    return placed([line(`M${-long} 0Q0 ${7 + next() * 5} ${long} 0`, [mix(straw, 'snow', 0.34), mix(straw, 'plum', 0.42), mix(straw, 'honey', 0.4)][i % 3] ?? straw, 4.6)], x, y, { turn: tilt })
  }
  return [
    line('M-96 -16L-128 -34M-90 0L-122 2M94 -18L128 -32M92 0L124 6M-60 18L-84 34M66 18L92 30', mix(straw, 'plum', 0.42), 5),
    line('M-92 -24L-112 -50M88 -26L112 -48M-98 -8L-130 -14M98 -8L130 -14', mix(straw, 'snow', 0.3), 4.6),
    paper(blob([[-106, -10], [-98, -30], [-62, -22], [0, -16], [62, -22], [98, -30], [106, -10], [78, 20], [0, 32], [-78, 20]]), straw, 3),
    ...Array.from({ length: 22 }, (_, i) => twig(i)).flat(),
  ]
}

/** Middle of each pane of the great lantern, in three rows of four. The lantern stands on 0,0. */
const PANE = { w: 56, h: 78 } as const
export const paneAt = (i: number): readonly [number, number] => [-87 + (i % 4) * 58, -318 + Math.floor(i / 4) * 82]
/** One pane, round 0,0. */
export function paneArt(tone: number, lit: boolean): Art {
  const colour = GEMS[tone] ?? palette.honey
  const glass = lit ? mix(colour, mix('honey', 'snow', 0.5), 0.34) : mix(colour, 'night', 0.1)
  return [
    flat(slab(-PANE.w / 2 + 2, -PANE.h / 2 + 2, PANE.w - 4, PANE.h - 4, tone + 1, 0.01), glass),
    flat('M-26 37L-26 -12L4 -37L26 -37Z', palette.snow, lit ? 0.24 : 0.14),
    ...placed(stoneArt(tone).map((sheet) => ({ ...sheet, lift: 0, edge: false, alpha: sheet.alpha * (lit ? 0.75 : 0.6) })), 0, 0, { scale: 0.62 }),
  ]
}
/** The great lantern, before any gems. */
export const towerArt = (): Art => [
  paper(blob([[-190, 8], [-150, -34], [-60, -50], [60, -50], [150, -34], [190, 8], [0, 26]]), mix(mix('haze', 'plum', 0.35), 'snow', 0.12), 5),
  paper(cut([[-120, -40], [-104, -112], [104, -112], [120, -40]], 3), mix(mix('haze', 'plum', 0.2), 'snow', 0.18), 3),
  line('M-112 -76L112 -76M-60 -76L-64 -42M10 -76L10 -42M-20 -110L-20 -78M58 -110L60 -78', mix('haze', 'plum', 0.5), 3.4),
  paper(slab(-132, -372, 264, 266, 5, 0.006), shade.woodDark, 5),
  flat(slab(-117, -360, 234, 244, 5, 0.004), mix('night', 'plum', 0.3)),
  paper(cut([[-168, -364], [-96, -442], [-34, -478], [34, -478], [96, -442], [168, -364]], 6), mix('berry', 'plum', 0.22), 5),
  flat('M-150 -372L-92 -434L-34 -470L-58 -372ZM40 -372L34 -470L94 -434L112 -372Z', mix('berry', 'plum', 0.44), 0.6),
  paper(slab(-176, -374, 352, 18, 7), mix('berry', 'plum', 0.5), 2),
  paper(disc(0, -490, 21, 3), palette.honey, 2),
  paper(slab(-146, -116, 292, 20, 8), shade.wood, 2),
  line('M-168 -354L-168 -326M168 -354L168 -326', palette.honey, 4), paper(disc(-168, -316, 12, 3), palette.honey, 1.4), paper(disc(168, -316, 12, 4), palette.honey, 1.4),
]
/** Bars between the panes, over the top of them. */
export const barsArt = (): Art => [line('M-58 -358L-58 -118M0 -358L0 -118M58 -358L58 -118M-116 -277L116 -277M-116 -195L116 -195', shade.woodDark, 7)]
/** Without gems or Toast: for the map, with the panes she filled. */
export const lampArt = (panes: readonly number[] | null): Art => [
  ...(panes ? [light(0, -230, 330, 1.5)] : []),
  ...towerArt(), ...(panes ?? []).flatMap((tone, i) => placed(paneArt(tone, true), ...paneAt(i))), ...barsArt(),
]
