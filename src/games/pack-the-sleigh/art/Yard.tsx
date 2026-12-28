import { memo } from 'react'
import { House } from '../../../art/buildings.tsx'
import { blob, cut, disc, ridge, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Fence, Halo, Hill, Pine } from '../../../art/scenery.tsx'
import { BLEED } from '../../../core/geometry.ts'

const snowFar = mix('snow', 'haze', 0.8)
const snowMid = mix('snow', 'haze', 0.42)
const cloth = mix('moss', 'pine', 0.18)

const strips: [points: [number, number][], fill: string][] = [
  // Only an upright iPad sees this high.
  [[[-1400, -300], [-300, -260], [420, -310], [1100, -262], [1800, -300], [3000, -270]], mix('dusk', 'haze', 0.08)],
  [[[-1400, 70], [-400, 40], [200, 84], [760, 44], [1240, 86], [1800, 50], [3000, 80]], mix('dusk', 'haze', 0.38)],
  [[[-1400, 160], [-300, 178], [320, 142], [860, 176], [1400, 140], [1900, 172], [3000, 150]], mix('haze', 'snow', 0.12)],
  [[[-1400, 232], [-200, 214], [420, 244], [980, 212], [1480, 240], [2100, 214], [3000, 236]], mix('haze', mix('berry', 'snow', 0.66), 0.55)],
  [[[-1400, 286], [-300, 270], [300, 294], [900, 268], [1500, 290], [2200, 270], [3000, 288]], mix('honey', 'snow', 0.5)],
]

/** Outside the barn, late afternoon, with the way over the hills. */
export const Yard = memo(function Yard() {
  return (
    <g>
      <rect {...BLEED} fill={mix('dusk', 'night', 0.22)} />
      {strips.map(([points, fill], i) => (
        // The last of the sunset stays along the hills when evening falls.
        <g key={i} data-night={i > 2 ? mix(mix('berry', 'snow', 0.42), 'dusk', 0.22) : undefined}>
          <path d={ridge(points, 2600)} fill={shade.shadow} opacity={0.07} transform="translate(2 -6)" />
          <path d={ridge(points, 2600)} fill={fill} />
        </g>
      ))}
      {/* Clouds and first stars, high up. Only an upright iPad sees them. */}
      {[[210, -430], [470, -350], [700, -470], [980, -390], [1240, -480], [1420, -360], [90, -340]].map(([x = 0, y = 0], i) => (
        <path key={i} d={disc(x, y, 3.5 + (i % 3), i + 1, 0.2)} fill={palette.snow} opacity={0.6} data-night="lit" />
      ))}
      <Paper d={blob([[150, -120], [240, -158], [350, -150], [430, -184], [560, -168], [650, -126], [540, -106], [360, -102], [230, -104]])} fill={mix('dusk', 'haze', 0.34)} lift={3} edge={false} />
      <Paper d={blob([[930, -226], [1030, -258], [1130, -250], [1230, -280], [1360, -258], [1440, -222], [1310, -206], [1100, -204]])} fill={mix('dusk', 'haze', 0.24)} lift={3} edge={false} />
      <Halo x={760} y={150} r={170} strength={1.1} tone={palette.snow} />
      <path d={disc(760, 150, 44, 4, 0.015)} fill={mix('snow', 'honey', 0.2)} data-night="lit" />
      <Hill points={[[-1400, 330], [-400, 300], [120, 346], [560, 312], [900, 352], [1200, 326], [1700, 352], [2300, 310], [3000, 340]]} fill={mix('dusk', 'haze', 0.55)} lift={5} />
      {[[520, 330, 0.24], [566, 326, 0.3], [640, 332, 0.22], [820, 352, 0.26], [1424, 350, 0.3], [1480, 354, 0.22], [1570, 356, 0.28], [1760, 350, 0.3]].map(([x = 0, y = 0, scale = 0.3], i) => (
        <Pine key={i} x={x} y={y + 8} scale={scale} seed={i + 2} tone={mix('pine', 'dusk', 0.5)} snow={false} />
      ))}
      <Hill points={[[-1400, 470], [-300, 420], [300, 470], [700, 452], [960, 392], [1180, 364], [1400, 386], [1760, 440], [2300, 400], [3000, 430]]} fill={snowFar} />
      {/* The way the sleigh will go. */}
      <path d={blob([[1120, 368], [1240, 366], [1236, 400], [1300, 450], [1330, 540], [1240, 660], [900, 720], [860, 640], [1130, 540], [1170, 450], [1140, 400]])} fill={mix('snow', 'haze', 0.45)} />
      <Pine x={1490} y={440} scale={0.62} seed={4} tone={mix('pine', 'dusk', 0.22)} />
      <Pine x={1586} y={470} scale={0.8} seed={7} tone={mix('pine', 'dusk', 0.12)} />
      <Pine x={630} y={478} scale={0.5} seed={3} tone={mix('pine', 'dusk', 0.25)} />
      <Hill points={[[-1400, 600], [-400, 560], [200, 590], [700, 600], [1100, 566], [1500, 590], [2100, 560], [3000, 600]]} fill={snowMid} />
      <Pine x={-60} y={640} scale={1.5} seed={6} />
      <g transform="translate(236 640) scale(1.62)">
        <House building="barn" lit sleighOut />
      </g>
      <Hill points={[[-1400, 700], [-300, 660], [200, 676], [800, 662], [1400, 672], [2000, 650], [3000, 690]]} lift={4} />
      <path d={ridge([[-1400, 962], [-300, 930], [300, 958], [900, 966], [1500, 944], [2200, 966], [3000, 940]], 2600)} fill={mix('snow', '#ffffff', 0.35)} />
      <Nearer />
    </g>
  )
})

