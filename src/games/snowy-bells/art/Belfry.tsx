import { memo } from 'react'
import { blob, cut, disc, fringe, random, slab, snowLine, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Halo, Hill, Pine, Window } from '../../../art/scenery.tsx'
import { BLEED } from '../../../core/geometry.ts'
import { BEAM, HANGS, PARAPET } from '../layout.ts'
import { HOUSES } from './houses.ts'

/** What the lit windows do to the paper round them once night has fallen: the street stays warm in the blue. */
const FIRELIGHT = mix(mix('honey', 'snow', 0.5), 'plum', 0.16)
/** On snow, which would go mustard in anything stronger. */
const ON_SNOW = mix(mix('snow', 'honey', 0.22), 'berry', 0.05)
const ON_GROUND = mix(mix('snow', 'berry', 0.24), 'dusk', 0.3)

const stone = mix(mix('haze', 'plum', 0.26), 'dusk', 0.12)
const tiles = mix('dusk', 'plum', 0.55)

/** The open top of the chapel tower, with the evening and the village showing through. */
export const Belfry = memo(function Belfry() {
  return (
    <g>
      <Evening />
      <Village />
      <Tower />
    </g>
  )
})

function Evening() {
  const strips: [XY[], string][] = [
    [[[-1400, 250], [-300, 290], [200, 262], [620, 296], [1050, 258], [1500, 290], [3000, 260]], mix('dusk', 'night', 0.42)],
    [[[-1400, 390], [-300, 356], [240, 394], [700, 362], [1180, 398], [1600, 366], [3000, 390]], mix('dusk', 'night', 0.1)],
    [[[-1400, 456], [-300, 478], [260, 452], [720, 480], [1200, 454], [1600, 476], [3000, 456]], mix('dusk', 'haze', 0.5)],
    [[[-1400, 508], [-300, 496], [280, 512], [720, 498], [1180, 514], [1600, 500], [3000, 510]], mix('haze', mix('berry', 'snow', 0.62), 0.55)],
    [[[-1400, 540], [-300, 530], [300, 544], [760, 532], [1200, 546], [1600, 534], [3000, 540]], mix(mix('snow', 'berry', 0.24), 'honey', 0.3)],
  ]
  const next = random(5)
  return (
    <g>
      <rect {...BLEED} fill={mix('night', 'dusk', 0.22)} />
      {Array.from({ length: 40 }, (_, i) => (
        <path key={i} d={disc(-1200 + next() * 4000, -1300 + next() * 1540, 2.4 + next() * 2, i + 1, 0.2)} fill={palette.snow} opacity={0.6} data-night="lit" />
      ))}
      {strips.map(([points, fill], i) => (
        // The last of the sunset stays along the hills.
        <g key={i} data-night={i > 2 ? mix(mix('berry', 'snow', 0.42), 'dusk', 0.22) : undefined}>
          <Hill points={points} fill={fill} lift={5} />
        </g>
      ))}
    </g>
  )
}

const WALLS = [mix('snow', 'ginger', 0.4), mix('berry', 'plum', 0.5), mix('dusk', 'haze', 0.35), mix('ginger', 'snow', 0.3), mix('moss', 'dusk', 0.3)]
const ROOFS = [mix('plum', 'ginger', 0.3), mix('dusk', 'night', 0.45), mix('ginger', 'plum', 0.6)]

