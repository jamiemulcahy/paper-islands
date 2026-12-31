import { memo } from 'react'
import { blob, cut, scallop, slab } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { PaperArt } from '../../art/PaperArt.tsx'
import { Halo } from '../../art/scenery.tsx'
import { placed, type Art } from '../../art/sheets.ts'
import type { PictureProps } from '../../core/game.ts'
import { COATS, flameArt, toastFlying, toastSitting } from '../../games/dragon-skies/art/dragon.ts'
import { gemArt, lampArt, lanternArt } from '../../games/dragon-skies/art/toys.ts'

const rock = mix(mix('plum', 'haze', 0.34), 'dusk', 0.2)
const grass = mix(mix('moss', 'honey', 0.24), 'pine', 0.08)
const PANES = [0, 1, 2, 3, 4, 0, 1, 2, 4, 3, 1, 0]

const AWAKE: Art = [...placed(flameArt(0), 86, -322, { scale: 0.42, turn: 8 }), ...placed(toastFlying(COATS[0], 'blow'), -34, -312, { scale: 1.16, turn: 4 })]
const ASLEEP: Art = placed(toastSitting(COATS[0], 'asleep'), -44, -192, { scale: 1.1 })
const LAMP = placed(lampArt(PANES), 172, -92, { scale: 0.44 })
const lamps = (lit: boolean) => [...placed(lanternArt(0, lit), -232, -168, { scale: 0.62 }), ...placed(lanternArt(1, lit), -140, -118, { scale: 0.56 })]
const LAMPS = lamps(true)
const GEMS = [[-196, -52, 3], [-52, -46, 1], [30, -62, 0], [92, -34, 2]].flatMap(([x = 0, y = 0, tone = 0], i) => placed(gemArt(tone), x, y, { scale: 0.62, turn: i * 23 - 30 }))

/** A crag with a cave full of gems, a great lantern on one shoulder, and Toast out for a fly. */
export default memo(function Picture({ asleep }: PictureProps) {
  return (
    <g>
      <Paper d={blob([[-306, -18], [-240, -36], [0, -44], [240, -36], [308, -18], [280, 24], [150, 40], [-20, 44], [-190, 38], [-282, 22]])} fill={mix(rock, 'night', 0.24)} lift={5} />
      <Paper d={cut([[-196, 0], [-172, -122], [-96, -150], [-60, -236], [10, -256], [66, -196], [84, -130], [150, -110], [230, -92], [290, 0]], 5, 0.05)} fill={mix(rock, 'haze', 0.2)} lift={6} />
      <path d={cut([[10, -256], [66, -196], [84, -130], [60, -40], [20, -130]], 3, 0.06)} fill={mix(rock, 'night', 0.1)} opacity={0.6} />
      <Paper d={blob([[-104, -138], [-66, -232], [8, -262], [72, -196], [90, -140], [60, -156], [40, -190], [18, -176], [-8, -212], [-34, -180], [-60, -186], [-78, -146]])} fill={grass} lift={2} />
      <path d="M-104 -20Q-110 -128 -20 -132Q74 -128 72 -20Z" fill={mix('night', 'plum', 0.3)} />
      <Halo x={-16} y={-50} r={96} strength={1.1} />
      <PaperArt art={GEMS} />
      <PaperArt art={LAMP} />
      <Paper d={blob([[-306, -20], [-262, -56], [-190, -46], [-120, -26], [-20, -30], [80, -20], [140, -70], [220, -96], [288, -72], [308, -16], [200, 22], [0, 32], [-200, 24]])} fill={grass} lift={5} />
      {([[-268, -40, 0.62], [272, -60, 0.7]] as const).map(([x, y, scale], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <Paper d={slab(-6, -60, 12, 66, i + 1)} fill={shade.woodDark} lift={1} />
          <Paper d={scallop(0, -96, 50, 52, 10, i + 3)} fill={mix('pine', 'moss', 0.34)} lift={3} />
        </g>
      ))}
      <path d="M-262 -60Q-262 -222 -232 -226Q-202 -222 -140 -160" fill="none" stroke={shade.woodDark} strokeWidth={7} strokeLinecap="round" />
      <PaperArt art={LAMPS} />
      <PaperArt art={asleep ? ASLEEP : AWAKE} />
      {([[-214, -8, palette.berry], [-96, 4, palette.snow], [48, 0, palette.honey], [180, -20, palette.snow]] as const).map(([x, y, tone], i) => (
        <g key={x}>
          <path d={scallop(x, y, 10, 9, 6, i + 1)} fill={tone} />
          <circle cx={x} cy={y} r={3.4} fill={tone === palette.honey ? palette.snow : palette.honey} />
        </g>
      ))}
    </g>
  )
})
