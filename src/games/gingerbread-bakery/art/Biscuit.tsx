import { memo } from 'react'
import { disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import type { Made } from '../logic.ts'
import { outline, type Shape } from '../shapes.ts'
import { IcedButton } from './IcedButton.tsx'

const baked = mix('ginger', 'plum', 0.2)
const middle = mix('ginger', 'honey', 0.2)
const icing = mix('snow', 'honey', 0.1)

/** Size of an iced button once it's on a biscuit. */
export const ON_BISCUIT = 0.72

/** A gingerbread biscuit, about 440 across, around 0,0: a darker baked rim and a thin line of piping. */
export const Biscuit = memo(function Biscuit({ shape, lift = 4 }: { shape: Shape; lift?: number }) {
  const d = outline(shape)
  return (
    <g>
      <Paper d={d} fill={baked} lift={lift} />
      <path d={d} transform={INNER[shape]} fill={middle} />
      <g fill={mix(middle, 'plum', 0.28)}>
        {SPECKS.map(([x, y], i) => (
          <path key={i} d={disc(x, y, 3 + (i % 3), i + 1, 0.2)} />
        ))}
      </g>
      <Piping shape={shape} />
    </g>
  )
})

const INNER: Record<Shape, string> = {
  person: 'translate(0 -2) scale(0.94)',
  heart: 'translate(0 -1) scale(0.93)',
  star: 'translate(0 0) scale(0.93)',
  house: 'translate(0 2) scale(0.94)',
}
const SPECKS = [[-52, 30], [38, 64], [6, -60], [-20, 92], [64, -14], [-96, -34], [98, -40], [-34, -10], [22, 22]] as const

/** Just enough icing to say which biscuit it is. The rest is hers to decorate. */
function Piping({ shape }: { shape: Shape }) {
  const line = { fill: 'none', stroke: icing, strokeWidth: 8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  if (shape === 'person')
    return (
      <g>
        <path d="M-196 -66L-182 -48L-190 -30L-176 -12M196 -66L182 -48L190 -30L176 -12M-136 186L-116 174L-98 192L-78 180M136 186L116 174L98 192L78 180" {...line} />
        <circle cx={-31} cy={-160} r={9} fill={shade.woodDark} />
        <circle cx={31} cy={-160} r={9} fill={shade.woodDark} />
        <path d="M-34 -128Q0 -98 34 -128" {...line} />
      </g>
    )
  if (shape === 'house')
    return (
      <g>
        <path d="M-186 -28Q-166 -20 -152 -42Q-132 -34 -118 -72Q-96 -66 -82 -106Q-60 -98 -46 -138Q-22 -134 0 -178Q22 -134 46 -138Q60 -98 82 -106Q96 -66 118 -72Q132 -34 152 -42Q166 -20 186 -28" {...line} />
        <path d="M-136 190Q-102 172 -68 190Q-34 172 0 190Q34 172 68 190Q102 172 136 190" {...line} />
      </g>
    )
  return <path d={outline(shape)} transform={shape === 'heart' ? 'translate(0 -1) scale(0.84)' : 'translate(0 2) scale(0.84)'} {...line} strokeDasharray="0.1 21" strokeWidth={10} />
}

/** One she has finished, buttons and all. */
export const MadeBiscuit = memo(function MadeBiscuit({ made, lift }: { made: Made; lift?: number }) {
  return (
    <g>
      <Biscuit shape={made.shape} lift={lift} />
      {made.buttons.map(({ icing: kind, x, y }, i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${ON_BISCUIT})`}>
          <IcedButton icing={kind} />
        </g>
      ))}
    </g>
  )
})

/** Where a biscuit goes: its own shape, pressed faintly into a round plate. */
export const Plate = memo(function Plate({ shape, r }: { shape: Shape | null; r: number }) {
  return (
    <g>
      <Paper d={disc(0, 0, r, 6, 0.008)} fill={palette.snow} lift={4} />
      <path d={disc(0, 0, r * 0.9, 4, 0.008)} fill={mix('dusk', 'haze', 0.35)} />
      <path d={disc(0, 0, r * 0.85, 9, 0.008)} fill={palette.snow} />
      {shape && (
        <g transform={`scale(${(r * 0.72) / 220})`}>
          <path d={outline(shape)} fill={mix('snow', 'ginger', 0.24)} />
          <path d={outline(shape)} fill="none" stroke={mix('snow', 'ginger', 0.62)} strokeWidth={7} strokeDasharray="17 17" strokeLinecap="round" />
        </g>
      )}
    </g>
  )
})

export const BakingTray = memo(function BakingTray({ x, y }: { x: number; y: number }) {
  const steel = mix('dusk', 'night', 0.25)
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(-306, -76, 40, 152, 5, 0.03)} fill={steel} lift={3} />
      <Paper d={slab(266, -76, 40, 152, 6, 0.03)} fill={steel} lift={3} />
      <Paper d="M-250 -250L250 -252Q282 -252 281 -222L283 222Q283 252 252 251L-252 253Q-283 253 -282 222L-284 -220Q-283 -250 -250 -250Z" fill={steel} lift={5} />
      <path d={slab(-256, -226, 512, 452, 3, 0.006)} fill={mix('dusk', 'haze', 0.12)} />
      {/* Baking paper, a little askew. */}
      <Paper d={slab(-238, -210, 478, 424, 8, 0.012)} fill={mix('snow', 'honey', 0.16)} lift={1} transform="rotate(-1.2)" />
    </g>
  )
})
