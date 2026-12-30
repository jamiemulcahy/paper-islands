/** Hazel: a small red squirrel. Feet on 0,0, facing right, about 130 tall with her ears. */
import { blob, disc, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, line, paper, placed, type Art } from '../../../art/sheets.ts'

export const FUR = mix(mix('ginger', 'berry', 0.42), 'honey', 0.1)
const FUR_DARK = mix(FUR, 'plum', 0.42)
const FUR_LIGHT = mix(FUR, 'honey', 0.42)
const CREAM = mix('snow', 'honey', 0.16)
const SCARF = mix('dusk', 'night', 0.22)
const SCARF_DARK = mix('dusk', 'night', 0.6)

type Eye = 'open' | 'shut' | 'smile' | 'wide' | 'down'

export interface Pose {
  /** Whole body, degrees forwards. */
  lean: number
  /** Up is negative. */
  bob: number
  head: { x: number; y: number; turn: number }
  /** Where the paws are, from her feet line. [near, far] */
  feet: readonly [Limb, Limb]
  hands: readonly [Limb, Limb]
  eye: Eye
  /** Degrees the ears lie back. */
  ears: number
  /** Degrees the ends of the scarf lift: 0 hangs, 90 streams out behind. */
  scarf: number
  mouth?: boolean
  /** The near arm goes up behind her head instead of across her face. */
  reach?: boolean
}
interface Limb {
  x: number
  y: number
  turn?: number
}

const HEAD = blob([[-29, 0], [-26, -20], [-8, -34], [14, -32], [28, -18], [38, -3], [33, 10], [16, 20], [-8, 21], [-25, 14]])
const MUZZLE = blob([[4, 6], [17, -4], [33, -7], [39, 0], [33, 11], [16, 20], [2, 17]])
const EAR = 'M-9 4Q-16 -16 -9 -36Q-5 -29 -1 -38Q12 -20 11 2Q2 9 -9 4Z'
const EAR_IN = 'M-4 1Q-8 -12 -4 -24Q5 -13 5 0Q1 3 -4 1Z'
const BODY = blob([[-15, -70], [9, -71], [21, -54], [26, -32], [18, -10], [-6, -5], [-26, -14], [-29, -36], [-24, -56]])
const BELLY = blob([[8, -68], [20, -53], [24, -32], [16, -12], [3, -13], [-2, -34], [0, -54]])
const THIGH = blob([[-20, -34], [-2, -38], [12, -26], [10, -10], [-6, -3], [-22, -10]])
const FOOT = blob([[-11, -9], [4, -10], [18, -7], [21, 0], [4, 2], [-12, 1]])
const SCARF_BAND = blob([[-23, -76], [-2, -72], [20, -76], [24, -66], [8, -58], [-12, -58], [-26, -66]])
const SCARF_END = 'M-6 -4Q-9 18 -15 40Q-7 45 1 41Q6 20 7 -2Z'

const leg = (hip: XY, foot: Limb, dark: boolean): Art => {
  const colour = dark ? FUR_DARK : FUR
  const knee: XY = [(hip[0] + foot.x) / 2 + 9, (hip[1] + foot.y) / 2 - 2]
  return [
    line(`M${hip[0]} ${hip[1]}Q${knee[0]} ${knee[1]} ${foot.x - 2} ${foot.y - 7}`, colour, 15),
    ...placed([flat(FOOT, dark ? mix(FUR_DARK, 'plum', 0.2) : FUR_DARK)], foot.x, foot.y, { turn: foot.turn ?? 0 }),
  ]
}
const arm = (from: XY, hand: Limb, dark: boolean): Art => {
  const colour = dark ? FUR_DARK : mix(FUR, FUR_DARK, 0.28)
  const elbow: XY = [(from[0] + hand.x) / 2 - 3, (from[1] + hand.y) / 2 + 8]
  return [
    line(`M${from[0]} ${from[1]}Q${elbow[0]} ${elbow[1]} ${hand.x} ${hand.y}`, colour, 11.5),
    flat(disc(hand.x, hand.y, 7, 3), dark ? FUR_DARK : mix(FUR_DARK, FUR, 0.3)),
  ]
}

