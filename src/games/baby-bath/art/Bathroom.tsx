import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { PAINTS, Room } from '../../../worlds/baby-house/shared/Room.tsx'
import { Foam } from '../../../worlds/baby-house/shared/props.tsx'
import type { Shape } from '../logic.ts'

export const TUB = { x: 640, rim: 640 } as const
export const BABY = { x: 640, y: 792, scale: 1.2 } as const
export const TAP = { x: 1006, y: 520 } as const
export const SHELF = { x: [1180, 1340, 1500], y: 640 } as const
const enamel = mix('snow', '#ffffff', 0.35)
const metal = mix('honey', 'ginger', 0.35)

export const Bathroom = memo(function Bathroom() {
  return (
    <Room paint={PAINTS.bath} floor={842}>
      {/* A round window with the moon coming up. */}
      <Paper d={disc(640, 206, 118, 3, 0.008)} fill={palette.snow} lift={4} />
      <path d={disc(640, 206, 98, 4, 0.008)} fill={mix('dusk', 'haze', 0.2)} />
      <path d={disc(676, 172, 26, 5, 0.02)} fill={mix('snow', 'honey', 0.25)} />
      <path d={blob([[548, 236], [600, 212], [660, 232], [724, 214], [732, 240], [690, 286], [640, 303], [590, 288]])} fill={mix('moss', 'pine', 0.3)} />
      <path d={slab(636, 108, 8, 196, 3) + slab(542, 202, 196, 8, 4)} fill={palette.snow} />
      {/* The mat Pip stands beside, and a stool. */}
      <Paper d={slab(96, 654, 200, 26, 3, 0.006)} fill={shade.woodLight} lift={4} />
      <Paper d={cut([[122, 680], [146, 680], [134, 884], [108, 884]], 3)} fill={shade.wood} lift={2} />
      <Paper d={cut([[246, 680], [270, 680], [284, 884], [258, 884]], 4)} fill={shade.wood} lift={2} />
      <Paper d={blob([[250, 936], [640, 902], [1030, 936], [980, 988], [640, 1002], [300, 988]])} fill={mix('berry', 'snow', 0.5)} lift={3} />
      {/* The shelf by the bath, with pegs over it. */}
      <Paper d={slab(1100, 306, 480, 20, 3, 0.003)} fill={shade.woodLight} lift={3} />
      {SHELF.x.map((x) => (
        <Paper key={x} d={disc(x, 316, 13, 4)} fill={shade.woodDark} lift={2} />
      ))}
      <Paper d={slab(1090, 722, 500, 24, 4, 0.003)} fill={shade.woodLight} lift={4} />
      {[1130, 1530].map((x) => (
        <Paper key={x} d={cut([[x, 746], [x + 22, 746], [x + 22, 762], [x + 5, 790]], 3)} fill={shade.woodDark} lift={1.5} />
      ))}
      {/* The far side of the bath. */}
      <Paper d={blob([[TUB.x - 386, TUB.rim], [TUB.x - 330, TUB.rim - 34], [TUB.x, TUB.rim - 44], [TUB.x + 330, TUB.rim - 34], [TUB.x + 386, TUB.rim], [TUB.x + 330, TUB.rim + 60], [TUB.x - 330, TUB.rim + 60]])} fill={enamel} lift={4} />
      <path d={blob([[TUB.x - 356, TUB.rim + 4], [TUB.x - 310, TUB.rim - 18], [TUB.x, TUB.rim - 26], [TUB.x + 310, TUB.rim - 18], [TUB.x + 356, TUB.rim + 4], [TUB.x + 300, TUB.rim + 60], [TUB.x - 300, TUB.rim + 60]])} fill={mix('haze', 'dusk', 0.2)} />
    </Room>
  )
})

