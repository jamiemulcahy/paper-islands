import { memo } from 'react'
import { blob, cut, disc, slab } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo } from '../../art/scenery.tsx'
import type { PictureProps } from '../../core/game.ts'
import { Baby } from './shared/Baby.tsx'
import { Garment } from './shared/clothes.tsx'
import { Pram } from './House.tsx'
import { EMPTY, lookOf } from './shared/saved.ts'

const grass = mix('moss', 'honey', 0.2)
const wall = mix('snow', 'berry', 0.14)

/** The Baby House on its own green island: a tall pink house, a pram at the door and tiny clothes on the line. */
export default memo(function Picture({ asleep }: PictureProps) {
  const glass = asleep ? shade.darkGlass : mix('honey', 'snow', 0.25)
  return (
    <g>
      <Paper d={blob([[-304, -22], [-240, -36], [0, -42], [240, -36], [306, -20], [280, 24], [150, 38], [-20, 40], [-190, 36], [-280, 22]])} fill={mix('honey', 'snow', 0.35)} lift={5} />
      <Paper d={blob([[-280, -24], [-262, -78], [-160, -112], [0, -120], [150, -108], [262, -74], [286, -24], [180, 8], [0, 16], [-190, 8]])} fill={grass} lift={6} />
      <Paper d={slab(-226, -240, 18, 150, 3)} fill={shade.wood} lift={2} />
      <Paper d={blob([[-290, -262], [-270, -330], [-214, -356], [-160, -326], [-146, -262], [-184, -216], [-252, -216]])} fill={mix('moss', 'pine', 0.35)} lift={5} />
      <Paper d={slab(58, -470, 34, 80, 3)} fill={mix('dusk', 'haze', 0.2)} lift={3} />
      <Paper d={slab(-108, -340, 226, 250, 3, 0.004)} fill={wall} lift={6} />
      <Paper d={cut([[-146, -326], [4, -474], [156, -326]], 4, 0.004)} fill={mix('berry', 'plum', 0.1)} lift={6} />
      {/* The nursery under the roof keeps its light on. */}
      {asleep && <Halo x={4} y={-368} r={130} strength={1.2} />}
      <path d={disc(4, -372, 38, 4)} fill={palette.snow} />
      <path d={disc(4, -372, 29, 5)} fill={asleep ? shade.lamplight : glass} data-night="lit" />
      <path d="M4 -401L4 -343M-25 -372L33 -372" stroke={palette.snow} strokeWidth={6} />
      {[-62, 70].map((x) => (
        <g key={x}>
          <Paper d={slab(x - 37, -300, 74, 78, 3)} fill={palette.snow} lift={2} />
          <path d={slab(x - 28, -291, 56, 60, 4)} fill={glass} data-night={asleep ? undefined : 'lit'} />
          <path d={`M${x} -291L${x} -231M${x - 28} -261L${x + 28} -261`} stroke={palette.snow} strokeWidth={5} />
        </g>
      ))}
      <Paper d="M-36 -90L-36 -160Q-34 -194 2 -196Q38 -194 40 -160L40 -90Z" fill={mix('dusk', 'night', 0.1)} lift={3} />
      <path d="M2 -140C-26 -160 -12 -182 2 -166C16 -182 30 -160 2 -140Z" fill={palette.honey} />
      <Paper d={blob([[-40, -92], [44, -92], [66, -50], [96, -14], [-70, -14], [-52, -50]])} fill={mix('honey', 'snow', 0.45)} lift={1} />
      {/* The washing line. */}
      <Paper d={slab(266, -252, 12, 190, 3)} fill={shade.wood} lift={2} />
      <path d="M118 -246Q200 -222 272 -246" fill="none" stroke={shade.woodDark} strokeWidth={4} />
      <g transform="translate(160 -206) scale(0.5)"><Garment slot="top" worn={{ style: 'tee', tint: 2 }} /></g>
      <g transform="translate(222 -204) scale(0.5)"><Garment slot="top" worn={{ style: 'dress', tint: 0 }} /></g>
      <g transform="translate(-162 -92) scale(0.86)"><Pram /></g>
      {!asleep && (
        <g transform="translate(184 -34) scale(0.33)">
          <Baby look={lookOf(EMPTY)} mood="happy" arms="up" outfit={{ hat: { style: 'sunhat', tint: 2 }, top: { style: 'dungarees', tint: 1 } }} />
        </g>
      )}
    </g>
  )
})