function eye(kind: Eye): Art {
  if (kind === 'shut' || kind === 'smile') return [line(kind === 'smile' ? 'M5 -5Q12 -15 19 -5' : 'M5 -9Q12 -1 19 -9', palette.night, 4.4)]
  const r = kind === 'wide' ? 8.6 : 7.4
  return [
    ...(kind === 'wide' ? [flat(disc(12, -7, 11.5, 2), CREAM)] : []),
    flat(disc(12, kind === 'down' ? -4 : -7, r, 2, 0.01), palette.night),
    flat(disc(14.4, kind === 'down' ? -6 : -10, 2.5, 2, 0.01), palette.snow),
  ]
}

function head(pose: Pose): Art {
  return [
    ...placed([paper(EAR, FUR_DARK, 1), flat(EAR_IN, mix(FUR_DARK, 'plum', 0.3))], 4, -27, { turn: 10 - pose.ears * 0.8, scale: 0.94 }),
    paper(HEAD, FUR, 1.6),
    flat(MUZZLE, CREAM),
    flat(disc(-1, 5, 6.5, 4), mix('berry', FUR, 0.4), 0.65),
    ...placed([paper(EAR, FUR, 1), flat(EAR_IN, mix(FUR_LIGHT, CREAM, 0.4))], -12, -25, { turn: -10 - pose.ears }),
    ...eye(pose.eye),
    flat(blob([[33, -9], [40, -8], [42, -3], [37, 0], [32, -4]]), mix('plum', 'night', 0.4)),
    ...(pose.mouth ? [flat(blob([[18, 6], [30, 4], [28, 13], [21, 14]]), mix('berry', 'plum', 0.5))] : [line('M22 9Q27 12 32 8', mix(CREAM, 'plum', 0.6), 2.4)]),
  ]
}

/** Everything but the tail, which moves by itself. */
export function hazel(pose: Pose): Art {
  const [near, far] = pose.feet
  const body = [
    ...placed([paper(SCARF_END, SCARF_DARK, 0.6), line('M-10 27L2 29', palette.honey, 4)], -14, -68, { turn: pose.scarf + 12, scale: 0.9 }),
    ...arm([8, -56], pose.hands[1], true),
    ...(pose.reach ? arm([-2, -56], pose.hands[0], false) : []),
    paper(BODY, FUR, 1.4),
    flat(BELLY, CREAM),
  ]
  const front = [
    paper(SCARF_BAND, SCARF, 1),
    ...placed([paper(SCARF_END, SCARF, 0.8), line('M-11 27L3 29', palette.honey, 4)], -13, -67, { turn: pose.scarf }),
  ]
  const upper = (art: Art) => placed(art, 0, pose.bob, { turn: pose.lean })
  return [
    ...leg([3, -20 + pose.bob], far, true),
    ...upper(body),
    ...leg([-8, -20 + pose.bob], near, false),
    ...placed([flat(THIGH, FUR)], 0, pose.bob, { turn: pose.lean }),
    ...upper(placed(head(pose), pose.head.x, pose.head.y, { turn: pose.head.turn })),
    ...upper(front),
    ...(pose.reach ? [] : upper(arm([-4, -54], pose.hands[0], false))),
  ]
}

const STAND: Pose = {
  lean: 0, bob: 0, head: { x: 4, y: -88, turn: 0 }, feet: [{ x: -8, y: 0 }, { x: 10, y: 0 }], hands: [{ x: 14, y: -38 }, { x: 26, y: -42 }], eye: 'open', ears: 0, scarf: 6,
}