function Village() {
  return (
    <g>
      <Hill points={[[-1400, 560], [-300, 548], [120, 568], [480, 540], [860, 562], [1240, 536], [1700, 560], [3000, 550]]} fill={mix('dusk', 'haze', 0.25)} lift={5} />
      <Pine x={318} y={584} scale={0.24} seed={2} tone={mix('pine', 'dusk', 0.5)} snow={false} />
      <Pine x={560} y={574} scale={0.28} seed={3} tone={mix('pine', 'dusk', 0.5)} snow={false} />
      <Pine x={842} y={582} scale={0.24} seed={4} tone={mix('pine', 'dusk', 0.5)} snow={false} />
      <Pine x={1128} y={574} scale={0.28} seed={5} tone={mix('pine', 'dusk', 0.5)} snow={false} />
      <g data-night={ON_GROUND}>
        <Hill points={[[-1400, 620], [-300, 596], [100, 616], [420, 594], [800, 612], [1180, 592], [1600, 606], [3000, 600]]} fill={mix('snow', 'haze', 0.8)} lift={6} />
      </g>
      {HOUSES.map((house, i) => i % 2 === 1 && <Pine key={i} x={house.x - house.width / 2 - 10} y={house.y + 4} scale={0.4} seed={i + 6} tone={mix('pine', 'dusk', 0.2)} />)}
      {HOUSES.map((house, i) => (
        <g key={i} data-night={FIRELIGHT}>
          <Cottage x={house.x} y={house.y} width={house.width} wall={WALLS[i % WALLS.length] ?? stone} roof={ROOFS[i % ROOFS.length] ?? tiles} seed={i + 1} />
          {house.panes.map((pane, j) => (
            <path key={j} d={slab(pane.x - 14, pane.y - 17, 28, 34, j + 2)} fill={shade.darkGlass} />
          ))}
        </g>
      ))}
      <g data-night={ON_GROUND}>
        <Hill points={[[-1400, 720], [-200, 700], [160, 706], [420, 692], [700, 704], [980, 690], [1260, 702], [1600, 690], [3000, 710]]} fill={palette.snow} lift={5} />
      </g>
    </g>
  )
}

function Cottage({ x, y, width, wall, roof, seed }: { x: number; y: number; width: number; wall: string; roof: string; seed: number }) {
  const w = width / 2
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(w * 0.36, -136, 20, 44, seed)} fill={shade.woodDark} lift={1.5} />
      <path d={blob([[w * 0.36 - 5, -134], [w * 0.36 + 10, -146], [w * 0.36 + 25, -135], [w * 0.36 + 11, -127]])} fill={palette.snow} data-night={ON_SNOW} />
      <Paper d={cut([[-w + 8, 6], [-w + 8, -62], [0, -132], [w - 8, -62], [w - 8, 6]], seed, 0.006)} fill={wall} lift={3} />
      <Paper d={cut([[-w - 8, -52], [0, -140], [w + 8, -52], [w - 6, -46], [0, -114], [-w + 6, -46]], seed + 2, 0.006)} fill={roof} lift={2} />
      <path d={snowLine([[-w - 9, -56], [-w * 0.5, -100], [0, -145], [w * 0.5, -100], [w + 9, -56]], 13, seed)} fill={palette.snow} data-night={ON_SNOW} />
    </g>
  )
}

