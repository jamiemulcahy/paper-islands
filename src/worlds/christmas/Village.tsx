import { memo, useSyncExternalStore } from 'react'
import { blob, cut, disc, random } from '../../art/cut.ts'
import { House } from '../../art/buildings.tsx'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Fence, Halo, Hill, Pine, Signpost } from '../../art/scenery.tsx'
import { useChildName } from '../../core/name.ts'
import { BLEED } from '../../core/geometry.ts'
import type { Building } from '../../core/game.ts'
import { gameIn } from '../../app/registry.ts'

interface Plot {
  x: number
  y: number
  scale: number
  /** The touchable area, in stage units. */
  hit: { x: number; y: number; width: number; height: number }
  /** Where something she made can stand, and how big. Keepsakes draw on 0,0 and stand on y. */
  keepsake: { x: number; y: number; scale: number }
}

export const PLOTS: Record<Building, Plot> = {
  cottage: { x: 300, y: 742, scale: 1.12, hit: { x: 110, y: 410, width: 380, height: 370 }, keepsake: { x: 552, y: 806, scale: 0.86 } },
  bakery: { x: 838, y: 594, scale: 0.84, hit: { x: 690, y: 300, width: 310, height: 320 }, keepsake: { x: 1012, y: 692, scale: 0.55 } },
  barn: { x: 1270, y: 770, scale: 1.06, hit: { x: 1070, y: 440, width: 400, height: 360 }, keepsake: { x: 1050, y: 826, scale: 0.85 } },
  chapel: { x: 1112, y: 424, scale: 0.66, hit: { x: 1010, y: 130, width: 204, height: 306 }, keepsake: { x: 1232, y: 432, scale: 0.55 } },
}

export const SIGN = { x: 800, y: 900 } as const

const snowNear = palette.snow
const snowMid = mix('snow', 'haze', 0.48)
const snowFar = mix('snow', 'haze', 0.85)

/** The village at dusk: one picture, drawn once, behind everything that moves. */
export const Village = memo(function Village({ asleep }: { asleep: boolean }) {
  const name = useChildName()
  return (
    <g>
      <Sky />
      <Hill points={[[-1400, 430], [-700, 350], [-200, 392], [160, 340], [470, 388], [760, 336], [1060, 380], [1420, 316], [1800, 384], [2400, 340], [3000, 430]]} fill={mix('dusk', 'haze', 0.3)} lift={5} />
      <Forest y={372} from={-300} to={1900} seed={4} tone={mix('dusk', 'pine', 0.3)} scale={0.24} />
      <Hill points={[[-1400, 480], [-500, 400], [40, 436], [360, 396], [680, 440], [980, 416], [1210, 398], [1460, 408], [1900, 460], [3000, 420]]} fill={snowFar} lift={6} />
      <Pine x={988} y={432} scale={0.4} seed={8} tone={mix('pine', 'dusk', 0.3)} />
      <Pine x={1392} y={420} scale={0.5} seed={3} tone={mix('pine', 'dusk', 0.25)} />
      <Pine x={1456} y={430} scale={0.36} seed={5} tone={mix('pine', 'dusk', 0.35)} />
      <Pine x={420} y={424} scale={0.4} seed={9} tone={mix('pine', 'dusk', 0.35)} />
      <Pine x={490} y={432} scale={0.52} seed={12} tone={mix('pine', 'dusk', 0.25)} />
      <Pine x={556} y={436} scale={0.34} seed={14} tone={mix('pine', 'dusk', 0.35)} />
      <Dwelling building="chapel" asleep={asleep} />
      <Keep building="chapel" />

      <Hill points={[[-1400, 620], [-500, 560], [0, 600], [360, 590], [640, 556], [860, 548], [1100, 566], [1400, 600], [1800, 560], [3000, 620]]} fill={snowMid} lift={7} />
      <Path />
      <Pine x={664} y={582} scale={0.62} seed={21} tone={mix('pine', 'dusk', 0.12)} />
      <Dwelling building="bakery" asleep={asleep} />
      <Keep building="bakery" />

      <Hill points={[[-1400, 760], [-400, 700], [60, 716], [330, 722], [560, 762], [720, 830], [900, 850], [1060, 790], [1260, 748], [1520, 752], [1900, 700], [3000, 780]]} fill={snowNear} lift={8} />
      <NearPath />
      <Pine x={64} y={742} scale={1.12} seed={2} />
      <Pine x={1556} y={762} scale={1.02} seed={6} />
      <Dwelling building="cottage" asleep={asleep} />
      <Keep building="cottage" />
      <Dwelling building="barn" asleep={asleep} />
      <Keep building="barn" />
      <Fence x={1478} y={850} width={420} />
      <Fence x={-330} y={842} width={430} />
      {/* At night it has Pip's lantern to light it. */}
      <g data-night={mix('honey', 'snow', 0.68)}>
        <Signpost x={SIGN.x} y={SIGN.y} text={name} />
      </g>
      <Hill points={[[-1400, 960], [-300, 900], [120, 926], [480, 968], [820, 978], [1180, 964], [1500, 918], [1900, 930], [3000, 960]]} fill={mix('snow', '#ffffff', 0.35)} lift={8} />
      <Footprints />
      <Sprig x={250} y={1010} />
      <Sprig x={1392} y={1000} flip />
      {/* Only seen on a screen held upright. */}
      <Hill points={[[-1400, 1260], [-200, 1190], [300, 1236], [900, 1180], [1500, 1232], [3000, 1180]]} fill={mix('snow', 'haze', 0.16)} lift={8} />
      <Pond />
      <Pine x={196} y={1580} scale={1.5} seed={31} />
      <Pine x={452} y={1640} scale={1.1} seed={33} tone={mix('pine', 'moss', 0.15)} />
      <Pine x={1430} y={1610} scale={1.56} seed={35} />
      <Hill points={[[-1400, 1640], [-100, 1570], [500, 1640], [1100, 1590], [1700, 1620], [3000, 1560]]} fill={mix('snow', '#ffffff', 0.35)} lift={8} />
      <Pine x={-190} y={960} scale={1.7} seed={7} tone={mix('pine', 'night', 0.25)} />
      <Pine x={1800} y={980} scale={1.7} seed={11} tone={mix('pine', 'night', 0.25)} />
    </g>
  )
})