/** How far through a stride, 0 to 1. */
function running(t: number): Pose {
  const a = t * Math.PI * 2
  const foot = (phase: number): Limb => {
    const [c, s] = [Math.cos(phase), Math.sin(phase)]
    return { x: c * 31 - 2, y: s > 0 ? -s * 27 : 0, turn: s > 0 ? 26 * s + 14 * -c : -10 * c }
  }
  const lift = Math.abs(Math.sin(a))
  return {
    lean: 13, bob: -3 - 8 * lift, head: { x: 8, y: -88 + 2 * lift, turn: -9 }, feet: [foot(a), foot(a + Math.PI)],
    hands: [{ x: 6 - Math.cos(a) * 21, y: -42 - 5 * Math.cos(a) }, { x: 14 + Math.cos(a) * 20, y: -44 + 5 * Math.cos(a) }],
    eye: 'open', ears: 24, scarf: 66 + 9 * Math.sin(a * 2),
  }
}

export const RUN_FRAMES = 8

const POSES = {
  idle: STAND,
  breathe: { ...STAND, bob: 1.6, head: { x: 4, y: -86, turn: 1 }, hands: [{ x: 15, y: -36 }, { x: 26, y: -40 }] },
  blink: { ...STAND, eye: 'shut' },
  /** Off the ground, reaching up. */
  up: { ...STAND, lean: 8, bob: -4, head: { x: 6, y: -91, turn: -14 }, feet: [{ x: -20, y: 2, turn: 40 }, { x: 14, y: -14, turn: 12 }], hands: [{ x: 26, y: -72 }, { x: 34, y: -78 }], ears: 34, scarf: 28, eye: 'open' },
  /** Coming down, looking where she'll land. */
  down: { ...STAND, lean: 4, head: { x: 7, y: -86, turn: 9 }, feet: [{ x: -14, y: -4, turn: 6 }, { x: 18, y: -8, turn: -8 }], hands: [{ x: -20, y: -72 }, { x: 34, y: -70 }], ears: -14, scarf: 132, eye: 'down' },
  land: { ...STAND, lean: 7, bob: 14, head: { x: 7, y: -80, turn: 5 }, feet: [{ x: -15, y: 0 }, { x: 18, y: 0 }], hands: [{ x: -14, y: -34 }, { x: 34, y: -34 }], ears: 20, scarf: 40 },
  /** Both paws up on the stalk of the leaf. */
  glide: { ...STAND, lean: -4, head: { x: 6, y: -86, turn: -7 }, feet: [{ x: -16, y: 0, turn: 24 }, { x: 12, y: -8, turn: 14 }], hands: [{ x: 12, y: -124 }, { x: 18, y: -118 }], ears: 12, scarf: 58, eye: 'open', mouth: true, reach: true },
  slide: { ...STAND, lean: -12, bob: 13, head: { x: 10, y: -84, turn: 10 }, feet: [{ x: 26, y: 0, turn: -14 }, { x: 38, y: -4, turn: -22 }], hands: [{ x: -28, y: -78 }, { x: 40, y: -76 }], ears: 34, scarf: 82, mouth: true },
  /** A bump: surprised, never hurt. */
  bump: { ...STAND, lean: -16, bob: -2, head: { x: 2, y: -87, turn: -8 }, feet: [{ x: 4, y: -5, turn: -24 }, { x: 24, y: -10, turn: -30 }], hands: [{ x: 30, y: -58 }, { x: 36, y: -66 }], ears: -20, scarf: -34, eye: 'wide', mouth: true },
  happy: { ...STAND, bob: -2, head: { x: 4, y: -89, turn: -10 }, hands: [{ x: -22, y: -92 }, { x: 36, y: -94 }], ears: -6, eye: 'smile', mouth: true },
  /** Looking down at what's in her paws. */
  plant: { ...STAND, lean: 20, bob: 11, head: { x: 10, y: -80, turn: 18 }, feet: [{ x: -14, y: 0 }, { x: 8, y: 0 }], hands: [{ x: 32, y: -30 }, { x: 38, y: -36 }], eye: 'down', scarf: 2 },
  /** Holding on to a friend's back. */
  ride: { ...STAND, lean: 10, bob: 12, head: { x: 8, y: -84, turn: -8 }, feet: [{ x: 6, y: 2, turn: 10 }, { x: 22, y: 2, turn: 10 }], hands: [{ x: 34, y: -24 }, { x: 40, y: -28 }], ears: 34, scarf: 84, mouth: true },
} satisfies Record<string, Pose>

