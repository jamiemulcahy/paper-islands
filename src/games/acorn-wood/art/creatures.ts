/** Everyone else who lives here. Feet on 0,0, facing right unless it says otherwise. `awake` is their other pose. */
import { blob, cut, disc, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, light, line, paper, placed, type Art } from '../../../art/sheets.ts'

const CREAM = mix('snow', 'honey', 0.14)
const INK = palette.night

const dot = (x: number, y: number, r = 5.4): Art => [flat(disc(x, y, r, 2, 0.01), INK), flat(disc(x + r * 0.32, y - r * 0.38, r * 0.34, 2, 0.01), palette.snow)]
const shut = (x: number, y: number, w = 7): Art => [line(`M${x - w} ${y}Q${x} ${y + w * 0.9} ${x + w} ${y}`, INK, 3.6)]
const smile = (x: number, y: number, w = 7): Art => [line(`M${x - w} ${y + 2}Q${x} ${y - w * 0.9} ${x + w} ${y + 2}`, INK, 3.6)]

/** Faces left, towards her as she comes. About 170 wide and 100 tall. */
export function snail(): Art {
  const shell = mix('plum', 'berry', 0.28)
  const body = mix('honey', 'snow', 0.42)
  return [
    line('M-74 -42Q-84 -66 -92 -76M-62 -46Q-62 -68 -58 -80', body, 6),
    flat(disc(-92, -78, 5.5, 2), INK),
    flat(disc(-58, -82, 5.5, 2), INK),
    paper(blob([[-92, -30], [-84, -50], [-62, -50], [-48, -26], [0, -14], [66, -10], [92, 0], [40, 4], [-60, 4], [-84, -6]]), body, 2),
    line('M-84 -26Q-76 -20 -68 -26', mix(body, 'plum', 0.6), 3),
    paper(disc(10, -50, 47, 3, 0.02), shell, 3),
    flat(disc(12, -48, 35, 4, 0.02), mix(shell, 'snow', 0.24)),
    flat(disc(14, -46, 23, 5, 0.02), shell),
    flat(disc(15, -45, 12, 6, 0.02), mix(shell, 'snow', 0.36)),
    line('M-20 -78Q-4 -92 18 -91', mix(shell, 'snow', 0.55), 5, 0.8),
  ]
}

/** About 190 wide and 104 tall. `t` is 0 or 1 for his two steps; sat down when bounced on. */
export function badger(step: 0 | 1, sat = false): Art {
  const coat = mix('night', 'haze', 0.42)
  const dark = mix('night', 'plum', 0.35)
  const legs: XY[] = sat ? [[-50, 0], [-26, 0], [36, 0], [56, 0]] : step ? [[-66, 0], [-30, 0], [28, 0], [66, 0]] : [[-52, 0], [-42, 0], [42, 0], [50, 0]]
  const y = sat ? 12 : 0
  return [
    paper(blob([[-78, -52 + y], [-104, -46 + y], [-114, -30 + y], [-88, -28 + y], [-72, -34 + y]]), CREAM, 1.4),
    ...legs.map(([x], i) => line(`M${x * 0.8} -28L${x} -7`, i % 2 ? dark : mix(dark, 'night', 0.4), 19)),
    paper(blob([[-88, -40 + y], [-70, -78 + y], [-14, -92 + y], [44, -82 + y], [66, -54 + y], [50, -20 + y], [-12, -12 + y], [-70, -16 + y]]), coat, 3),
    flat(blob([[-74, -28 + y], [-16, -26 + y], [48, -32 + y], [44, -16 + y], [-12, -10 + y], [-64, -14 + y]]), dark),
    line(`M-58 ${-66 + y}l-8 14M-30 ${-74 + y}l-8 14M0 ${-74 + y}l-8 14`, mix(coat, 'snow', 0.3), 4),
    ...placed(
      [
        paper(disc(-14, -34, 10, 2), dark, 1),
        paper(disc(16, -36, 10, 3), dark, 1),
        paper(blob([[-28, -8], [-20, -32], [4, -38], [28, -28], [52, -2], [56, 10], [36, 20], [-4, 20], [-24, 10]]), palette.snow, 2.4),
        flat(blob([[-24, -22], [-10, -30], [22, -14], [46, 2], [38, 10], [12, 2], [-22, -4]]), dark),
        flat(blob([[50, -4], [60, 0], [58, 9], [48, 8]]), INK),
        ...(sat ? [line('M9 -9Q16 -2 23 -8', palette.snow, 3.6)] : [flat(disc(16, -8, 5.2, 2, 0.01), palette.snow), flat(disc(17, -7, 3, 2, 0.01), INK), line('M6 -20L24 -15', palette.snow, 4)]),
        line('M30 14Q38 9 48 14', dark, 3),
      ],
      62, -58 + y,
    ),
  ]
}