/** Brass, with a big round handle. */
export const Faucet = memo(function Faucet() {
  return (
    <g>
      <Paper d={slab(-14, -10, 32, 126, 3)} fill={metal} lift={3} />
      <Paper d="M14 -20C14 -44 -8 -58 -40 -58L-74 -58Q-92 -58 -92 -40L-92 -10L-62 -10L-62 -26L-40 -26Q-18 -26 -18 -4L18 -4Z" fill={metal} lift={3} />
      <Paper d={slab(-6, -92, 14, 40, 4)} fill={mix(metal, 'plum', 0.25)} lift={1.5} />
      <Paper d={blob([[-44, -96], [-30, -114], [0, -108], [30, -114], [44, -96], [30, -80], [0, -86], [-30, -80]])} fill={palette.berry} lift={3} />
    </g>
  )
})

/** Water, rising to `level` 0 to 1 behind the near side of the bath. */
export function Water({ level, foam }: { level: number; foam: readonly number[] }) {
  const { x, rim } = TUB
  return (
    <g>
      <g className="bath-water" style={{ transform: `translate(0px, ${(1 - level) * 90}px)`, opacity: level > 0 ? 1 : 0 }}>
        <path d={blob([[x - 338, rim + 24], [x - 240, rim + 6], [x - 120, rim + 16], [x, rim + 6], [x + 120, rim + 16], [x + 240, rim + 6], [x + 338, rim + 24], [x + 300, rim + 130], [x - 300, rim + 130]])} fill={mix('dusk', 'haze', 0.35)} opacity={0.92} />
      </g>
      {foam.map((bottle, i) => (
        <g key={i} className="arrive">
          <Foam bubbles={BEDS[i] ?? []} lift={1.5} />
          <path d={(BEDS[i] ?? []).filter((_, n) => n % 3 === 1).map(([bx, by, r], n) => disc(bx, by, r * 0.55, n + 2)).join('')} fill={BOTTLES[bottle % 3]} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}
const bed = (from: number, to: number, y: number, count: number, r: number) => Array.from({ length: count }, (_, i) => [from + ((to - from) * i) / (count - 1), y - ((i * 7) % 5) * 5, r + ((i * 5) % 4) * 6] as const)
const BEDS = [bed(340, 560, 642, 6, 34), bed(720, 946, 642, 6, 34), bed(520, 780, 662, 7, 32)]
export const BOTTLES = [mix('berry', 'snow', 0.35), mix('honey', 'snow', 0.12), mix('moss', 'haze', 0.3)]

/** The near side of the bath, on two gold feet. */
export const TubFront = memo(function TubFront() {
  const { x, rim } = TUB
  return (
    <g>
      {[-1, 1].map((side) => (
        <Paper key={side} d={blob([[x + side * 210, 862], [x + side * 262, 850], [x + side * 286, 900], [x + side * 312, 932], [x + side * 262, 938], [x + side * 230, 906]])} fill={metal} lift={3} />
      ))}
      <Paper d={blob([[x - 372, rim + 34], [x - 200, rim + 50], [x, rim + 54], [x + 200, rim + 50], [x + 372, rim + 34], [x + 346, rim + 150], [x + 250, rim + 240], [x, rim + 256], [x - 250, rim + 240], [x - 346, rim + 150]])} fill={enamel} lift={6} />
      <path d={`M${x - 306} ${rim + 126}Q${x - 280} ${rim + 190} ${x - 216} ${rim + 214}`} fill="none" stroke="#ffffff" strokeWidth={13} strokeLinecap="round" />
      <Paper d={blob([[x - 398, rim + 22], [x - 384, rim + 8], [x - 200, rim + 30], [x, rim + 34], [x + 200, rim + 30], [x + 384, rim + 8], [x + 398, rim + 22], [x + 380, rim + 42], [x + 200, rim + 60], [x, rim + 64], [x - 200, rim + 60], [x - 380, rim + 42]])} fill={enamel} lift={3} />
    </g>
  )
})

/** Three bottles that differ in shape as well as colour. */
export const Bottle = memo(function Bottle({ kind }: { kind: number }) {
  const tone = BOTTLES[kind % 3] ?? palette.honey
  const body = [
    blob([[-40, -30], [0, -44], [40, -30], [48, 30], [34, 70], [-34, 70], [-48, 30]]),
    slab(-38, -40, 76, 112, 3, 0.02),
    blob([[-16, -44], [16, -44], [22, -14], [54, 30], [44, 68], [0, 74], [-44, 68], [-54, 30], [-22, -14]]),
  ][kind % 3] as string
  return (
    <g>
      <Paper d={slab(-15, -78, 30, 40, 4)} fill={mix(tone, 'plum', 0.45)} lift={2} />
      <Paper d={body} fill={tone} lift={3} />
      <Paper d={blob([[-26, 2], [0, -6], [26, 2], [26, 40], [0, 48], [-26, 40]])} fill={palette.snow} lift={1} />
      <path d={[disc(-7, 22, 9, 1) + disc(9, 14, 6, 2) + disc(8, 30, 5, 3), 'M0 2L6 16L20 18L10 28L13 42L0 35L-13 42L-10 28L-20 18L-6 16Z', 'M0 4Q18 24 10 34Q0 44 -10 34Q-18 24 0 4Z'][kind % 3]} fill={mix(tone, 'plum', 0.25)} />
    </g>
  )
})

export const Sponge = memo(function Sponge() {
  const tone = mix('honey', 'snow', 0.18)
  return (
    <g>
      <Paper d={blob([[-66, -30], [-30, -42], [20, -38], [62, -42], [72, -4], [64, 36], [20, 42], [-24, 38], [-64, 40], [-74, 4]])} fill={tone} lift={4} />
      <path d={[[-44, -14, 8], [-16, -22, 5], [14, -8, 9], [42, -20, 6], [-28, 14, 6], [2, 20, 7], [34, 14, 5], [54, 6, 4], [-54, 18, 4]].map(([x = 0, y = 0, r = 5], i) => disc(x, y, r, i + 1, 0.1)).join('')} fill={mix(tone, 'ginger', 0.4)} />
    </g>
  )
})

export const Jug = memo(function Jug() {
  const tone = mix('dusk', 'haze', 0.2)
  return (
    <g>
      <path d="M44 -30Q92 -34 86 10Q80 46 40 40" fill="none" stroke={tone} strokeWidth={16} strokeLinecap="round" />
      <Paper d={blob([[-72, -58], [-44, -50], [0, -52], [48, -54], [50, 0], [42, 58], [0, 64], [-42, 58], [-50, 0], [-56, -30]])} fill={tone} lift={4} />
      <path d={blob([[-52, -46], [0, -38], [46, -46], [0, -54]])} fill={mix('haze', 'snow', 0.4)} />
      <path d="M-46 8Q0 20 48 8L47 22Q0 34 -45 22Z" fill={palette.snow} />
    </g>
  )
})

type Bubbles = readonly (readonly [number, number, number])[]
const CROWN: Bubbles = [[-92, -352, 30], [92, -352, 30], [-54, -388, 36], [54, -388, 36], [0, -398, 42]]
/** Foam on the baby's head, in the baby's coordinates. */
export const FOAMS: Record<Shape, Bubbles> = {
  tower: [...CROWN, [-26, -436, 38], [28, -438, 36], [0, -474, 34], [8, -512, 27], [-2, -542, 20], [8, -564, 13]],
  horns: [...CROWN, [-88, -404, 32], [-112, -436, 25], [-122, -466, 18], [-118, -490, 12], [88, -404, 32], [112, -436, 25], [122, -466, 18], [118, -490, 12]],
  mohawk: [...CROWN, [0, -442, 36], [-14, -480, 33], [14, -484, 30], [0, -520, 25], [-30, -452, 24], [30, -452, 24]],
  beard: [[-104, -236, 25], [104, -236, 25], [-84, -200, 31], [84, -200, 31], [-48, -178, 34], [48, -178, 34], [0, -166, 38], [-22, -132, 29], [24, -134, 27], [2, -102, 21], [-34, -243, 14], [34, -243, 14], [-54, -240, 11], [54, -240, 11]],
  cloud: [[-138, -300, 34], [138, -300, 34], [-128, -354, 42], [128, -354, 42], [-88, -404, 46], [88, -404, 46], [-34, -432, 48], [36, -434, 48], [0, -388, 40], [-60, -374, 32], [60, -374, 32]],
  ears: [...CROWN, [-102, -422, 40], [102, -422, 40], [-102, -422, 22], [102, -422, 22]],
}
