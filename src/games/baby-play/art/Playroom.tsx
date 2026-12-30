import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Bunting, Outlook, PAINTS, Room, Rug } from '../../../worlds/baby-house/shared/Room.tsx'
import { Block } from '../../../worlds/baby-house/shared/props.tsx'
import type { Toy } from '../logic.ts'

export const BABY = { x: 590, y: 846, scale: 1.18 } as const
export const TOYS_AT: Record<Toy, { x: number; y: number }> = { peek: { x: 1190, y: 372 }, tickle: { x: 1430, y: 372 }, bubbles: { x: 1190, y: 604 }, tower: { x: 1430, y: 604 } }

export const Playroom = memo(function Playroom() {
  return (
    <Room paint={PAINTS.play} floor={748}>
      <Bunting y={52} tones={[mix('moss', 'pine', 0.2), mix('berry', 'honey', 0.15), palette.snow, mix('dusk', 'haze', 0.3)]} />
      <Outlook x={452} y={188} width={276} height={250} curtain={mix('berry', 'honey', 0.2)} />
      <Rug x={640} y={868} rx={560} ry={112} tone={mix('moss', 'pine', 0.15)} trim={mix('moss', 'snow', 0.55)} />
      {/* A set of cubbyholes. */}
      <Paper d={slab(1052, 236, 520, 516, 3, 0.003)} fill={shade.woodLight} lift={8} />
      {Object.values(TOYS_AT).map(({ x, y }, i) => (
        <g key={i}>
          <path d={slab(x - 108, y - 106, 216, 212, i + 2, 0.004)} fill={[mix('dusk', 'haze', 0.3), mix('berry', 'snow', 0.45), mix('moss', 'pine', 0.15), mix('honey', 'snow', 0.25)][i]} />
          <path d={slab(x - 108, y - 106, 216, 13, i + 5, 0.004)} fill={shade.shadow} opacity={0.14} />
        </g>
      ))}
      <Paper d={slab(94, 470, 204, 22, 3)} fill={shade.woodLight} lift={3} />
      {[122, 248].map((x) => (
        <Paper key={x} d={cut([[x, 492], [x + 20, 492], [x + 20, 506], [x + 4, 534]], 3)} fill={shade.woodDark} lift={1.5} />
      ))}
    </Room>
  )
})

export const Feather = memo(function Feather() {
  const tone = mix('berry', 'snow', 0.35)
  return (
    <g transform="rotate(28)">
      <Paper d={blob([[0, -92], [26, -62], [34, -20], [24, 22], [0, 48], [-24, 22], [-34, -20], [-26, -62]])} fill={tone} lift={3} />
      <path d="M0 -76L0 84" stroke={mix(tone, 'plum', 0.45)} strokeWidth={6} strokeLinecap="round" />
      <path d="M0 -46L20 -62M0 -46L-20 -62M0 -18L27 -36M0 -18L-27 -36M0 10L26 -8M0 10L-26 -8M0 34L16 20M0 34L-16 20" stroke={mix(tone, 'snow', 0.55)} strokeWidth={4} strokeLinecap="round" />
    </g>
  )
})

export const Wand = memo(function Wand() {
  return (
    <g>
      <g transform="translate(24 -8) rotate(24)">
        <Paper d={slab(-7, -10, 14, 74, 3)} fill={mix('berry', 'plum', 0.1)} lift={2} />
        <circle cx={0} cy={-38} r={30} fill={mix('haze', 'snow', 0.6)} fillOpacity={0.55} stroke={mix('berry', 'plum', 0.1)} strokeWidth={11} />
      </g>
      <Paper d={slab(-68, -14, 66, 84, 4, 0.02)} fill={mix('dusk', 'haze', 0.4)} lift={3} />
      <Paper d={slab(-74, -26, 78, 20, 5, 0.02)} fill={mix('dusk', 'night', 0.2)} lift={2} />
      <circle cx={-36} cy={30} r={17} fill={palette.snow} />
    </g>
  )
})

export const FoldedBlanket = memo(function FoldedBlanket() {
  const tone = mix('plum', 'haze', 0.35)
  return (
    <g>
      {[44, 18, -8].map((y, i) => (
        <Paper key={y} d={slab(-76 + i * 3, y - 14, 152 - i * 6, 34, i + 2, 0.03)} fill={i % 2 ? mix(tone, 'snow', 0.4) : tone} lift={2.5} />
      ))}
      <path d={[-44, 0, 44].map((x, i) => disc(x, -5, 7, i + 1)).join('')} fill={palette.honey} />
    </g>
  )
})

/** The blanket over the whole baby, in the baby's coordinates: a lumpy little ghost. */
export const Covered = memo(function Covered() {
  const tone = mix('plum', 'haze', 0.35)
  const spots = [[-70, -330], [10, -370], [78, -320], [-110, -240], [-30, -270], [50, -250], [116, -210], [-90, -150], [-10, -170], [70, -140], [-140, -70], [-60, -70], [20, -80], [110, -60], [160, -20], [-20, -8], [-110, 4]] as const
  return (
    <g>
      <Paper d={blob([[0, -430], [90, -418], [164, -380], [176, -300], [140, -190], [160, -96], [196, -10], [150, 24], [96, 8], [40, 30], [-20, 10], [-80, 30], [-140, 10], [-192, 18], [-172, -90], [-140, -190], [-176, -300], [-164, -380], [-90, -418]])} fill={tone} lift={5} />
      <path d={spots.map(([x, y], i) => disc(x, y, 12, i + 1)).join('')} fill={palette.honey} />
      <path d="M-92 -170Q-108 -90 -120 -8M94 -170Q112 -90 124 -8M-6 -140Q-14 -60 -8 0" fill="none" stroke={mix(tone, 'night', 0.25)} strokeWidth={6} strokeLinecap="round" opacity={0.6} />
    </g>
  )
})

export const Bubble = memo(function Bubble({ r }: { r: number }) {
  return (
    <g>
      <circle r={r} fill={mix('haze', 'snow', 0.6)} fillOpacity={0.62} stroke={palette.snow} strokeWidth={6} />
      <circle r={r - 9} fill="none" stroke={mix('berry', 'snow', 0.6)} strokeWidth={5} strokeDasharray={`${r * 1.3} ${r * 5}`} strokeLinecap="round" />
      <path d={`M${-r * 0.6} ${-r * 0.18}Q${-r * 0.52} ${-r * 0.6} ${-r * 0.1} ${-r * 0.66}`} fill="none" stroke="#ffffff" strokeWidth={8} strokeLinecap="round" />
    </g>
  )
})

export const BLOCKS = [
  { size: 118, tone: mix('berry', 'plum', 0.08), mark: 'heart' },
  { size: 106, tone: mix('dusk', 'night', 0.1), mark: 'star' },
  { size: 94, tone: mix('moss', 'pine', 0.45), mark: 'moon' },
  { size: 82, tone: mix('honey', 'ginger', 0.35), mark: 'dot' },
] as const

export const StackedBlocks = memo(function StackedBlocks() {
  return (
    <g transform="scale(0.66)">
      <g transform="translate(-54 44)"><Block size={96} tone={BLOCKS[0].tone} mark="heart" /></g>
      <g transform="translate(54 46)"><Block size={92} tone={BLOCKS[1].tone} mark="star" /></g>
      <g transform="translate(2 -48) rotate(-6)"><Block size={88} tone={BLOCKS[2].tone} mark="moon" /></g>
    </g>
  )
})