/** The near end of the yard, for a screen held upright: a fence, young firs and a hare's tracks. Below y = 1100. */
function Nearer() {
  return (
    <g>
      <Hill points={[[-1400, 1230], [-200, 1196], [360, 1232], [860, 1204], [1400, 1236], [3000, 1200]]} fill={mix('snow', 'haze', 0.16)} lift={7} />
      <Fence x={-300} y={1300} width={760} />
      <Fence x={1130} y={1306} width={800} />
      <g fill={mix('snow', 'haze', 0.85)}>
        {[[640, 1540], [704, 1470], [752, 1396], [792, 1326], [824, 1262]].map(([x = 0, y = 0], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${32 - i * 3}) scale(${1.25 - i * 0.12})`}>
            <path d={disc(-11, -16, 7, 2) + disc(11, -16, 7, 3) + blob([[-9, 6], [-3, 14], [-4, 30], [-10, 32], [-14, 20]]) + blob([[9, 6], [14, 20], [10, 32], [4, 30], [3, 14]])} />
          </g>
        ))}
      </g>
      <Pine x={170} y={1570} scale={1.35} seed={41} />
      <Pine x={420} y={1590} scale={0.86} seed={43} tone={mix('pine', 'moss', 0.15)} />
      <Pine x={1440} y={1580} scale={1.45} seed={45} />
      <Hill points={[[-1400, 1590], [-100, 1540], [560, 1596], [1100, 1560], [1700, 1580], [3000, 1540]]} fill={mix('snow', '#ffffff', 0.35)} lift={7} />
    </g>
  )
}

/** The picnic blanket the presents wait on. It's put away as the sleigh leaves. */
export const Cloth = memo(function Cloth() {
  const cream = mix(cloth, 'snow', 0.5)
  return (
    <g>
      <path d={Array.from({ length: 58 }, (_, i) => slab(294 + i * 21.7, 936, 9, 17, i + 1)).join('')} fill={cream} />
      <Paper d={cut([[350, 764], [1506, 762], [1560, 940], [290, 942]], 6, 0.006)} fill={cloth} lift={2} />
      <path d={cut([[343, 786], [1513, 784], [1518, 800], [338, 802]], 3, 0.004)} fill={cream} opacity={0.7} />
      <path d={cut([[304, 902], [1548, 900], [1553, 918], [298, 920]], 4, 0.004)} fill={cream} opacity={0.7} />
    </g>
  )
})

/** Where the sleigh has been: two runner lines from the yard, round and up the hill. */
export const Tracks = memo(function Tracks() {
  return (
    <g fill="none" stroke={mix('dusk', 'night', 0.3)} strokeLinecap="round" opacity={0.5}>
      <path d="M885 711C970 702 1050 672 1150 634C1240 598 1236 540 1160 492" strokeWidth={7} />
      <path d="M900 740C1010 730 1100 696 1200 648C1300 602 1286 534 1200 484" strokeWidth={8} />
    </g>
  )
})
