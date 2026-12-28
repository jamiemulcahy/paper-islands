import { memo } from 'react'
import { blob, disc, type XY } from '../../../art/cut.ts'
import { mix, palette } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'

const wavy = (petals: number, inner: number, outer: number) =>
  blob(
    Array.from({ length: petals * 2 }, (_, i): XY => {
      const angle = (i / (petals * 2)) * Math.PI * 2 - Math.PI / 2
      const r = i % 2 ? inner : outer
      return [Math.cos(angle) * r, Math.sin(angle) * r]
    }),
  )

const ROUND = disc(0, 0, 55, 3, 0.012)
const SCALLOP = wavy(10, 50, 58)
const SQUARE = 'M-32 -50Q0 -54 33 -50Q50 -49 50 -32Q54 0 50 32Q50 50 32 50Q0 54 -32 50Q-50 50 -50 33Q-54 0 -50 -32Q-50 -49 -32 -50Z'
const FLOWER = wavy(5, 41, 60)

const KINDS = [
  { d: ROUND, fill: mix('berry', 'plum', 0.08), ring: mix('berry', 'snow', 0.72), holes: 2 },
  { d: SCALLOP, fill: palette.snow, ring: mix('berry', 'snow', 0.5), holes: 4 },
  { d: SQUARE, fill: mix('dusk', 'night', 0.12), ring: mix('dusk', 'snow', 0.72), holes: 4 },
  { d: FLOWER, fill: palette.honey, ring: mix('honey', 'snow', 0.72), holes: 2 },
] as const

const HOLES = { 2: [[-12, 0], [12, 0]], 4: [[-11, -11], [11, -11], [-11, 11], [11, 11]] } as const

export const ICING_NAMES = ['Round button', 'Frilly button', 'Square button', 'Flower button'] as const

/** A big iced button, about 110 across, around 0,0. Four kinds that differ in shape as well as colour. */
export const IcedButton = memo(function IcedButton({ icing, lift = 2.5 }: { icing: number; lift?: number }) {
  const kind = KINDS[icing] ?? KINDS[0]
  return (
    <g>
      <Paper d={kind.d} fill={kind.fill} lift={lift} />
      <path d={disc(0, 0, 34, icing + 2, 0.015)} fill="none" stroke={kind.ring} strokeWidth={5} />
      <g fill={mix(kind.fill, 'night', 0.6)}>
        {HOLES[kind.holes].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={6.5} />
        ))}
      </g>
    </g>
  )
})