function Tower() {
  const rows = [66, -8, -82, -156, -230, -304, -378, -452, -526]
  return (
    <g>
      {/* Two stone posts. */}
      {[[-170, 200, 3], [1446, 146, 5]].map(([x = 0, width = 0, seed]) => (
        <g key={x}>
          <Paper d={slab(x, 170, width, PARAPET - 150, seed, 0.003)} fill={stone} lift={5} />
          {[262, 340, 418, 496, 574, 652].map((y, i) => (
            <path key={y} d={slab(x + 14 + (i % 2) * 34, y, width - 62, 40, i + 2, 0.02)} fill={mix(stone, 'plum', 0.1)} />
          ))}
          <Paper d={slab(x - 12, 208, width + 24, 26, 4, 0.004)} fill={mix(stone, 'snow', 0.3)} lift={3} />
        </g>
      ))}

      {/* The roof, tile over tile, up to a ridge an upright iPad can see. */}
      <Paper d={cut([[-230, 134], [360, -560], [1240, -560], [1830, 134]], 3, 0.002)} fill={tiles} lift={6} />
      {rows.map((y, r) => {
        const halfWide = 440 + ((y + 560) / 694) * 590
        return (
          <g key={y} transform="translate(800 0)">
            <path d={fringe(y - 40, halfWide - 30, y + 46, halfWide, Math.round(halfWide / 46), r + 2, 0.34)} fill={shade.shadow} opacity={0.16} transform="translate(3 7)" />
            <path d={fringe(y - 40, halfWide - 30, y + 46, halfWide, Math.round(halfWide / 46), r + 2, 0.34)} fill={mix(tiles, r % 2 ? 'dusk' : 'plum', 0.14)} />
          </g>
        )
      })}
      <Paper d={snowLine([[340, -556], [600, -566], [800, -570], [1000, -566], [1260, -556]], 46, 4)} fill={palette.snow} lift={3} />

      {/* The beam, and a wooden pin for each strap. */}
      <Paper d={slab(-210, 128, 2020, BEAM - 128, 6, 0.0006)} fill={shade.wood} lift={6} />
      <path d={slab(-210, 170, 2020, 4, 8, 0.0006)} fill={mix(shade.wood, 'plum', 0.3)} />
      <path d={slab(-210, 190, 2020, 3, 9, 0.0006)} fill={mix(shade.wood, 'plum', 0.3)} />
      {HANGS.map(({ x }, i) => (
        <Paper key={x} d={slab(x - 18, 164, 36, BEAM - 156, i + 2)} fill={shade.woodDark} lift={2} />
      ))}
      <Paper d={snowLine([[-226, 132], [100, 127], [420, 134], [800, 127], [1180, 134], [1500, 127], [1826, 132]], 46, 11)} fill={palette.snow} lift={3} />

      {/* The wall in front, with snow lying along it. */}
      <Paper d={slab(-190, PARAPET, 1980, 1900, 7, 0.0006)} fill={stone} lift={6} />
      {Array.from({ length: 14 }, (_, r) =>
        Array.from({ length: 10 }, (_, i) => {
          if ((i * 5 + r * 3) % 4 === 1) return null
          const width = 128 + ((i * 7 + r * 5) % 4) * 14
          const x = -150 + i * 196 + (r % 2) * 92
          if (x + width > 1770) return null
          return <path key={`${r}-${i}`} d={slab(x, 766 + r * 78, width, 52, i + r * 3 + 1, 0.02)} fill={mix(stone, 'plum', 0.08)} />
        }),
      )}
      {/* Further down the tower, only seen on a screen held upright. */}
      <Window x={730} y={1130} width={140} height={210} arched frame={shade.woodDark} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${800 + side * 330} 1206)`}>
          <Paper d={slab(-7, -46, 14, 40, 3)} fill={mix('berry', 'plum', 0.12)} lift={1} />
          {Array.from({ length: 11 }, (_, i) => (
            <Paper key={i} d={fringe(-18, 9, 20, 24, 4, i + 5, 0.5)} fill={mix('pine', 'moss', (i % 3) * 0.12)} lift={1.5} transform={`rotate(${(i * 360) / 11}) translate(0 -52) rotate(74)`} />
          ))}
          <Paper d="M0 48C-24 24 -46 32 -42 52C-40 68 -18 64 0 54C18 64 40 68 42 52C46 32 24 24 0 48Z" fill={mix('berry', 'plum', 0.12)} lift={2} />
        </g>
      ))}
      <Hill points={[[-1400, 1450], [-200, 1400], [300, 1436], [800, 1408], [1300, 1440], [1900, 1400], [3000, 1440]]} lift={8} />
      <Pine x={150} y={1514} scale={1.22} seed={31} />
      <Pine x={400} y={1530} scale={0.9} seed={33} tone={mix('pine', 'moss', 0.15)} />
      <Pine x={1430} y={1520} scale={1.24} seed={35} />
      <Hill points={[[-1400, 1530], [-100, 1500], [500, 1530], [1100, 1496], [1700, 1520], [3000, 1500]]} fill={mix('snow', '#ffffff', 0.35)} lift={8} />
      {/* After dark the lanterns reach further along the wall. */}
      <g opacity={0} data-night-only="">
        <Halo x={318} y={850} r={330} strength={0.9} />
        <Halo x={1282} y={850} r={330} strength={0.9} />
      </g>
      {/* The shelf the picture cards stand on. */}
      <g data-night={FIRELIGHT}>
      <Paper d={slab(444, 926, 712, 30, 5, 0.002)} fill={shade.woodLight} lift={5} />
      <Paper d={cut([[520, 954], [560, 954], [552, 992], [532, 992]], 3)} fill={shade.wood} lift={2} />
      <Paper d={cut([[1040, 954], [1080, 954], [1068, 992], [1048, 992]], 5)} fill={shade.wood} lift={2} />
      </g>
      <Paper d={snowLine([[-200, PARAPET - 6], [60, PARAPET - 11], [330, PARAPET - 4], [640, PARAPET - 10], [960, PARAPET - 4], [1280, PARAPET - 10], [1540, PARAPET - 5], [1800, PARAPET - 8]], 40, 23)} fill={palette.snow} lift={3} />
    </g>
  )
}