/** 110 wide, 84 tall. */
export function hedgehog(happy = false): Art {
  const spine = mix('ginger', 'plum', 0.72)
  const face = mix('honey', 'snow', 0.4)
  const prickles: string[] = []
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.98 + (i / 10) * 0.86)
    const [cx, cy] = [-8, -34]
    const p = (angle: number, r: number) => `${(cx + Math.cos(angle) * r * 1.12).toFixed(1)} ${(cy + Math.sin(angle) * r).toFixed(1)}`
    prickles.push(`M${p(a - 0.17, 38)}L${p(a, 60)}L${p(a + 0.17, 38)}Z`)
  }
  return [
    flat(blob([[-30, -6], [-12, -6], [-10, 2], [-32, 2]]), mix(face, 'plum', 0.4)),
    flat(blob([[18, -6], [36, -6], [38, 2], [16, 2]]), mix(face, 'plum', 0.4)),
    paper(prickles.join(''), mix(spine, 'night', 0.25), 1.6),
    paper(blob([[-54, -24], [-46, -58], [-12, -76], [22, -66], [36, -40], [28, -12], [-10, -4], [-44, -6]]), spine, 2.4),
    ...[[-34, -40], [-18, -56], [2, -60], [-24, -24], [-6, -38], [10, -44]].map(([x, y]) => line(`M${x} ${y}l-7 -11`, mix(spine, 'honey', 0.45), 3.4)),
    paper(blob([[16, -52], [36, -50], [54, -32], [68, -24], [60, -14], [36, -6], [16, -10], [8, -30]]), face, 1.4),
    paper(disc(18, -50, 9, 3), mix(face, 'plum', 0.3), 0.8),
    flat(disc(67, -23, 5.6, 2), INK),
    ...(happy ? smile(41, -32, 6) : dot(41, -31, 5)),
    line('M46 -15Q52 -12 57 -17', mix(face, 'plum', 0.7), 2.6),
    ...(happy ? placed([line('M0 0Q14 -10 20 -22', mix(face, 'plum', 0.25), 8)], 18, -20) : [line('M12 -14Q20 -8 28 -12', mix(face, 'plum', 0.25), 7)]),
  ]
}

