import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { both, Cloth } from '../../../worlds/baby-house/shared/clothes.tsx'
import { NAPPIES } from '../../../worlds/baby-house/shared/Baby.tsx'
import { Bunting, PAINTS, Room } from '../../../worlds/baby-house/shared/Room.tsx'
import { Boat, Duck, Rattle } from '../../../worlds/baby-house/shared/props.tsx'
import type { Toy } from '../logic.ts'

export const BABY = { x: 640, y: 790, scale: 1.2 } as const
export const TRAY = { x: [1176, 1336, 1496], y: 420 } as const
export const BIN = { x: 1350, y: 770 } as const
const matTone = mix('berry', 'snow', 0.52)

/** A changing table with its mat propped up behind, a shelf for the things she needs and a bin. */
export const ChangingRoom = memo(function ChangingRoom() {
  const { x } = BABY
  return (
    <Room paint={PAINTS.nappy} floor={872}>
      <Bunting y={56} tones={[mix('berry', 'snow', 0.45), palette.snow, palette.honey, mix('dusk', 'haze', 0.4)]} />
      {/* The table. */}
      <Paper d={slab(x - 340, 826, 40, 150, 3) + slab(x + 300, 826, 40, 150, 4)} fill={shade.wood} lift={4} />
      <Paper d={slab(x - 386, 800, 772, 50, 5, 0.003)} fill={shade.woodLight} lift={6} />
      {/* The padded mat. */}
      <Paper d={blob([[x - 290, 830], [x - 316, 520], [x - 270, 250], [x, 208], [x + 270, 250], [x + 316, 520], [x + 290, 830], [x, 846]])} fill={matTone} lift={7} />
      <Paper d={blob([[x - 240, 800], [x - 262, 530], [x - 226, 296], [x, 262], [x + 226, 296], [x + 262, 530], [x + 240, 800], [x, 812]])} fill={mix(matTone, 'snow', 0.42)} lift={2} />
      <path d={[[-190, 350], [190, 350], [-216, 540], [216, 540], [-190, 730], [190, 730], [0, 296]].map(([dx = 0, y = 0], i) => disc(x + dx, y, 9, i + 1)).join('')} fill={matTone} />
      {/* The shelf. */}
      <Paper d={slab(1086, 506, 496, 24, 4, 0.003)} fill={shade.woodLight} lift={5} />
      {[1120, 1530].map((at) => (
        <Paper key={at} d={cut([[at, 530], [at + 22, 530], [at + 22, 546], [at + 5, 576]], 3)} fill={shade.woodDark} lift={1.5} />
      ))}
      <Paper d={slab(80, 566, 208, 22, 3)} fill={shade.woodLight} lift={3} />
      {[110, 236].map((at) => (
        <Paper key={at} d={cut([[at, 588], [at + 20, 588], [at + 20, 602], [at + 4, 630]], 3)} fill={shade.woodDark} lift={1.5} />
      ))}
    </Room>
  )
})

/** Stands on 0,170. The lid tips when `open`. */
export function Bin({ open }: { open: boolean }) {
  const tone = mix('dusk', 'haze', 0.25)
  return (
    <g>
      <Paper d={cut([[-96, -50], [96, -50], [78, 156], [-78, 156]], 3, 0.006)} fill={tone} lift={5} />
      <path d={blob([[-92, -50], [0, -66], [92, -50], [0, -34]])} fill={mix(tone, 'night', 0.6)} />
      <path d={cut([[-84, 10], [84, 10], [81, 34], [-81, 34]], 4, 0.004)} fill={palette.snow} />
      <path d={blob([[-22, 66], [0, 58], [22, 66], [18, 100], [0, 108], [-18, 100]])} fill={mix(tone, 'snow', 0.5)} />
      <g className="bin-lid" style={{ transform: `translate(-96px, -56px) rotate(${open ? -52 : 0}deg)` }}>
        <Paper d={blob([[0, 4], [30, -26], [96, -38], [162, -26], [192, 4], [96, 16]])} fill={mix(tone, 'night', 0.18)} lift={4} />
        <Paper d={blob([[76, -36], [84, -54], [108, -54], [116, -36]])} fill={palette.honey} lift={2} />
      </g>
    </g>
  )
}

