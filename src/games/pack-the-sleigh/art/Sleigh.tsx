import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { allPacked, type Load, type Space } from '../logic.ts'
import { outline, toPath } from '../shapes.ts'
import { Gift } from './Gift.tsx'

const red = mix('berry', 'plum', 0.14)
const redDark = mix('berry', 'plum', 0.5)
const planks = mix('ginger', 'snow', 0.42)
const inside = mix('plum', 'night', 0.45)

/** Where the runners meet the snow. */
export const SNOW_AT = 706

const HULL =
  'M236 172C286 170 312 206 322 254C334 306 356 324 404 328C620 343 880 345 1060 334C1126 329 1164 318 1196 298C1216 284 1240 280 1262 292C1272 360 1250 478 1204 562C1174 616 1136 644 1080 650Q770 664 464 652C392 646 348 604 324 534C290 440 258 300 236 172Z'
const RIM =
  'M236 172C286 170 312 206 322 254C334 306 356 324 404 328C620 343 880 345 1060 334C1126 329 1164 318 1196 298C1216 284 1240 280 1262 292L1261 314C1240 304 1224 308 1206 322C1172 342 1132 351 1064 355C880 366 620 364 400 349C340 342 314 316 301 264C290 214 272 194 240 194Z'

function Curl({ x, y, flip = 1 }: { x: number; y: number; flip?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip} 1)`}>
      <Paper d={disc(0, 0, 33, 5, 0.015)} fill={palette.honey} lift={3} />
      <path d="M-15 6C-14 -14 14 -16 15 3C15 15 -1 15 0 4" fill="none" stroke={shade.wood} strokeWidth={6} strokeLinecap="round" />
    </g>
  )
}

/** The runners, their struts and the shadow on the snow. */
const Runners = memo(function Runners() {
  const far = 'M330 688H1130C1222 688 1276 656 1274 610'
  const near = 'M286 676C262 676 258 700 290 700H1130C1232 700 1292 664 1288 604C1285 572 1250 570 1246 596'
  return (
    <g>
      <path d={blob([[270, 708], [520, 698], [900, 698], [1240, 704], [1300, 716], [1100, 730], [700, 734], [380, 728]])} fill={mix('dusk', 'night', 0.3)} opacity={0.32} />
      <path d={far} fill="none" stroke={mix('ginger', 'plum', 0.75)} strokeWidth={12} strokeLinecap="round" />
      {[430, 700, 770, 1050].map((x, i) => (
        <Paper key={x} d={cut([[x - 13, 624], [x + 13, 624], [x + 9, 702], [x - 9, 702]], i + 2)} fill={shade.woodDark} lift={2} />
      ))}
      <path d={near} fill="none" stroke={shade.shadow} opacity={0.16} strokeWidth={17} strokeLinecap="round" transform="translate(3 6)" />
      <path d={near} fill="none" stroke={palette.honey} strokeWidth={17} strokeLinecap="round" />
      <path d={near} fill="none" stroke={mix('honey', 'snow', 0.45)} strokeWidth={3} strokeLinecap="round" transform="translate(-1 -5)" />
    </g>
  )
})

const Hull = memo(function Hull() {
  return (
    <g>
      <Paper d={HULL} fill={red} lift={5} />
      <path d="M322 534C346 604 392 646 464 652Q770 664 1084 650C1140 644 1178 616 1204 566C1170 608 1130 624 1080 626Q770 639 470 627C400 620 352 590 322 534Z" fill={redDark} opacity={0.55} />
      <Paper d={RIM} fill={palette.honey} lift={2} />
      {/* The plank side, where the spaces are cut. */}
      <Paper d={cut([[374, 358], [1158, 360], [1148, 618], [392, 618]], 3, 0.006)} fill={planks} lift={0} />
      <g fill={mix(planks, 'plum', 0.28)}>
        <path d={slab(382, 426, 772, 3, 2, 0.002)} />
        <path d={slab(386, 490, 762, 3, 4, 0.002)} />
        <path d={slab(390, 554, 757, 3, 6, 0.002)} />
      </g>
      <Curl x={244} y={186} />
      <Curl x={1254} y={306} flip={-1} />
    </g>
  )
})

const SEAMS = { half: (h: number) => `M${-h + 8} ${-h + 8}L${h - 8} ${h - 8}`, dome: (h: number) => `M${-h + 6} 0H${h - 6}` }

/** A cut-out: dark inside, with the thickness of the wood showing along its lower right edge. */
const Hole = memo(function Hole({ shape, size, seam, x, y }: Space) {
  const d = toPath(outline(shape, size + 10))
  const h = size / 2
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={d} fill={mix(planks, 'plum', 0.42)} transform="scale(1.035)" />
      <path d={d} fill={mix(planks, 'snow', 0.45)} transform="translate(2.5 3.5)" />
      <path d={d} fill={inside} />
      <path d={toPath(outline(shape, size))} fill={mix('plum', 'night', 0.2)} transform="translate(5 8) scale(0.95)" />
      {seam && (seam === 'half' || seam === 'dome') && (
        <path d={SEAMS[seam](h)} stroke={mix('plum', 'snow', 0.45)} strokeWidth={6} strokeDasharray="1 17" strokeLinecap="round" fill="none" />
      )}
    </g>
  )
})

export const Holes = memo(function Holes({ load }: { load: Load }) {
  return (
    <g>
      {load.spaces.map((space, i) => (
        <Hole key={i} {...space} />
      ))}
    </g>
  )
})

/** Settled presents, drawn exactly where the draggable ones came to rest. */
export const Settled = memo(function Settled({ load }: { load: Load }) {
  return (
    <g>
      {allPacked(load).map(({ present, slot }) => (
        <g key={present.id} transform={`translate(${slot.x} ${slot.y}) rotate(${slot.rotate})`}>
          <Gift shape={present.shape} size={present.size} wrap={present.wrap} />
        </g>
      ))}
    </g>
  )
})

const HEAP = [
  { y: 314, xs: [512, 770, 1020, 640], tilts: [-9, 5, 11, -4] },
  { y: 342, xs: [644, 896, 1086, 440], tilts: [7, -8, 9, -12] },
] as const

/** A load that has gone in the back: its tops show over the rim. */
export const HeapRow = memo(function HeapRow({ load, row }: { load: Load; row: number }) {
  const place = HEAP[row] ?? HEAP[0]
  return (
    <g>
      {load.presents.map(({ id, shape, size, wrap }, i) => (
        <g key={id} transform={`translate(${place.xs[i] ?? 760} ${place.y - (size - 200) * 0.3}) rotate(${place.tilts[i] ?? 0}) scale(0.86)`}>
          <Gift shape={shape} size={size} wrap={wrap} />
        </g>
      ))}
    </g>
  )
})

export { Hull, Runners }

/** The dark inside of the back wall, just showing behind the heap. */
export const Inner = memo(function Inner() {
  return <Paper d="M300 250C320 312 350 322 404 328Q740 338 1060 332C1126 328 1160 316 1196 296L1196 380H320Z" fill={redDark} lift={0} edge={false} />
})