/** Up to his middle in earth. 110 wide, 100 tall. */
export function mole(happy = false): Art {
  const coat = mix('night', 'plum', 0.55)
  const pink = mix('berry', 'snow', 0.55)
  return [
    paper(blob([[-46, 2], [-44, -52], [-24, -88], [10, -94], [38, -76], [48, -40], [48, 2]]), coat, 2.6),
    flat(blob([[-16, 2], [-14, -28], [10, -40], [34, -28], [36, 2]]), mix(coat, 'snow', 0.16)),
    paper(blob([[8, -68], [38, -72], [60, -58], [40, -46], [14, -46]]), mix(coat, 'snow', 0.14), 1),
    flat(disc(60, -60, 8.5, 2), pink),
    ...(happy ? smile(18, -74, 6) : shut(18, -73, 6)),
    // Little round spectacles.
    line(disc(18, -74, 13, 2, 0.01), palette.honey, 3.4),
    line('M5 -76L-14 -82', palette.honey, 3.4),
    ...placed([paper(blob([[-10, -8], [8, -12], [24, -6], [20, 8], [2, 10], [-12, 6]]), pink, 1), line('M10 -8L22 -12M14 0L28 0M10 7L22 10', pink, 5)], happy ? 44 : 32, happy ? -64 : -22, { turn: happy ? -50 : 0 }),
    ...placed([paper(blob([[-10, -8], [8, -12], [24, -6], [20, 8], [2, 10], [-12, 6]]), pink, 1), line('M10 -8L22 -12M14 0L28 0M10 7L22 10', pink, 5)], happy ? -40 : -30, happy ? -62 : -20, { scaleX: -1, turn: happy ? 50 : 0 }),
    paper(blob([[-92, 10], [-70, -12], [-30, -8], [0, -18], [36, -8], [74, -14], [94, 10], [0, 20]]), mix('ginger', 'plum', 0.6), 1.6),
  ]
}

/** A wood pigeon, big enough to ride. Sitting, or flying with wings up (1) or down (2). 230 long. */
export function pigeon(wings: 0 | 1 | 2): Art {
  const grey = mix('dusk', 'haze', 0.6)
  const dark = mix('dusk', 'night', 0.28)
  const breast = mix(mix('plum', 'berry', 0.4), 'snow', 0.45)
  const y = wings ? -34 : 0
  const wing =
    wings === 0
      ? [paper(blob([[34, -92], [-6, -98], [-54, -78], [-112, -44], [-60, -40], [2, -46], [32, -64]]), dark, 2), line('M20 -78Q-30 -76 -84 -50M10 -62Q-26 -60 -56 -48', mix(dark, 'snow', 0.35), 4)]
      : wings === 1
        ? [paper(blob([[34, -84], [10, -150], [-36, -204], [-96, -226], [-84, -186], [-96, -172], [-70, -150], [-74, -132], [-36, -104], [-10, -76]]), dark, 2.4), line('M14 -96Q-20 -160 -74 -200M4 -86Q-24 -126 -66 -154', mix(dark, 'snow', 0.35), 4)]
        : [paper(blob([[34, -84], [22, -36], [-10, 16], [-56, 46], [-52, 16], [-68, 8], [-52, -12], [-62, -28], [-34, -56], [-6, -80]]), dark, 2.4), line('M14 -70Q-4 -14 -40 20M2 -66Q-16 -30 -46 -8', mix(dark, 'snow', 0.35), 4)]
  return placed(
    [
      ...(wings ? [] : [line('M4 -22L6 0M6 0L20 3M26 -22L28 0M28 0L42 3', mix('berry', 'ginger', 0.4), 6)]),
      paper(cut([[-78, -58], [-162, -44], [-168, -18], [-76, -32]], 4, 0.04), dark, 2),
      flat(cut([[-150, -44], [-162, -43], [-168, -18], [-154, -20]], 4), mix(dark, 'night', 0.5)),
      paper(blob([[-92, -48], [-50, -88], [14, -104], [56, -112], [76, -78], [62, -38], [18, -18], [-44, -24]]), grey, 3),
      flat(blob([[40, -108], [62, -104], [76, -74], [62, -38], [30, -22], [16, -46], [24, -84]]), breast),
      paper(blob([[34, -118], [42, -146], [68, -154], [90, -138], [92, -112], [74, -92], [44, -94]]), grey, 1.4),
      paper(blob([[36, -104], [58, -100], [66, -88], [46, -84], [32, -92]]), palette.snow, 0.6),
      paper(cut([[88, -136], [116, -122], [88, -116]], 2, 0.05), palette.honey, 1),
      ...dot(74, -130, 6.4),
      ...wing,
    ],
    0, y,
  )
}

