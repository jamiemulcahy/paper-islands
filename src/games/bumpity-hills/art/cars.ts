/** Cars, side on, facing right. Wheels touch 0,0's line at WHEELS; about 210 long. */
import { blob, cut, disc, random, scallop, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, line, paper, placed, type Art } from '../../../art/sheets.ts'
import { driverArt, type DriverName, type Face } from './drivers.ts'

export const CAR_KINDS = ['roadster', 'strawberry', 'teacup', 'boot', 'ladybird', 'rocket'] as const
export type CarKind = (typeof CAR_KINDS)[number]
export type AnyCar = CarKind | 'carrot' | 'log' | 'bathtub'

/** Touch a car again and it's the next one of these. */
export const PAINTS = [palette.berry, mix('dusk', 'haze', 0.22), mix('honey', 'ginger', 0.12), mix('pine', 'moss', 0.62), mix(mix('plum', 'berry', 0.3), 'snow', 0.34)] as const
/** What each is painted at first, so the row of them is a bright one. */
export const FIRST_PAINT: Record<CarKind, number> = { roadster: 1, strawberry: 0, teacup: 3, boot: 2, ladybird: 0, rocket: 4 }

interface Shape {
  /** Behind the driver, and in front. */
  back(paint: string): Art
  front(paint: string): Art
  /** Where the driver's neck is. */
  seat: readonly [number, number]
  wheels: readonly [number, number]
  /** Middle of each wheel above the road. */
  r: number
}

const lamp = (x: number, y: number, r = 11): Art => [paper(disc(x, y, r, 3, 0.03), mix('honey', 'snow', 0.5), 1.4), line(disc(x, y, r, 3, 0.03), shade.woodDark, 3)]
const chassis = (from: number, to: number, colour: string = shade.woodDark): Art => [paper(slab(from, -38, to - from, 17, 4), colour, 2)]
/** A curve over each wheel. */
const arches = (wheels: readonly [number, number], colour: string, r = 27): Art => wheels.map((x) => paper(`M${x - r - 10} -24A${r + 10} ${r + 10} 0 0 1 ${x + r + 10} -24L${x + r} -24A${r} ${r} 0 0 0 ${x - r} -24Z`, colour, 1.6))

