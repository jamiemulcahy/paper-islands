import { memo } from 'react'
import { cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Garment } from '../../../worlds/baby-house/shared/clothes.tsx'
import { Outlook, PAINTS, Room, Rug } from '../../../worlds/baby-house/shared/Room.tsx'
import type { Slot } from '../../../worlds/baby-house/shared/wardrobe.ts'

export const TAB = { x: 1092, y: [202, 362, 522, 682, 842] } as const
export const PEGS = { x: [1276, 1462], y: [342, 572, 802] } as const
export const CAMERA = { x: 220, y: 590 } as const

/** Walls, window, a chest of drawers and the open wardrobe. */
export const DressingRoom = memo(function DressingRoom() {
  return (
    <Room paint={PAINTS.dress} floor={742}>
      <Outlook x={470} y={150} width={280} height={300} curtain={mix('dusk', 'haze', 0.35)} />
      <Rug x={610} y={862} rx={440} ry={112} tone={mix('dusk', 'haze', 0.15)} trim={mix('haze', 'snow', 0.4)} />
      {/* A shelf for Pip. */}
      <Paper d={slab(96, 408, 252, 22, 3)} fill={shade.woodLight} lift={3} />
      {[130, 296].map((x) => (
        <Paper key={x} d={cut([[x, 430], [x + 20, 430], [x + 20, 446], [x + 4, 474]], 3)} fill={shade.woodDark} lift={1.5} />
      ))}
      <Drawers />
      <Wardrobe />
    </Room>
  )
})

function Drawers() {
  const tone = mix('dusk', 'haze', 0.3)
  return (
    <g>
      <Paper d={slab(94, 838, 24, 40, 2) + slab(322, 838, 24, 40, 3)} fill={shade.woodDark} lift={2} />
      <Paper d={slab(84, 660, 272, 184, 3, 0.005)} fill={tone} lift={5} />
      {[676, 762].map((y, i) => (
        <g key={y}>
          <path d={slab(102, y, 236, 72, i + 2, 0.006)} fill={mix(tone, 'snow', 0.25)} />
          {[166, 274].map((x) => (
            <Paper key={x} d={disc(x, y + 36, 11, 3)} fill={palette.honey} lift={1.5} />
          ))}
        </g>
      ))}
      <Paper d={slab(70, 644, 300, 24, 5, 0.004)} fill={shade.woodLight} lift={3} />
    </g>
  )
}

function Wardrobe() {
  const wood = mix('ginger', 'snow', 0.2)
  return (
    <g>
      <Paper d={slab(1160, 196, 420, 726, 3, 0.003)} fill={wood} lift={8} />
      <Paper d={slab(1146, 176, 446, 34, 4, 0.003)} fill={shade.woodDark} lift={4} />
      <path d={slab(1184, 224, 372, 672, 5, 0.002)} fill={mix('dusk', 'night', 0.3)} />
      <path d={slab(1194, 236, 362, 660, 6, 0.002)} fill={mix('dusk', 'haze', 0.12)} />
      {PEGS.y.map((y) => (
        <Paper key={y} d={slab(1184, y - 116, 372, 14, y, 0.002)} fill={shade.woodLight} lift={2} />
      ))}
    </g>
  )
}

const FACE: Record<Slot, { style: string; tint: number }> = {
  hat: { style: 'bobble', tint: 0 },
  top: { style: 'tee', tint: 2 },
  bottom: { style: 'shorts', tint: 3 },
  feet: { style: 'booties', tint: 4 },
  extra: { style: 'glasses', tint: 0 },
}

/** A picture tab on the side of the wardrobe. The open one is pushed in against it. */
export const Tab = memo(function Tab({ slot, open }: { slot: Slot; open: boolean }) {
  return (
    <g>
      <Paper d={`M-62 -66Q-76 -66 -76 -52L-76 52Q-76 66 -62 66L${open ? 82 : 62} 66L${open ? 82 : 62} -66Z`} fill={open ? mix('dusk', 'haze', 0.12) : mix('ginger', 'snow', 0.45)} lift={open ? 1 : 3} />
      <g transform="translate(-4 0) scale(0.66)">
        <Garment slot={slot} worn={FACE[slot]} />
      </g>
    </g>
  )
})

/** An old box camera with one big round eye. */
export const Camera = memo(function Camera({ ready }: { ready: boolean }) {
  const body = mix('plum', 'night', 0.35)
  return (
    <g>
      <Paper d={slab(-34, -62, 60, 26, 3)} fill={mix(body, 'snow', 0.2)} lift={2} />
      <Paper d={disc(52, -50, 13, 3)} fill={ready ? palette.berry : mix(body, 'snow', 0.3)} lift={2} />
      <Paper d={slab(-86, -44, 172, 100, 4, 0.008)} fill={body} lift={4} />
      <path d={slab(-84, -12, 168, 36, 5, 0.006)} fill={mix('ginger', 'honey', 0.3)} />
      <Paper d={disc(0, 8, 44, 4, 0.01)} fill={palette.haze} lift={3} />
      <path d={disc(0, 8, 33, 5, 0.01)} fill={palette.night} />
      <path d={disc(0, 8, 20, 5, 0.01)} fill={ready ? palette.dusk : mix('night', 'dusk', 0.3)} />
      <circle cx={-10} cy={-3} r={7} fill={palette.snow} />
    </g>
  )
})

/** The white border of a photo, laid over the scene, with the baby in the middle. */
export function PhotoFrame() {
  const [l, r, t, b] = [344, 876, 90, 976]
  const d = `M${l} ${t}H${r}V${b}H${l}ZM${l + 34} ${t + 34}V${b - 86}H${r - 34}V${t + 34}Z`
  return (
    <g>
      <path d={d} fillRule="evenodd" fill={shade.shadow} opacity={0.12} transform="translate(14 20)" />
      <path d={d} fillRule="evenodd" fill={shade.shadow} opacity={0.14} transform="translate(6 9)" />
      <path d={d} fillRule="evenodd" fill={mix('snow', '#ffffff', 0.4)} />
      <Paper d={slab(534, 66, 152, 44, 3, 0.03)} fill={mix('honey', 'snow', 0.25)} lift={1} opacity={0.94} />
    </g>
  )
}