/** A small round chick. 62 tall. */
export function chick(happy = false): Art {
  const down = mix('honey', 'snow', 0.45)
  return [
    line('M-8 -8L-9 1M8 -8L9 1', mix('berry', 'ginger', 0.4), 4),
    line('M-4 -58Q-8 -68 -2 -72M2 -58Q6 -68 12 -68', down, 4),
    paper(blob([[-28, -28], [-20, -52], [4, -60], [26, -46], [29, -22], [14, -5], [-14, -5]]), down, 1.8),
    paper(blob([[-24, -34], [-4, -34], [-2, -20], [-20, -14], [-32, -20]]), mix(down, 'ginger', 0.25), 1),
    paper(happy ? 'M24 -46L42 -48L30 -40L40 -32L24 -34Z' : cut([[24, -44], [40, -38], [24, -32]], 2), mix('berry', 'honey', 0.5), 0.8),
    ...dot(13, -42, 5),
  ]
}

/** Long and quick. Bounding (0 gathered, 1 stretched) or sitting (2). 170 long, 150 tall. */
export function hare(pose: 0 | 1 | 2): Art {
  const coat = mix('ginger', 'haze', 0.42)
  const dark = mix(coat, 'plum', 0.45)
  const ear = (turn: number, back: boolean) => placed([paper('M-8 2Q-18 -38 -4 -76Q14 -44 9 4Z', back ? dark : coat, 1), flat('M-3 -4Q-9 -36 -2 -60Q8 -40 4 -2Z', back ? mix(dark, 'plum', 0.3) : mix('berry', CREAM, 0.6)), flat('M-8 -62Q-6 -72 -4 -76Q2 -70 4 -60Z', INK)], 0, 0, { turn })
  const face = (x: number, y: number, back: number): Art =>
    placed([...placed(ear(back - 8, true), 0, -22), paper(blob([[-24, -4], [-14, -28], [10, -30], [34, -10], [42, 2], [28, 14], [0, 18], [-20, 12]]), coat, 1.8), flat(blob([[14, 2], [38, -2], [40, 6], [26, 14], [8, 14]]), CREAM), ...placed(ear(back - 26, false), -8, -20), ...dot(12, -8, 6.4), flat(disc(41, -1, 4.4, 2), INK)], x, y)
  if (pose === 2) {
    return [
      paper(disc(-46, -16, 15, 3), CREAM, 1),
      line('M26 -40L30 -4', dark, 13),
      paper(blob([[-46, -22], [-30, -64], [2, -88], [28, -78], [34, -40], [18, -4], [-34, -2]]), coat, 2.6),
      flat(blob([[16, -78], [30, -66], [32, -40], [20, -14], [10, -40]]), CREAM),
      paper(blob([[-40, -20], [-18, -44], [8, -30], [10, -6], [-28, 0]]), mix(coat, 'plum', 0.12), 1),
      line('M-22 -2L20 -1M14 -44L20 -5', coat, 13),
      ...face(18, -102, 0),
    ]
  }
  const stretched = pose === 1
  return [
    paper(disc(stretched ? -76 : -56, stretched ? -62 : -58, 14, 3), CREAM, 1),
    line(stretched ? 'M-52 -46Q-84 -30 -108 -14M50 -44Q84 -34 108 -30' : 'M-30 -34Q-6 -14 26 -4M24 -40Q8 -18 -14 -6', dark, 13),
    paper(stretched ? blob([[-78, -58], [-40, -82], [20, -78], [62, -66], [58, -40], [10, -36], [-50, -32]]) : blob([[-60, -48], [-36, -88], [8, -96], [42, -74], [40, -42], [4, -28], [-40, -24]]), coat, 2.6),
    line(stretched ? 'M-56 -40Q-90 -18 -122 -22M46 -44Q88 -22 118 -10' : 'M-34 -30Q-2 -6 38 -6M20 -42Q0 -10 -26 -2', coat, 14),
    ...face(stretched ? 72 : 50, stretched ? -82 : -92, stretched ? -58 : -34),
  ]
}