const SHAPES: Record<AnyCar, Shape> = {
  roadster: {
    seat: [-22, -76],
    wheels: [-62, 66],
    r: 28,
    back: (c) => [paper(blob([[-66, -52], [-70, -92], [-54, -104], [-44, -88], [-42, -50]]), mix(c, 'plum', 0.3), 2)],
    front: (c) => [
      line('M20 -78L30 -112', shade.woodDark, 5),
      flat(cut([[24, -80], [33, -112], [40, -110], [34, -78]], 3), mix('haze', 'snow', 0.5), 0.8),
      paper(blob([[-112, -40], [-108, -66], [-84, -78], [-40, -72], [10, -76], [60, -74], [100, -62], [112, -42], [104, -26], [-104, -26]]), c, 4),
      paper(blob([[-110, -46], [-60, -52], [40, -54], [110, -48], [110, -38], [30, -42], [-60, -40], [-110, -36]]), palette.snow, 0.8),
      line('M62 -72Q66 -60 64 -50M74 -70Q78 -60 76 -50', mix(c, 'plum', 0.45), 3.4),
      ...arches([-62, 66], mix(c, 'plum', 0.25)),
      ...lamp(106, -58),
    ],
  },
  strawberry: {
    seat: [-18, -84],
    wheels: [-56, 56],
    r: 27,
    back: (c) => [
      ...placed([paper('M0 0Q-40 -28 -52 -8Q-34 0 -50 16Q-24 16 -30 36Q-6 24 0 0Z', mix('pine', 'moss', 0.35), 2)], -86, -66, { scale: 1.1, turn: -14 }),
      line('M-94 -66Q-118 -72 -122 -92', mix('pine', 'moss', 0.2), 8),
      flat(blob([[-60, -70], [-52, -98], [18, -98], [24, -70]]), mix(c, 'plum', 0.45)),
    ],
    front: (c) => [
      paper(blob([[-100, -62], [-88, -92], [-54, -94], [-40, -82], [6, -82], [22, -94], [64, -80], [104, -50], [96, -32], [40, -22], [-50, -22], [-92, -34]]), c, 4),
      flat(blob([[-90, -72], [-80, -86], [-58, -88], [-66, -76]]), mix(c, 'snow', 0.4), 0.7),
      ...[[-74, -52], [-46, -64], [-20, -52], [8, -66], [36, -74], [34, -46], [62, -58], [80, -44], [-50, -38], [8, -36]].map(([x = 0, y = 0], i) => placed([flat('M0 -6Q5 1 0 6Q-5 1 0 -6Z', mix('honey', 'snow', 0.35))], x, y, { turn: 70 + (i % 3) * 14 })).flat(),
      ...placed([paper('M0 0L-34 -16L-26 2L-42 14L-18 18L-14 36L4 20Z', mix('pine', 'moss', 0.5), 2)], -84, -74, { turn: -10 }),
      ...arches([-56, 56], mix('pine', 'moss', 0.35)),
    ],
  },
  teacup: {
    seat: [-6, -98],
    wheels: [-54, 54],
    r: 25,
    back: (c) => [
      line('M-66 -92Q-118 -96 -112 -66Q-104 -44 -60 -50', mix(c, 'plum', 0.12), 13),
      line('M-68 -94Q-114 -96 -110 -68', mix(c, 'snow', 0.35), 4),
      paper(blob([[-76, -104], [0, -118], [76, -104], [0, -90]]), mix(c, 'plum', 0.45), 1),
    ],
    front: (c) => [
      paper(blob([[-110, -36], [0, -44], [110, -36], [74, -20], [-74, -20]]), mix(c, 'snow', 0.6), 3),
      paper('M-78 -104Q0 -88 78 -104Q80 -58 44 -34Q0 -26 -44 -34Q-80 -58 -78 -104Z', c, 4),
      line('M-77 -101Q0 -85 77 -101', palette.snow, 7),
      ...[[-44, -66], [0, -58], [44, -66]].flatMap(([x = 0, y = 0], k) => [
        ...[0, 1, 2, 3, 4].map((i) => flat(disc(x + Math.cos(i * 1.257 + k) * 8, y + Math.sin(i * 1.257 + k) * 8, 6, i + 1, 0.05), palette.snow)),
        flat(disc(x, y, 5, 3, 0.05), palette.honey),
      ]),
    ],
  },
  boot: {
    seat: [-46, -118],
    wheels: [-54, 62],
    r: 27,
    back: (c) => [paper(blob([[-88, -120], [-46, -130], [-4, -120], [-46, -108]]), mix(c, 'plum', 0.5), 1)],
    front: (c) => [
      paper(blob([[-88, -122], [-46, -112], [-4, -122], [0, -86], [22, -72], [70, -72], [106, -54], [110, -34], [100, -24], [-86, -24], [-92, -60]]), c, 4),
      paper(blob([[-90, -124], [-46, -113], [-2, -124], [-1, -106], [-46, -96], [-90, -106]]), mix(c, 'snow', 0.62), 1.4),
      paper(slab(-92, -36, 204, 16, 5), mix(c, 'plum', 0.5), 1.4),
      flat(blob([[60, -64], [84, -58], [96, -46], [80, -50]]), mix(c, 'snow', 0.5), 0.8),
      ...[[-60, -72], [-26, -58], [16, -52], [52, -48]].map(([x = 0, y = 0], i) => flat(disc(x, y, 8, i + 2, 0.06), mix(c, 'snow', 0.72))),
    ],
  },
  ladybird: {
    seat: [-14, -96],
    wheels: [-56, 58],
    r: 26,
    back: (c) => [flat(blob([[-46, -84], [-36, -112], [16, -112], [26, -84]]), mix(c, 'night', 0.5))],
    front: (c) => {
      const ink = mix('night', 'plum', 0.35)
      return [
        line('M88 -78Q92 -108 108 -114M98 -74Q112 -98 128 -98', ink, 5),
        paper(disc(108, -115, 7, 2, 0.05), ink, 1),
        paper(disc(129, -98, 7, 3, 0.05), ink, 1),
        paper(blob([[60, -36], [58, -70], [84, -84], [112, -74], [120, -50], [108, -28], [80, -24]]), ink, 3),
        flat(disc(98, -58, 10, 3, 0.02), palette.snow),
        flat(disc(101, -57, 5, 3, 0.02), palette.night),
        line('M88 -40Q100 -33 110 -42', mix('berry', 'snow', 0.4), 4),
        paper('M-106 -24Q-112 -92 -44 -100Q-14 -88 22 -102Q76 -92 80 -24Z', c, 4),
        line('M-96 -60Q-14 -44 78 -58', mix(c, 'night', 0.6), 4),
        ...[[-78, -72, 11], [-44, -82, 10], [38, -84, 11], [60, -66, 8], [-66, -40, 12], [-20, -38, 12], [30, -40, 12]].map(([x = 0, y = 0, r = 9], i) => flat(disc(x, y, r, i + 1, 0.06), ink)),
      ]
    },
  },
  rocket: {
    seat: [-24, -88],
    wheels: [-50, 50],
    r: 25,
    back: (c) => [
      paper('M-84 -54L-124 -104Q-86 -102 -56 -74Z', mix(c, 'plum', 0.3), 2),
      flat(blob([[-62, -80], [-54, -104], [10, -104], [18, -80]]), mix(c, 'plum', 0.5)),
    ],
    front: (c) => [
      paper(cut([[-120, -72], [-94, -68], [-94, -36], [-120, -32]], 3), shade.woodDark, 2),
      paper(blob([[-100, -68], [-60, -84], [-20, -84], [30, -90], [78, -74], [112, -52], [80, -30], [20, -22], [-60, -22], [-100, -36]]), mix(c, 'snow', 0.72), 4),
      paper(blob([[58, -83], [90, -68], [114, -52], [84, -33], [56, -26], [66, -54]]), c, 1),
      flat(slab(-92, -71, 12, 38, 3), c),
      paper(disc(26, -58, 14, 3, 0.02), mix('dusk', 'haze', 0.4), 1),
      line(disc(26, -58, 14, 3, 0.02), c, 5),
      paper('M-70 -40L-122 -6Q-78 -4 -44 -30Z', c, 2.4),
    ],
  },
  carrot: {
    seat: [-34, -78],
    wheels: [-56, 48],
    r: 26,
    back: () => [
      ...[-34, -10, 14].flatMap((turn, i) => placed([paper('M0 0Q-22 -26 -54 -22Q-60 -8 -44 -2Q-20 8 0 0Z', mix('pine', 'moss', 0.25 + i * 0.2), 1.6)], -88, -58, { turn: -turn, scale: 1.05 })),
      flat(blob([[-72, -70], [-64, -92], [0, -92], [8, -68]]), mix('ginger', 'plum', 0.5)),
    ],
    front: () => {
      const orange = mix(mix('ginger', 'honey', 0.35), 'berry', 0.24)
      return [
        paper(blob([[-98, -58], [-84, -80], [-54, -78], [-20, -72], [30, -72], [80, -58], [128, -38], [80, -26], [0, -22], [-80, -26]]), orange, 4),
        line('M-70 -76Q-66 -66 -68 -56M-6 -72Q-2 -62 -4 -52M36 -70Q40 -60 38 -54M-34 -24Q-36 -34 -32 -42M66 -60Q70 -52 68 -46', mix(orange, 'plum', 0.4), 4),
      ]
    },
  },
  log: {
    seat: [-14, -82],
    wheels: [-52, 52],
    r: 27,
    back: () => [flat(blob([[-70, -70], [-62, -96], [28, -96], [34, -70]]), mix('ginger', 'night', 0.6))],
    front: () => [
      paper(blob([[-104, -74], [-60, -78], [-20, -74], [40, -76], [90, -76], [92, -30], [30, -26], [-50, -24], [-104, -28]]), shade.wood, 4),
      line('M-90 -62Q-40 -68 4 -60M-80 -44Q-20 -50 30 -42M20 -66L62 -66M44 -52L76 -54', shade.woodDark, 3.4),
      paper(disc(92, -53, 25, 4, 0.04), shade.woodLight, 2),
      line(disc(92, -53, 15, 3, 0.05), shade.wood, 3),
      line(disc(92, -53, 6, 2, 0.05), shade.wood, 3),
      ...placed([paper('M0 0Q10 -14 26 -10Q24 6 0 0Z', mix('moss', 'honey', 0.2), 1)], -86, -74, { turn: -30, scale: 1.3 }),
      ...placed([paper('M0 0Q10 -14 26 -10Q24 6 0 0Z', mix('moss', 'pine', 0.2), 1)], -88, -74, { turn: -110, scale: 1.1 }),
    ],
  },
  bathtub: {
    seat: [-20, -92],
    wheels: [-52, 52],
    r: 24,
    back: () => [
      line('M78 -88L78 -118Q78 -130 66 -130L56 -130', mix('honey', 'ginger', 0.35), 8),
      flat(blob([[-88, -84], [-60, -102], [60, -102], [88, -84]]), mix('haze', 'dusk', 0.4)),
    ],
    front: () => [
      paper(scallop(-56, -92, 26, 17, 7, 3), palette.snow, 1),
      paper(scallop(42, -92, 34, 19, 8, 5), palette.snow, 1),
      paper(scallop(14, -88, 24, 13, 7, 6), mix('snow', 'haze', 0.35), 1),
      paper('M-104 -88Q0 -78 104 -88Q100 -34 62 -24Q0 -18 -62 -24Q-100 -34 -104 -88Z', mix('snow', 'haze', 0.24), 4),
      line('M-103 -86Q0 -76 103 -86', mix('honey', 'ginger', 0.3), 8),
      ...[[-54, -56], [-14, -50], [28, -52], [64, -60]].map(([x = 0, y = 0], i) => flat(disc(x, y, 6, i + 1, 0.06), mix('dusk', 'haze', 0.35))),
    ],
  },
}