export type PoseName = keyof typeof POSES
export const POSE_NAMES = Object.keys(POSES) as PoseName[]
export const poseArt = (name: PoseName): Art => hazel(POSES[name])
export const runArt = (frame: number): Art => hazel(running(frame / RUN_FRAMES))

/** Her tail as five joints from the root, and how thick it is at each. */
export const TAIL_WIDTHS = [9, 19, 27, 27, 17, 5] as const
/** Curled up behind her when she's still, streaming out when she runs, and up when she falls. */
export const TAILS = {
  curl: [[-18, -16], [-46, -18], [-66, -48], [-62, -86], [-40, -112], [-22, -104]],
  stream: [[-18, -20], [-46, -32], [-76, -50], [-108, -58], [-138, -50], [-158, -34]],
  rise: [[-18, -20], [-46, -34], [-62, -70], [-68, -110], [-64, -146], [-46, -168]],
  drop: [[-18, -18], [-44, -14], [-70, -4], [-92, 14], [-104, 38], [-102, 58]],
} satisfies Record<string, readonly XY[]>

/** The outline of a tail through these joints. `slim` below 1 gives the lighter stripe inside. */
export function tailOutline(joints: readonly XY[], slim = 1): XY[] {
  const [left, right]: [XY[], XY[]] = [[], []]
  joints.forEach(([x, y], i) => {
    const [ax, ay] = joints[Math.max(0, i - 1)] ?? [x, y]
    const [bx, by] = joints[Math.min(joints.length - 1, i + 1)] ?? [x, y]
    const long = Math.hypot(bx - ax, by - ay) || 1
    const w = (TAIL_WIDTHS[i] ?? 10) * slim
    left.push([x + ((by - ay) / long) * w, y - ((bx - ax) / long) * w])
    right.push([x - ((by - ay) / long) * w, y + ((bx - ax) / long) * w])
  })
  return [...left, ...right.reverse()]
}

export function tailArt(joints: readonly XY[]): Art {
  return [paper(blob(tailOutline(joints)), FUR_DARK, 1.6), flat(blob(tailOutline(joints, 0.55)), mix(FUR, FUR_DARK, 0.15))]
}
export const TAIL_COLOURS = { back: FUR_DARK, stripe: mix(FUR, FUR_DARK, 0.15), edge: mix(FUR_DARK, '#ffffff', 0.28) }

const LEAF = 'M0 8Q-10 -4 -26 -4Q-52 2 -84 -10Q-72 -22 -78 -36Q-58 -34 -50 -46Q-44 -62 -26 -60Q-14 -58 -10 -74Q-2 -64 0 -84Q2 -64 12 -74Q14 -58 28 -60Q46 -62 52 -46Q60 -34 80 -36Q74 -22 86 -10Q54 2 28 -4Q10 -4 0 8Z'

/** The leaf she floats under. Its stalk is held at 0,0. */
export const LEAF_ART: Art = placed(
  [
    line('M0 40Q3 18 0 2', shade.woodDark, 6),
    paper(LEAF, mix('honey', 'ginger', 0.2), 2.4),
    flat('M0 6Q-10 -4 -26 -4Q-52 2 -84 -10Q-60 -14 -44 -20Q-20 -24 0 -4Z', mix('honey', 'ginger', 0.42)),
    line('M0 4L0 -66M0 -6Q-24 -22 -62 -22M0 -6Q24 -22 64 -22M0 -20Q-14 -38 -28 -46M0 -20Q14 -38 30 -46', mix('ginger', 'berry', 0.35), 3.2),
  ],
  0, -34,
)

/** The whole of her, standing still: for the map. */
export const hazelStanding = (pose: PoseName = 'idle'): Art => [...tailArt(TAILS.curl), ...poseArt(pose)]
