import { memo } from 'react'
import { blob, cut, disc, scallop, slab } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { PaperArt } from '../../art/PaperArt.tsx'
import { Halo } from '../../art/scenery.tsx'
import { placed, type Art } from '../../art/sheets.ts'
import type { PictureProps } from '../../core/game.ts'
import { PAINTS, wholeCar } from '../../games/bumpity-hills/art/cars.ts'
import { windmill } from '../../games/bumpity-hills/art/places.ts'

const grass = mix(mix('moss', 'honey', 0.34), 'pine', 0.06)
const deep = mix(mix('moss', 'pine', 0.42), 'honey', 0.12)
const road = mix(mix('ginger', 'snow', 0.6), 'honey', 0.1)
const edge = mix(mix('ginger', 'snow', 0.22), 'plum', 0.16)

const car = (face: 'happy' | 'asleep'): Art => placed(wholeCar('roadster', PAINTS[0], 'kitten', face), 40, -154, { scale: 0.92, turn: -13 })
const [AWAKE, ASLEEP] = [car('happy'), car('asleep')]
const MILL = placed(windmill(mix('snow', 'honey', 0.16), mix('berry', 'plum', 0.3), palette.snow), 186, -286, { scale: 0.58 })

/** Down the big hill, round the bend and through the arch: a bumpy road with a small red car flying along it. */
const ROAD = 'M196 -290Q250 -246 206 -216Q130 -178 30 -150Q-90 -128 -170 -150Q-262 -160 -258 -108Q-240 -64 -120 -72Q20 -84 110 -62Q200 -40 290 -34'

export default memo(function Picture({ asleep }: PictureProps) {
  return (
    <g>
      <Paper d={blob([[-306, -20], [-240, -38], [0, -44], [240, -38], [308, -20], [280, 24], [150, 40], [-20, 44], [-190, 38], [-282, 22]])} fill={mix('plum', 'ginger', 0.45)} lift={5} />
      <Paper d={blob([[-40, -30], [20, -190], [110, -282], [190, -304], [256, -262], [296, -130], [304, -24], [130, -6]])} fill={mix(deep, 'moss', 0.3)} lift={6} />
      <PaperArt art={MILL} />
      <Paper d={blob([[-302, -20], [-298, -120], [-252, -186], [-170, -194], [-60, -172], [60, -190], [170, -242], [250, -226], [298, -110], [304, -20], [150, 14], [-160, 16]])} fill={grass} lift={6} />
      <path d={ROAD} fill="none" stroke={edge} strokeWidth={48} strokeLinecap="round" />
      <path d={ROAD} fill="none" stroke={road} strokeWidth={38} strokeLinecap="round" />
      <path d={ROAD} fill="none" stroke={palette.snow} strokeWidth={4.5} strokeLinecap="round" strokeDasharray="20 24" opacity={0.85} />
      <Arch />
      {([[-222, -206, 0.9], [-262, -178, 0.7], [270, -150, 0.8]] as const).map(([x, y, scale], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <Paper d={slab(-6, -50, 12, 56, i + 1)} fill={shade.woodDark} lift={1} />
          <Paper d={scallop(0, -88, 48, 50, 10, i + 3)} fill={mix('pine', 'moss', 0.3 + i * 0.16)} lift={3} />
          <Paper d={scallop(-12, -106, 24, 18, 7, i + 5)} fill={mix('moss', 'honey', 0.3)} lift={1} />
        </g>
      ))}
      <PaperArt art={asleep ? ASLEEP : AWAKE} />
      <Paper d={blob([[-306, -24], [-240, -40], [-120, -34], [20, -42], [130, -22], [240, -12], [304, -16], [286, 16], [140, 32], [-20, 38], [-190, 32], [-286, 16]])} fill={deep} lift={4} />
      {([[-236, -6, palette.berry], [-150, 6, palette.snow], [-44, 0, palette.honey], [92, 10, palette.berry], [214, 6, palette.snow]] as const).map(([x, y, tone], i) => (
        <g key={x}>
          <path d={scallop(x, y, 10, 9, 6, i + 1)} fill={tone} />
          <circle cx={x} cy={y} r={3.4} fill={tone === palette.honey ? palette.snow : palette.honey} />
        </g>
      ))}
      {asleep && <Halo x={186} y={-346} r={130} strength={1} />}
      {asleep && <path data-night="lit" d={disc(186, -360, 11, 3)} fill={shade.lamplight} />}
    </g>
  )
})

/** Bunting over the road. */
function Arch() {
  const [x0, x1] = [-216, -96]
  return (
    <g>
      {[x0, x1].map((x) => (
        <g key={x}>
          <Paper d={slab(x - 6, -238, 12, 176, x)} fill={palette.snow} lift={2} />
          <path d={[0, 1, 2, 3].map((i) => `M${x - 5} ${-88 - i * 38}l10 -11`).join('')} stroke={palette.berry} strokeWidth={6} />
        </g>
      ))}
      <Paper d={cut([[x0 - 16, -262], [x1 + 16, -262], [x1 + 16, -218], [x0 - 16, -218]], 3)} fill={palette.berry} lift={3} />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={slab(x0 - 9 + Math.floor(i / 2) * 24 + (i % 2) * 12, -256 + (i % 2) * 16, 12, 16, i + 1)} fill={palette.snow} />)}
      {[0, 1, 2, 3, 4].map((i) => (
        <Paper key={i} d={cut([[x0 + 8 + i * 22, -218], [x0 + 26 + i * 22, -218], [x0 + 17 + i * 22, -200]], i + 1)} fill={[palette.honey, mix('dusk', 'haze', 0.2), palette.snow][i % 3] ?? palette.honey} lift={1} />
      ))}
    </g>
  )
}
