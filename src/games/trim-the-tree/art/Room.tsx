import { memo } from 'react'
import { blob, cut, disc, fringe, slab, snowLine } from '../../../art/cut.ts'
import { MOONLIGHT } from '../../../art/night.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Halo, Hill, Pine } from '../../../art/scenery.tsx'
import { BLEED } from '../../../core/geometry.ts'
import { TREE } from '../logic.ts'

const FLOOR = 800
const wall = mix('honey', 'snow', 0.62)
const board = mix('ginger', 'snow', 0.28)

/** The cottage sitting room, late afternoon. */
export const Room = memo(function Room() {
  return (
    <g>
      <rect {...BLEED} fill={wall} />
      {/* Panelling along the bottom of the wall. */}
      <Paper d={slab(BLEED.x, 610, BLEED.width, 200, 2, 0.0004)} fill={mix(wall, 'snow', 0.45)} lift={3} />
      {Array.from({ length: 27 }, (_, i) => (
        <path key={i} d={slab(-1350 + i * 160, 640, 118, 132, i + 1, 0.006)} fill={mix(wall, 'snow', 0.12)} />
      ))}
      <Paper d={slab(BLEED.x, 596, BLEED.width, 20, 5, 0.0004)} fill={mix(wall, 'snow', 0.7)} lift={2} />

      <rect x={BLEED.x} y={FLOOR} width={BLEED.width} height={2000} fill={board} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const y = FLOOR + 26 + i * 34 + i * i * 9
        return <path key={i} d={slab(BLEED.x, y, BLEED.width, 4 + i, i + 3, 0.0008)} fill={mix(board, 'plum', 0.28)} />
      })}
      <Paper d={slab(BLEED.x, FLOOR - 14, BLEED.width, 22, 4, 0.0004)} fill={mix(wall, 'snow', 0.7)} lift={2} />
      <Paper d={blob([[230, 946], [330, 884], [560, 856], [760, 850], [980, 862], [1170, 896], [1230, 950], [1140, 1004], [900, 1036], [640, 1040], [380, 1016], [260, 984]])} fill={mix('berry', 'plum', 0.45)} lift={2} />
      <path d={blob([[300, 946], [390, 902], [580, 880], [760, 874], [960, 884], [1110, 912], [1158, 950], [1080, 984], [880, 1008], [650, 1012], [420, 992], [330, 970]])} fill={mix('berry', 'snow', 0.55)} />
      <path d={blob([[350, 946], [430, 914], [600, 896], [760, 892], [940, 900], [1060, 922], [1104, 950], [1030, 972], [860, 990], [660, 994], [460, 978], [380, 964]])} fill={mix('berry', 'plum', 0.45)} />

      <Overhead />
      <OnTheFloor />
      <View />
      {/* The little table for the light switch. */}
      <Paper d={cut([[104, 760], [124, 760], [118, 936], [98, 936]], 3)} fill={shade.woodDark} lift={3} />
      <Paper d={cut([[336, 760], [356, 760], [364, 936], [344, 936]], 5)} fill={shade.woodDark} lift={3} />
      <Paper d={slab(84, 764, 292, 44, 7)} fill={shade.wood} lift={3} />
      <Paper d={slab(66, 742, 328, 26, 6)} fill={shade.woodLight} lift={4} />
      {/* The flex, from the back of the switch box, over the edge and up into the branches. */}
      <path d="M300 706C372 700 396 742 398 800C400 884 436 898 482 880C536 858 520 790 560 740" fill="none" stroke={shade.shadow} opacity={0.14} strokeWidth={7} strokeLinecap="round" transform="translate(4 6)" />
      <path d="M300 706C372 700 396 742 398 800C400 884 436 898 482 880C536 858 520 790 560 740" fill="none" stroke={mix('pine', 'night', 0.5)} strokeWidth={7} strokeLinecap="round" />
      {/* The light of the tree, once it's the only light. */}
      <g opacity={0} data-night-only="">
        <Halo x={TREE.x} y={500} r={760} strength={1.5} />
        <Halo x={TREE.x} y={944} r={640} ry={150} strength={1.2} />
      </g>
    </g>
  )
})

