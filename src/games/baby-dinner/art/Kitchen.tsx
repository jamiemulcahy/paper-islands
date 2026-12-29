import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Bunting, PAINTS, Room, Worktop } from '../../../worlds/baby-house/shared/Room.tsx'
import { starAt } from '../../../worlds/baby-house/shared/props.tsx'

export const CHAIR = { x: 590, y: 716, scale: 1.14 } as const
export const SHELF = { x: [1052, 1246, 1440], y: [300, 492] } as const
export const BOWL = { x: 1246, y: 676 } as const
const chairWood = mix('ginger', 'snow', 0.24)

export const Kitchen = memo(function Kitchen() {
  return (
    <Room paint={PAINTS.dinner} floor={800}>
      <Bunting y={62} tones={[mix('berry', 'honey', 0.1), palette.snow, mix('dusk', 'haze', 0.3), mix('moss', 'pine', 0.2)]} />
      <Fridge />
      {SHELF.y.map((y, i) => (
        <g key={y}>
          <Paper d={slab(950, y + 66, 600, 20, i + 3, 0.002)} fill={shade.woodLight} lift={4} />
          {[1000, 1480].map((x) => (
            <Paper key={x} d={cut([[x, y + 86], [x + 20, y + 86], [x + 20, y + 98], [x + 5, y + 114]], 3)} fill={shade.woodDark} lift={1.5} />
          ))}
        </g>
      ))}
      <Worktop x={930} y={756} width={900} height={170} tone={mix('moss', 'pine', 0.25)} />
      <Paper d={blob([[590 - 330, 904], [590, 868], [590 + 330, 904], [590 + 220, 960], [590, 972], [590 - 220, 960]])} fill={mix('dusk', 'haze', 0.3)} lift={2} />
      <ChairBack />
    </Room>
  )
})

/** Pip stands on top of it. */
function Fridge() {
  const tone = mix('dusk', 'haze', 0.42)
  return (
    <g>
      <Paper d={slab(66, 424, 258, 470, 3, 0.004)} fill={tone} lift={7} />
      <path d={slab(80, 440, 230, 128, 4, 0.004)} fill={mix(tone, 'snow', 0.28)} />
      <path d={slab(80, 584, 230, 292, 5, 0.004)} fill={mix(tone, 'snow', 0.28)} />
      <Paper d={slab(280, 476, 12, 62, 3) + slab(280, 616, 12, 92, 4)} fill={palette.snow} lift={2} />
      {/* A drawing on the door. */}
      <Paper d={slab(108, 622, 142, 116, 6, 0.02)} fill={palette.snow} lift={2} />
      <path d={disc(214, 650, 12, 3)} fill={palette.honey} />
      <path d="M126 716L152 680L178 716ZM132 716H172V730H132Z" fill={mix('berry', 'honey', 0.2)} />
      <path d="M196 724Q206 696 216 724" fill="none" stroke={palette.pine} strokeWidth={8} strokeLinecap="round" />
      <Paper d={disc(180, 618, 11, 3)} fill={palette.berry} lift={1.5} />
      <Paper d={starAt(118, 500, 20)} fill={palette.honey} lift={1.5} />
      <Paper d={disc(170, 516, 14, 4)} fill={mix('moss', 'pine', 0.3)} lift={1.5} />
    </g>
  )
}

function ChairBack() {
  const { x, y } = CHAIR
  return (
    <g>
      {[-1, 1].map((side) => (
        <Paper key={side} d={cut([[x + side * 104, y], [x + side * 134, y], [x + side * 196, 944], [x + side * 164, 944]], 3)} fill={mix(chairWood, 'plum', 0.2)} lift={3} />
      ))}
      <Paper d={slab(x - 160, 850, 320, 20, 3)} fill={mix(chairWood, 'plum', 0.2)} lift={2} />
      <Paper d={blob([[x - 146, y + 20], [x - 160, y - 180], [x - 134, y - 330], [x, y - 364], [x + 134, y - 330], [x + 160, y - 180], [x + 146, y + 20]])} fill={chairWood} lift={5} />
      <path d={blob([[x - 116, y], [x - 128, y - 180], [x - 106, y - 304], [x, y - 332], [x + 106, y - 304], [x + 128, y - 180], [x + 116, y]])} fill={mix('berry', 'snow', 0.42)} />
    </g>
  )
}

/** In front of the baby, over the legs. */
export const Tray = memo(function Tray() {
  const { x, y } = CHAIR
  return (
    <g>
      <Paper d={blob([[x - 128, y - 30], [x + 128, y - 30], [x + 134, y + 44], [x + 70, y + 74], [x - 70, y + 74], [x - 134, y + 44]])} fill={mix(chairWood, 'plum', 0.12)} lift={3} />
      <Paper d={blob([[x - 232, y - 54], [x - 190, y - 92], [x, y - 102], [x + 190, y - 92], [x + 232, y - 54], [x + 190, y - 18], [x, y - 8], [x - 190, y - 18]])} fill={chairWood} lift={5} />
      <path d={blob([[x - 204, y - 56], [x - 170, y - 82], [x, y - 90], [x + 170, y - 82], [x + 204, y - 56], [x + 170, y - 32], [x, y - 24], [x - 170, y - 32]])} fill={mix(chairWood, 'snow', 0.42)} />
    </g>
  )
})