/** Rolled up and best not looked at closely. */
export const Bundle = memo(function Bundle() {
  const tone = mix('snow', 'honey', 0.2)
  return (
    <g>
      <Paper d={blob([[-66, 6], [-54, -34], [-10, -48], [40, -40], [68, -4], [52, 38], [0, 48], [-48, 40]])} fill={tone} lift={4} />
      <path d="M-52 -8Q0 -28 58 -10M-46 20Q0 4 52 20" fill="none" stroke={mix(tone, 'moss', 0.5)} strokeWidth={6} strokeLinecap="round" />
      <Paper d={slab(-14, -50, 28, 92, 3, 0.02)} fill={palette.haze} lift={1} />
    </g>
  )
})

/** Tabs either side of the nappy, in the baby's coordinates: folded across, or sticking out. */
export function TabStrip({ side, done, tone }: { side: 1 | -1; done: boolean; tone: string }) {
  return (
    <g className="nappy-tab" style={{ transform: `translate(${side * 88}px, -58px) scale(${side}, 1) rotate(${done ? 0 : -38}deg)` }}>
      <Paper d={slab(done ? -48 : -4, -13, 56, 26, 3, 0.03)} fill={tone} lift={2.5} />
      <path d={disc(done ? -34 : 40, 0, 6, 2)} fill={mix(tone, 'plum', 0.4)} />
    </g>
  )
}

/** The small towel that keeps the baby covered between nappies. */
export const Muslin = memo(function Muslin() {
  const tone = mix('moss', 'snow', 0.6)
  return (
    <g>
      <Paper d={blob(both([[0, -92], [70, -98], [122, -80], [130, -20], [90, 20], [0, 28]]))} fill={tone} lift={3} />
      <path d={blob(both([[0, -74], [60, -78], [102, -66], [108, -18], [76, 8], [0, 14]]))} fill="none" stroke={palette.snow} strokeWidth={6} />
    </g>
  )
})

/** Folded, with a peek of its pattern. */
export const FoldedNappy = memo(function FoldedNappy({ kind }: { kind: number }) {
  const tint = NAPPIES[kind % 3]
  return tint ? (
    <g>
      <Paper d={blob([[-72, 6], [-74, 44], [-40, 64], [40, 64], [74, 44], [72, 6]])} fill={mix(tint.fill, 'plum', 0.12)} lift={3} />
      <Cloth d={blob([[-78, -40], [-30, -48], [30, -48], [78, -40], [76, 30], [38, 50], [-38, 50], [-76, 30]])} tint={tint} box={[-84, -54, 84, 60]} lift={3} />
    </g>
  ) : null
})

export const PowderPot = memo(function PowderPot() {
  return (
    <g>
      <Paper d={slab(-46, -50, 92, 124, 3, 0.02)} fill={mix('dusk', 'haze', 0.35)} lift={4} />
      <Paper d={blob([[-44, -48], [-36, -78], [0, -88], [36, -78], [44, -48]])} fill={palette.snow} lift={2} />
      <path d={disc(-16, -66, 4, 1) + disc(0, -72, 4, 2) + disc(16, -66, 4, 3)} fill={palette.dusk} />
      <Paper d={blob([[-30, -10], [0, -20], [30, -10], [30, 34], [0, 44], [-30, 34]])} fill={palette.snow} lift={1} />
      <path d="M0 32C-34 10 -16 -14 0 4C16 -14 34 10 0 32Z" fill={mix('berry', 'snow', 0.35)} />
    </g>
  )
})

export function ToyPiece({ toy }: { toy: Toy }) {
  return toy === 'rattle' ? <Rattle /> : toy === 'duck' ? <Duck /> : <Boat />
}