const never = () => () => undefined

function Dwelling({ building, asleep }: { building: Building; asleep: boolean }) {
  const { x, y, scale } = PLOTS[building]
  const game = gameIn(building)
  const out = useSyncExternalStore(game?.kept?.subscribe ?? never, () => game?.kept?.isOut() ?? false)
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <House building={building} lit={!asleep && game !== undefined} evening={asleep} sleighOut={out} />
    </g>
  )
}

function Keep({ building }: { building: Building }) {
  const Keepsake = gameIn(building)?.Keepsake
  const { x, y, scale } = PLOTS[building].keepsake
  return (
    Keepsake && (
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <Keepsake />
      </g>
    )
  )
}

/** Torn strips of evening, darkest at the top, with a last blush over the hills. */
function Sky() {
  const strips: [points: [number, number][], fill: string][] = [
    [[[-1400, 30], [-600, 70], [0, 36], [420, 78], [860, 30], [1300, 74], [1800, 26], [3000, 70]], mix('dusk', 'night', 0.42)],
    [[[-1400, 160], [-500, 124], [80, 168], [520, 130], [980, 172], [1420, 130], [1900, 166], [3000, 140]], mix('dusk', 'night', 0.08)],
    [[[-1400, 222], [-400, 250], [200, 212], [640, 250], [1080, 214], [1500, 246], [2000, 216], [3000, 250]], mix('dusk', 'haze', 0.5)],
    [[[-1400, 280], [-300, 292], [240, 268], [700, 292], [1180, 264], [1600, 290], [2200, 268], [3000, 290]], mix('haze', mix('berry', 'snow', 0.62), 0.55)],
    [[[-1400, 330], [-300, 322], [240, 326], [700, 316], [1180, 326], [1600, 312], [2200, 330], [3000, 320]], mix(mix('snow', 'berry', 0.24), 'honey', 0.3)],
  ]
  const next = random(12)
  return (
    <g>
      <rect {...BLEED} fill={mix('night', 'dusk', 0.22)} />
      {Array.from({ length: 34 }, (_, i) => (
        <path key={i} d={disc(-900 + next() * 3400, -900 + next() * 960, 2.2 + next() * 2, i + 1, 0.2)} fill={palette.snow} opacity={0.55} data-night="lit" />
      ))}
      {strips.map(([points, fill], i) => (
        <Hill key={i} points={points} fill={fill} lift={5} />
      ))}
      {/* Long clouds, high up. Only an upright screen sees them. */}
      <g>
        <Paper d={blob([[170, -210], [250, -244], [360, -238], [430, -262], [540, -248], [620, -216], [540, -200], [380, -196], [260, -194]])} fill={mix('dusk', 'night', 0.38)} lift={3} edge={false} />
        <Paper d={blob([[960, -350], [1050, -380], [1150, -372], [1240, -396], [1350, -376], [1420, -346], [1300, -334], [1120, -332]])} fill={mix('dusk', 'night', 0.46)} lift={3} edge={false} />
      </g>
      {/* A low moon, upper left, where the light comes from. */}
      <Halo x={236} y={170} r={210} tone={palette.snow} />
      <path d={disc(236, 170, 47, 3, 0.02)} fill={mix('snow', 'honey', 0.18)} data-night="lit" />
    </g>
  )
}

/** A far-off tree line. Flat shapes only. */
function Forest({ y, from, to, seed, tone, scale }: { y: number; from: number; to: number; seed: number; tone: string; scale: number }) {
  const next = random(seed)
  const trees: string[] = []
  for (let x = from; x < to; x += 34 + next() * 60) {
    const h = (170 + next() * 130) * scale
    const w = h * 0.34
    const base = y + 14 + Math.sin(x / 190) * 26
    trees.push(cut([[x - w, base], [x - w * 0.45, base - h * 0.45], [x - w * 0.6, base - h * 0.45], [x, base - h], [x + w * 0.6, base - h * 0.45], [x + w * 0.45, base - h * 0.45], [x + w, base]], Math.round(x)))
  }
  return <path d={trees.join('')} fill={tone} />
}