export function dormouse(awake = false): Art {
  const coat = mix('ginger', 'honey', 0.55)
  return [
    paper(blob([[-54, -8], [-40, -40], [-4, -50], [30, -40], [44, -14], [30, 0], [-36, 0]]), coat, 2),
    line('M-44 -6Q-64 2 -30 4Q10 8 40 2', mix(coat, 'plum', 0.22), 11),
    paper(disc(8, awake ? -58 : -46, 11, 3), mix(coat, 'plum', 0.2), 1),
    paper(blob([[2, awake ? -44 : -30], [16, awake ? -60 : -46], [40, awake ? -56 : -42], [56, awake ? -36 : -20], [38, awake ? -22 : -6], [10, awake ? -24 : -8]]), mix(coat, 'snow', 0.12), 1.4),
    paper(disc(24, awake ? -60 : -46, 11, 4), coat, 1),
    flat(disc(56, awake ? -36 : -20, 4.4, 2), INK),
    ...(awake ? dot(38, -42, 5.4) : shut(38, -25, 6)),
  ]
}

export function frog(singing = false): Art {
  const skin = mix('moss', 'pine', 0.35)
  return [
    line('M-34 -10Q-58 -34 -30 -34M34 -10Q58 -34 30 -34', mix(skin, 'pine', 0.4), 13),
    paper(blob([[-44, -14], [-38, -40], [0, -50], [38, -40], [44, -14], [24, 0], [-24, 0]]), skin, 2.2),
    ...(singing ? [paper(blob([[-26, -18], [0, -30], [26, -18], [24, 6], [0, 14], [-24, 6]]), mix('honey', 'snow', 0.5), 1.4)] : [flat(blob([[-26, -14], [0, -20], [26, -14], [16, -1], [-16, -1]]), mix('honey', 'snow', 0.5))]),
    paper(disc(-22, -50, 14, 3), skin, 1.2),
    paper(disc(22, -50, 14, 4), skin, 1.2),
    ...(singing ? [...smile(-22, -51, 7), ...smile(22, -51, 7)] : [...dot(-21, -51, 7), ...dot(22, -51, 7)]),
    line('M-22 -31Q0 -22 22 -31', mix(skin, 'night', 0.5), 3.4),
    line('M-30 0L-44 2M30 0L44 2', mix(skin, 'pine', 0.4), 8),
  ]
}

export function glowworm(lit = false): Art {
  return [
    light(0, -4, lit ? 210 : 90, lit ? 1.7 : 0.9),
    line('M0 -60Q4 -34 0 -14', mix('moss', 'pine', 0.6), 4),
    paper(blob([[-10, -14], [0, -20], [10, -14], [12, 4], [0, 12], [-12, 4]]), lit ? shade.lamplight : palette.honey, 1),
    line('M-10 -5L10 -5M-10 2L10 2', mix('honey', 'ginger', 0.6), 2.4),
    paper(disc(0, -22, 9, 2), mix('ginger', 'plum', 0.55), 0.8),
    ...(lit ? smile(1, -22, 4) : []),
  ]
}

export function owlet(awake = false): Art {
  const down = mix('haze', 'snow', 0.45)
  const wing = mix('plum', 'haze', 0.5)
  return [
    line('M-12 -4L-14 4M12 -4L14 4', palette.honey, 6),
    paper(blob([[-38, -30], [-36, -70], [-26, -92], [0, -86], [26, -92], [36, -70], [38, -30], [20, -4], [-20, -4]]), down, 2.4),
    ...[[-10, -30], [8, -32], [-2, -20], [16, -20], [-18, -20]].map(([x, y]) => line(`M${x} ${y}q4 5 8 0`, wing, 3.4)),
    paper(blob([[-38, -56], [-28, -52], [-24, -26], [-34, -10], [-42, -28]]), wing, 1),
    paper(blob([[38, -56], [28, -52], [24, -26], [34, -10], [42, -28]]), wing, 1),
    flat(disc(-14, -62, 16, 3), palette.snow),
    flat(disc(14, -62, 16, 4), palette.snow),
    ...(awake ? [...dot(-13, -62, 9.5), ...dot(14, -62, 9.5)] : [...shut(-13, -63, 8), ...shut(14, -63, 8)]),
    paper(cut([[-5, -56], [5, -56], [0, -44]], 2), palette.honey, 0.8),
  ]
}