export const RIVAL_CAR = { hare: 'carrot', tortoise: 'log', duck: 'bathtub' } as const

export const carShape = (kind: AnyCar) => SHAPES[kind]

export function wheelArt(kind: AnyCar): Art {
  const { r } = SHAPES[kind]
  const hub = kind === 'teacup' || kind === 'bathtub' ? mix('honey', 'ginger', 0.25) : kind === 'log' ? shade.woodLight : mix('snow', 'haze', 0.3)
  const tyre = kind === 'log' ? shade.woodDark : mix('night', 'plum', 0.4)
  return [
    paper(disc(0, 0, r, 3, 0.012), tyre, 1.4),
    flat(disc(0, 0, r * 0.62, 5, 0.015), hub),
    line(`M0 ${-r * 0.5}V${r * 0.5}M${-r * 0.5} 0H${r * 0.5}`, tyre, 4.5),
    flat(disc(0, 0, r * 0.2, 2, 0.03), tyre),
  ]
}

/** A car and its driver without the wheels, which turn by themselves. */
export function carArt(kind: AnyCar, paint: string, who: DriverName, face: Face): Art {
  const { back, front, seat, wheels } = SHAPES[kind]
  return [...back(paint), ...placed(driverArt(who, face), seat[0], seat[1]), ...chassis(wheels[0] - 34, wheels[1] + 30), ...front(paint)]
}