/** High on the wall, for a screen held upright: beams, a swag of fir and a shelf of old favourites. Above y = -100. */
const Overhead = memo(function Overhead() {
  const beam = mix(shade.wood, 'snow', 0.12)
  const swag = [-1200, -680, -160, 360, 880, 1400, 1920]
  const jug = mix('dusk', 'haze', 0.3)
  return (
    <g>
      <rect x={BLEED.x} y={BLEED.y} width={BLEED.width} height={1060} fill={mix(wall, 'snow', 0.45)} />
      {[-300, 180, 660, 1140, 1620].map((x, i) => (
        <Paper key={x} d={slab(x, BLEED.y, 74, 1072, i + 2, 0.002)} fill={beam} lift={4} />
      ))}
      <Paper d={slab(BLEED.x, -452, BLEED.width, 46, 3, 0.0004)} fill={beam} lift={5} />
      {swag.map((x) => (
        <g key={x} transform={`translate(${x} -410)`}>
          {Array.from({ length: 14 }, (_, i) => {
            const t = (i + 0.5) / 14
            const [cx, cy] = [520 * t, 300 * t * (1 - t)]
            return <Paper key={i} d={fringe(-22, 12, 26, 32, 4, i + 3, 0.5)} fill={mix('pine', 'moss', (i % 3) * 0.12)} lift={1.5} transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${((0.5 - t) * -44).toFixed(1)})`} />
          })}
          {[0.2, 0.5, 0.8].map((t, i) => (
            <Paper key={t} d={disc(520 * t, 300 * t * (1 - t) + 16, 12, i + 2)} fill={mix('berry', 'plum', 0.1)} lift={1.5} />
          ))}
          <Paper d="M0 -4C-26 -30 -50 -22 -46 0C-44 18 -20 14 0 2C20 14 44 18 46 0C50 -22 26 -30 0 -4ZM-6 2L-26 56L-10 50L0 6L10 50L26 56L6 2Z" fill={mix('berry', 'plum', 0.12)} lift={2.5} />
        </g>
      ))}

      {/* A picture of the hills. */}
      <Paper d={slab(88, -276, 296, 158, 4, 0.006)} fill={shade.woodLight} lift={4} />
      <path d={slab(106, -258, 260, 122, 5, 0.004)} fill={mix('dusk', 'haze', 0.55)} />
      <path d="M106 -178Q160 -214 220 -186Q290 -226 366 -190V-136H106Z" fill={mix('dusk', 'haze', 0.15)} />
      <path d="M106 -154Q190 -186 262 -158Q316 -172 366 -160V-136H106Z" fill={palette.snow} />
      <path d={disc(320, -226, 13, 3)} fill={palette.snow} />

      <Paper d={slab(1040, -138, 440, 20, 6, 0.003)} fill={shade.woodLight} lift={4} />
      {[[1066, 28, 96, 'pine'], [1096, 24, 110, 'berry'], [1122, 32, 90, 'dusk'], [1156, 22, 102, 'plum']].map(([x, w, h, tone], i) => (
        <g key={i}>
          <Paper d={slab(Number(x), -138 - Number(h), Number(w), Number(h), i + 2, 0.006)} fill={mix(String(tone), 'snow', 0.14)} lift={2} />
          <path d={slab(Number(x) + 3, -138 - Number(h) + 16, Number(w) - 6, 5, i + 4)} fill={palette.honey} />
        </g>
      ))}
      <Paper d={blob([[1270, -138], [1254, -168], [1262, -200], [1282, -218], [1280, -240], [1322, -242], [1322, -218], [1342, -198], [1348, -166], [1332, -138]])} fill={jug} lift={3} />
      <path d="M1344 -212C1376 -214 1374 -166 1344 -166" fill="none" stroke={jug} strokeWidth={10} strokeLinecap="round" />
      <path d={blob([[1262, -182], [1300, -174], [1344, -182], [1345, -170], [1300, -162], [1260, -170]])} fill={palette.snow} />
      <Paper d={disc(1428, -162, 24, 3)} fill={mix('honey', 'ginger', 0.35)} lift={2.5} />
      <path d="M1428 -184L1430 -196" stroke={shade.woodDark} strokeWidth={5} strokeLinecap="round" />
    </g>
  )
})

/** Down on the boards, for a screen held upright: the box the decorations came out of, and warm slippers. Below y = 1100. */
const OnTheFloor = memo(function OnTheFloor() {
  const box = mix('ginger', 'snow', 0.42)
  const slipper = mix('dusk', 'haze', 0.2)
  return (
    <g>
      <g transform="translate(250 1420)">
        <path d={blob([[-190, 4], [0, -12], [200, 0], [230, 22], [20, 36], [-180, 24]])} fill={shade.shadow} opacity={0.14} />
        <Paper d={cut([[-176, -150], [-250, -196], [-242, -210], [-160, -168]], 3)} fill={mix(box, 'ginger', 0.25)} lift={2} />
        <Paper d={cut([[176, -150], [246, -204], [238, -216], [160, -168]], 5)} fill={mix(box, 'ginger', 0.25)} lift={2} />
        <path d={slab(-168, -168, 336, 60, 2)} fill={mix('ginger', 'plum', 0.6)} />
        {/* Tissue paper, and a couple left for next year. */}
        <Paper d={blob([[-158, -120], [-136, -186], [-96, -168], [-60, -204], [-18, -172], [30, -198], [70, -166], [116, -192], [156, -120]])} fill={palette.snow} lift={2} />
        <Paper d={disc(-70, -168, 34, 4, 0.015)} fill={mix('plum', 'berry', 0.3)} lift={2} />
        <Paper d={disc(52, -164, 30, 6, 0.015)} fill={mix('moss', 'pine', 0.2)} lift={2} />
        <Paper d={cut([[-178, -146], [178, -148], [168, 14], [-168, 14]], 4, 0.008)} fill={box} lift={4} />
        <path d={slab(-18, -146, 36, 158, 6)} fill={mix(box, 'snow', 0.4)} />
      </g>
      {[[1140, 1448, -10], [1290, 1462, 8]].map(([x, y, lean]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${lean})`}>
          <Paper d={blob([[-46, -64], [-34, -112], [0, -128], [34, -112], [46, -64], [42, 10], [48, 60], [26, 96], [-26, 96], [-48, 60], [-42, 10]])} fill={slipper} lift={3} />
          <path d={blob([[-28, 20], [0, 8], [28, 20], [32, 56], [18, 80], [-18, 80], [-32, 56]])} fill={mix('plum', 'night', 0.35)} />
          <Paper d={blob([[-48, 14], [-24, -4], [0, -8], [24, -4], [48, 14], [38, 30], [0, 16], [-38, 30]])} fill={palette.snow} lift={1.5} />
        </g>
      ))}
    </g>
  )
})

/** The window over the table: dusk outside, warm wood round it. Pip stands on the sill. */
const View = memo(function View() {
  return (
    <g>
      <clipPath id="tree-window">
        <path d={slab(100, 180, 260, 330, 2)} />
      </clipPath>
      <Paper d={slab(80, 160, 300, 370, 3)} fill={shade.woodLight} lift={5} />
      {/* Moonlight out there, whatever the lamps do in here. */}
      <g clipPath="url(#tree-window)" data-night={MOONLIGHT}>
        <rect x={90} y={170} width={290} height={350} fill={mix('dusk', 'night', 0.35)} />
        <path d={disc(290, 250, 30, 4)} fill={palette.snow} data-night="lit" />
        <g transform="translate(90 400) scale(0.5)">
          <Hill points={[[-20, 0], [120, -60], [300, -20], [460, -70], [620, -30]]} fill={mix('dusk', 'haze', 0.4)} />
          <Hill points={[[-20, 90], [160, 40], [360, 70], [620, 20]]} fill={palette.snow} />
        </g>
        <Pine x={148} y={468} scale={0.42} seed={3} />
        <Pine x={206} y={452} scale={0.28} seed={5} tone={mix('pine', 'dusk', 0.35)} />
      </g>
      <Paper d={slab(224, 176, 12, 340, 4)} fill={shade.woodLight} lift={1.5} />
      <Paper d={slab(96, 320, 268, 12, 5)} fill={shade.woodLight} lift={1.5} />
      <path d={snowLine([[104, 512], [180, 508], [224, 512]], 15, 4)} fill={palette.snow} />
      <path d={snowLine([[236, 512], [300, 507], [358, 512]], 15, 7)} fill={palette.snow} />
      <Paper d={slab(56, 520, 348, 28, 6)} fill={shade.woodLight} lift={4} />
    </g>
  )
})

export const PEG = { columns: [1140, 1302, 1464], rails: [186, 396, 606] } as const

/** A painted peg board on the wall. Decorations hang 72 below each peg. */
export const PegRails = memo(function PegRails() {
  return (
    <g>
      <Paper d={slab(1050, 138, 504, 632, 9, 0.004)} fill={mix('dusk', 'haze', 0.3)} lift={6} />
      {PEG.rails.map((y, r) => (
        <g key={y}>
          <Paper d={slab(1036, y - 26, 532, 38, r + 3, 0.004)} fill={shade.woodLight} lift={4} />
          {PEG.columns.map((x, c) => (
            <Paper key={x} d={disc(x, y - 6, 13, r + c + 1)} fill={shade.woodDark} lift={2.5} />
          ))}
        </g>
      ))}
    </g>
  )
})

const BOX = cut([[-88, -62], [88, -64], [92, 76], [-92, 76]], 4, 0.012)
/** The lid, shut over the button and stood up behind it. */
const LID = cut([[-76, -61], [76, -62], [78, 63], [-78, 64]], 7, 0.01)

/**
 * The big friendly light switch, drawn around 0,0. Until it's ready a wooden lid is shut over the button, with a
 * sleeping bulb on it; then the lid swings up and there's the button.
 */
export const Switch = memo(function Switch({ on, ready }: { on: boolean; ready: boolean }) {
  const box = mix('dusk', 'haze', 0.35)
  const bulb = blob([[0, -33], [19, -26], [25, -7], [15, 9], [8, 18], [-8, 18], [-15, 9], [-25, -7], [-19, -26]])
  return (
    <g>
      <g className="fade" style={{ opacity: ready ? 1 : 0 }}>
        <Paper d={cut([[-72, -106], [72, -107], [76, -58], [-76, -58]], 5, 0.012)} fill={shade.wood} lift={2} />
      </g>
      <Paper d={BOX} fill={box} lift={5} />
      <Paper d={disc(0, 6, 60, 3, 0.015)} fill={mix('dusk', 'night', 0.4)} lift={0} edge={false} />
      <Paper d={disc(0, on ? 9 : 2, 51, 5, 0.015)} fill={on ? palette.honey : palette.snow} lift={on ? 1 : 4} />
      <g transform={`translate(0 ${on ? 11 : 4})`}>
        <path d={bulb} fill={on ? palette.snow : palette.honey} />
        <path d={slab(-9, 19, 18, 13, 3)} fill={shade.woodDark} />
      </g>
      <g className="fade" style={{ opacity: ready ? 0 : 1 }} transform="translate(0 6)">
        <Paper d={LID} fill={shade.woodLight} lift={3} />
        <g fill={shade.wood}>
          <path d={bulb} transform="scale(1.1)" />
          <path d={slab(-10, 21, 20, 14, 3)} />
        </g>
        <path d="M-16 -9Q-9 -2 -3 -9M3 -9Q9 -2 16 -9" fill="none" stroke={shade.woodDark} strokeWidth={3.5} strokeLinecap="round" />
        <Paper d={slab(-50, -70, 22, 16, 2)} fill={palette.honey} lift={1} />
        <Paper d={slab(28, -70, 22, 16, 3)} fill={palette.honey} lift={1} />
      </g>
    </g>
  )
})