export function ladybird(open = false): Art {
  return [
    line('M18 -20Q30 -34 38 -34M22 -14Q36 -22 44 -18', INK, 3),
    line('M-12 -4L-16 3M2 -4L2 4M14 -4L20 3', INK, 4),
    flat(disc(20, -13, 11, 3), INK),
    ...(open ? [flat(blob([[-6, -20], [-44, -44], [-58, -30], [-30, -10]]), palette.haze, 0.85)] : []),
    ...placed([paper('M-28 0Q-26 -32 0 -33Q22 -30 22 0Z', palette.berry, 1.4), flat(disc(-12, -12, 5, 2), INK), flat(disc(2, -22, 5, 3), INK), flat(disc(8, -8, 4.4, 2), INK)], 0, -2, { turn: open ? 24 : 0 }),
  ]
}

export function duck(open = false): Art {
  const drake = mix('pine', 'dusk', 0.25)
  return [
    paper(blob([[-60, -20], [-72, -40], [-40, -32], [8, -36], [42, -26], [40, 0], [6, 12], [-44, 8]]), mix('haze', 'snow', 0.35), 2.2),
    paper(blob([[-46, -24], [-6, -30], [20, -16], [2, -2], [-36, -2]]), mix('ginger', 'plum', 0.45), 1.2),
    paper(blob([[18, -26], [20, -56], [34, -74], [54, -68], [58, -48], [46, -36], [44, -20]]), drake, 1.8),
    line('M20 -30Q32 -24 46 -29', palette.snow, 5),
    paper(open ? 'M54 -60Q72 -70 82 -66L58 -52L80 -46Q66 -42 54 -48Z' : blob([[54, -58], [72, -54], [80, -48], [66, -46], [54, -48]]), palette.honey, 0.8),
    ...dot(44, -59, 4.6),
  ]
}

export function moth(open = false): Art {
  const wing = mix('snow', 'honey', 0.3)
  return [
    ...[-1, 1].map((side) => placed([paper(blob([[4, 0], [18, -30], [50, -36], [46, -8], [36, 18], [14, 20]]), wing, 1.4), flat(disc(32, -14, 7, 3), mix('plum', 'berry', 0.3)), flat(disc(26, 8, 4.5, 3), palette.honey)], 0, 0, { scaleX: side * (open ? 1 : 0.62), scaleY: 1 })).flat(),
    line('M0 -14L0 16', mix('ginger', 'plum', 0.6), 9),
    line('M-2 -16Q-8 -28 -14 -30M2 -16Q8 -28 14 -30', mix('ginger', 'plum', 0.6), 2.4),
  ]
}

/** A conker, centred. The pale patch shows it rolling. */
export function conker(): Art {
  const skin = mix('ginger', 'plum', 0.52)
  return [
    paper(disc(0, 0, 34, 6, 0.03), skin, 2),
    flat(blob([[6, -27], [24, -16], [27, 4], [14, 2], [2, -12]]), mix('honey', 'snow', 0.5)),
    line('M-22 -10Q-16 -24 -4 -26', mix(skin, 'snow', 0.45), 5, 0.8),
    line('M-20 12Q-6 26 12 22', mix(skin, 'night', 0.35), 4, 0.7),
  ]
}

/** What someone is thinking of, in a paper bubble above and to the right of 0,0. */
export function thought(of: Art): Art {
  return [
    paper(disc(4, -8, 7, 3), palette.snow, 1),
    paper(disc(18, -26, 11, 4), palette.snow, 1.2),
    paper(blob([[2, -78], [16, -116], [58, -132], [104, -118], [120, -80], [102, -46], [58, -34], [18, -46]]), palette.snow, 2.6),
    ...placed(of, 60, -82, { scale: 0.95 }),
  ]
}