/** The empty car, for the row of them on the map. */
export function parkedArt(kind: CarKind, paint: string, who?: Face): Art {
  const { back, front, seat, wheels, r } = SHAPES[kind]
  return [
    ...back(paint),
    ...(who ? placed(driverArt('kitten', who), seat[0], seat[1]) : []),
    ...chassis(wheels[0] - 34, wheels[1] + 30),
    ...front(paint),
    ...wheels.flatMap((x) => placed(wheelArt(kind), x, -r)),
  ]
}

/** Standing still, wheels and all. For photos and the map. */
export function wholeCar(kind: AnyCar, paint: string, who: DriverName, face: Face): Art {
  const { wheels, r } = SHAPES[kind]
  return [...carArt(kind, paint, who, face), ...wheels.flatMap((x) => placed(wheelArt(kind), x, -r))]
}

/** Splats, thrown over whatever car it is. */
export function splatArt(colour: string): Art {
  const next = random(9)
  const spots = [[-84, -52, 17], [-56, -34, 21], [-22, -60, 14], [6, -34, 20], [38, -62, 13], [62, -36, 19], [90, -50, 13], [-98, -38, 10], [24, -46, 9], [-36, -44, 8]]
  return [
    ...spots.map(([x = 0, y = 0, r = 10], i) => flat(scallop(x, y, r, r * 0.8, 7, i + 3), colour)),
    ...Array.from({ length: 12 }, (_, i) => flat(disc(-96 + next() * 196, -72 + next() * 48, 2.5 + next() * 3.5, i + 1, 0.1), colour)),
  ]
}