/** The trodden way, from the bakery up to the chapel. */
function Path() {
  return (
    <g fill={shade.snowDeep}>
      <path d={blob([[1104, 424], [1122, 424], [1130, 462], [1096, 508], [1040, 548], [996, 592], [962, 640], [880, 640], [926, 580], [1000, 522], [1070, 480], [1096, 450]])} opacity={0.75} />
    </g>
  )
}

/** And on down past the signpost. */
function NearPath() {
  return (
    <g fill={mix('snow', 'haze', 0.5)}>
      <path d={blob([[880, 846], [966, 822], [1000, 880], [980, 940], [1040, 1010], [700, 1010], [820, 950], [880, 900]])} opacity={0.8} />
      <path d={blob([[376, 748], [440, 750], [560, 826], [720, 880], [840, 900], [820, 940], [640, 910], [480, 846], [388, 782]])} opacity={0.7} />
      <path d={blob([[1210, 780], [1320, 780], [1290, 830], [1130, 876], [1000, 900], [980, 870], [1120, 836], [1200, 806]])} opacity={0.7} />
    </g>
  )
}

/** A frozen pond with a few reeds, below the village on an upright screen. */
function Pond() {
  return (
    <g>
      <path d={blob([[560, 1380], [700, 1330], [900, 1318], [1090, 1340], [1180, 1392], [1120, 1446], [920, 1474], [700, 1462], [580, 1428]])} fill={mix('snow', '#ffffff', 0.5)} />
      <path d={blob([[588, 1386], [716, 1346], [900, 1336], [1074, 1356], [1148, 1396], [1094, 1434], [914, 1456], [716, 1446], [608, 1420]])} fill={mix('haze', 'dusk', 0.18)} />
      <path d={blob([[690, 1382], [800, 1362], [930, 1360], [860, 1374], [760, 1388]])} fill={mix('haze', 'snow', 0.5)} />
      <path d={blob([[850, 1424], [960, 1412], [1050, 1398], [1000, 1424], [910, 1434]])} fill={mix('haze', 'snow', 0.35)} />
      {[[1096, 1366, 0], [1122, 1376, 4], [1146, 1392, 9], [610, 1410, -6], [630, 1424, -2]].map(([x = 0, y = 0, lean = 0], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${lean})`}>
          <Paper d={cut([[-2.5, 0], [-1.5, -84 - (i % 3) * 14], [1.5, -84 - (i % 3) * 14], [2.5, 0]], i + 1)} fill={shade.wood} lift={1} edge={false} />
          <Paper d={blob([[0, -112 - (i % 3) * 14], [7, -100 - (i % 3) * 14], [6, -72 - (i % 3) * 14], [0, -64 - (i % 3) * 14], [-6, -72 - (i % 3) * 14], [-7, -100 - (i % 3) * 14]])} fill={shade.woodDark} lift={1.5} />
        </g>
      ))}
    </g>
  )
}

/** Pip has been down the path already. Small bird tracks across the near snow. */
function Footprints() {
  return (
    <g fill={mix('snow', 'haze', 0.75)}>
      {Array.from({ length: 11 }, (_, i) => {
        const x = 842 + i * 34 + (i % 2) * 8
        const y = 1012 + i * 9 + (i % 2) * 15 + i * i * 0.5
        return <path key={i} transform={`translate(${x} ${y}) rotate(${104 + i * 2})`} d="M-2 0L-9 -13L-5 -14L0 -5L-1.500 -18L2.500 -18L1.500 -5L6 -14L10 -13L2 0L1.500 7L-1.500 7Z" />
      })}
    </g>
  )
}

/** A sprig of berries poking through the snow, for the two near corners. */
function Sprig({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  const stems = ['M0 0Q-8 -50 -40 -84L-36 -88Q-3 -56 4 0Z', 'M0 0Q8 -60 26 -112L31 -110Q15 -58 6 0Z', 'M2 0Q24 -36 62 -56L64 -51Q30 -32 8 0Z']
  const berries = [[-40, -88], [-24, -66], [28, -116], [16, -84], [36, -92], [64, -56], [44, -42], [-10, -40]] as const
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1.1 : 1.1} 1.1)`}>
      {stems.map((d) => (
        <Paper key={d} d={d} fill={shade.woodDark} lift={1.5} edge={false} />
      ))}
      {berries.map(([bx, by], i) => (
        <Paper key={i} d={disc(bx, by, 8.5, i + 2)} fill={mix('berry', 'plum', 0.12)} lift={1.5} />
      ))}
      <Paper d={blob([[-46, 14], [-24, -8], [10, -14], [44, -6], [58, 14], [6, 24]])} fill={mix('snow', '#ffffff', 0.35)} lift={0} />
    </g>
  )
}
