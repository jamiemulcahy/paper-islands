import { Fragment, memo, type ReactNode } from 'react'
import { blob, disc, random, slab, type XY } from '../art/cut.ts'
import { mix, palette, shade } from '../art/palette.ts'
import { Paper } from '../art/Paper.tsx'
import { Halo, Hill, Star } from '../art/scenery.tsx'
import { BLEED } from '../core/geometry.ts'
import { useChildName } from '../core/name.ts'
import { PICTURE, seaRows, type Layout, type SeaBand, type SeaRow } from './start-layout.ts'

const LEFT = -1400
const RIGHT = 3000
const BOTTOM = 2500

/** The moving sea repeats after this far, so it never runs out. */
export const REPEAT = 800

interface Reach {
  left: number
  right: number
  bottom: number
  repeats?: boolean
}
const WHOLE: Reach = { left: LEFT, right: RIGHT, bottom: BOTTOM }

/** One torn strip of sea: shallow scoops that meet in small crests, as in a toy theatre. */
function waveEdge(y: number, width: number, dip: number, seed: number, { left, right, bottom, repeats }: Reach): string {
  const next = random(seed)
  const scoop = () => ({ w: width * (0.82 + next() * 0.36), rise: (next() - 0.5) * dip * 0.5 })
  let x = repeats ? left : left - next() * width
  let d = `M${Math.round(x)} ${bottom}L${Math.round(x)} ${y}`
  const add = (w: number, rise: number) => {
    // Leaning a little, so the crests look blown from the left.
    d += `C${Math.round(x + w * 0.2)} ${Math.round(y + dip)} ${Math.round(x + w * 0.7)} ${Math.round(y + dip * 1.25)} ${Math.round(x + w)} ${Math.round(y + rise)}`
    x += w
  }
  if (repeats) {
    const scoops = Array.from({ length: Math.round(REPEAT / width) }, scoop)
    const fit = REPEAT / scoops.reduce((sum, { w }) => sum + w, 0)
    while (x < right) for (const { w, rise } of scoops) add(w * fit, rise)
  } else {
    while (x < right) {
      const { w, rise } = scoop()
      add(w, rise)
    }
  }
  return `${d}L${Math.round(x)} ${bottom}Z`
}

function Wave({ y, near, seed, reach = WHOLE }: SeaRow & { reach?: Reach }) {
  const edge = (bottom: number) => waveEdge(y, 70 + near * 130, 7 + near * 17, seed, { ...reach, bottom })
  // What's underneath stops a little higher, or it shows as a hairline where a moving band meets the still sea.
  const [d, under] = [edge(reach.bottom), edge(reach.bottom - 12)]
  const far = mix(mix('haze', 'moss', 0.4), 'honey', 0.16)
  const middle = mix('dusk', 'moss', 0.38)
  const fill = near < 0.45 ? mix(far, middle, near / 0.45) : mix(middle, mix('night', 'dusk', 0.3), (near - 0.45) / 0.55)
  const lift = 2 + near * 5
  return (
    <g>
      <path d={under} fill={shade.shadow} opacity={0.07} transform={`translate(${lift * 0.6} ${-lift * 1.5})`} />
      <path d={under} fill={shade.shadow} opacity={0.09} transform={`translate(${lift * 0.3} ${-lift * 0.7})`} />
      <path d={under} fill={mix(fill, 'snow', 0.42)} />
      <path d={d} fill={fill} transform={`translate(0 ${3 + near * 3})`} />
    </g>
  )
}

/** Sundown over a paper sea. Drawn once, behind everything. */
export const Sea = memo(function Sea({ layout: { horizon, sun } }: { layout: Layout }) {
  return (
    <g>
      <Sky horizon={horizon} sun={sun} />
      {seaRows(horizon).map((row) => (
        <Wave key={row.seed} {...row} />
      ))}
      <Halo x={sun.x} y={horizon + 60} r={300} ry={70} tone={mix('snow', 'honey', 0.4)} strength={1} />
    </g>
  )
})

/** What a band's layer shows: the view, and one repeat more to slide through it. */
export function bandBox({ rows, bottom }: SeaBand, { view }: Layout) {
  const y = (rows[0]?.y ?? 0) - 12
  return { x: view.left, y, width: view.right - view.left + REPEAT, height: bottom - y }
}

/** Some rows of the same sea, over the still ones, as one piece that slides. */
export const MovingSea = memo(function MovingSea({ band, layout }: { band: SeaBand; layout: Layout }) {
  const { x: left, width } = bandBox(band, layout)
  return (
    <g>
      {band.rows.map((row, i) => (
        <Wave key={row.seed} {...row} reach={{ left, right: left + width, bottom: (band.rows[i + 1]?.y ?? band.bottom - 50) + 50, repeats: true }} />
      ))}
    </g>
  )
})

/** What of an island's drawing its layer shows: room for the ripple and for treetops. */
export const ISLAND_BOX = { x: -370, y: -530, width: 740, height: 600 } as const

/** A world on the water, with its own ripple round the foot. */
export function Island({ children }: { children: ReactNode }) {
  const w = PICTURE.width / 2
  return (
    <g>
      <path d={blob([[-w - 26, 14], [-w * 0.6, -14], [w * 0.6, -14], [w + 30, 12], [w * 0.7, 44], [0, 54], [-w * 0.7, 46]])} fill={shade.shadow} opacity={0.13} />
      {children}
      <path d={blob([[-w - 6, 20], [-w * 0.7, 25], [-w * 0.3, 33], [w * 0.2, 31], [w * 0.7, 26], [w + 8, 18], [w * 0.76, 40], [w * 0.2, 46], [-w * 0.3, 48], [-w * 0.72, 41]])} fill={mix('snow', 'haze', 0.45)} opacity={0.85} />
    </g>
  )
}

/** Torn strips of sky, warmest where they meet the sea. */
function Sky({ horizon, sun }: { horizon: number; sun: Layout['sun'] }) {
  const blush = mix('snow', 'berry', 0.3)
  const strips: [up: number, fill: string][] = [
    [470, mix('dusk', 'night', 0.3)],
    [360, mix('dusk', 'haze', 0.12)],
    [262, mix('dusk', 'haze', 0.55)],
    [176, mix('haze', blush, 0.55)],
    [100, mix(blush, 'honey', 0.3)],
    [40, mix(mix('snow', 'honey', 0.5), 'berry', 0.05)],
  ]
  const next = random(9)
  return (
    <g>
      <rect {...BLEED} fill={mix('night', 'dusk', 0.32)} />
      {Array.from({ length: 40 }, (_, i) => (
        <path key={i} d={disc(-900 + next() * 3400, horizon - 1420 + next() * 940, 2.2 + next() * 2, i + 1, 0.2)} fill={palette.snow} opacity={0.6} data-night="lit" />
      ))}
      {strips.map(([up, fill], i) => (
        <Fragment key={i}>
          {i === 4 && <Sun {...sun} />}
          <Hill points={skyline(horizon - up, 22 - i * 2.6, i + 2)} fill={fill} lift={4} />
        </Fragment>
      ))}
      <Cloud x={sun.x - 430} y={horizon - 330} scale={1} />
      <Cloud x={sun.x + 380} y={horizon - 395} scale={1.2} flip />
      <Cloud x={420} y={horizon - 690} scale={1.5} flip />
      <Cloud x={1240} y={horizon - 900} scale={1.8} />
    </g>
  )
}

function skyline(y: number, sway: number, seed: number): XY[] {
  const next = random(seed)
  return Array.from({ length: 12 }, (_, i) => [LEFT + i * 400, y + (i % 2 ? 1 : -1) * sway * (0.5 + next() * 0.7)])
}

function Sun({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Halo x={x} y={y} r={360} tone={mix('snow', 'honey', 0.35)} strength={1.5} />
      <path d={disc(x, y, 92, 3, 0.012)} fill={mix('snow', 'honey', 0.22)} data-night="lit" />
    </g>
  )
}

function Cloud({ x, y, scale, flip = false }: { x: number; y: number; scale: number; flip?: boolean }) {
  return (
    <Paper
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
      d={blob([[-150, 0], [-112, -20], [-74, -20], [-48, -46], [-6, -50], [26, -30], [62, -36], [96, -14], [148, -2], [90, 9], [0, 7], [-80, 10]])}
      fill={mix('dusk', 'haze', 0.42)}
      lift={3}
      edge={false}
    />
  )
}

/** Where Pip stands, on the bow. */
export const DECK = { x: 172, y: -76 } as const
export const BOAT_BOX = { x: -270, y: -370, width: 580, height: 430 } as const

/** Pip's boat, with her name on the sail, or a star until a grown-up types one. About 430 wide and 330 tall, floating on 0,0. */
export const Boat = memo(function Boat() {
  const hull = mix('berry', 'plum', 0.12)
  const name = useChildName()
  return (
    <g data-night={mix('honey', 'snow', 0.55)}>
      <path d={blob([[-226, 8], [-120, -6], [120, -6], [250, 6], [170, 30], [0, 38], [-150, 30]])} fill={shade.shadow} opacity={0.18} />
      <g transform="translate(-24 0)">
        <Paper d={slab(-47, -338, 13, 290, 3)} fill={shade.woodDark} lift={2} />
        <Paper d="M-41 -336Q-14 -352 20 -334Q0 -326 22 -314Q-12 -322 -41 -312Z" fill={palette.berry} lift={1.5} />
        <Paper d="M-56 -296C-70 -210 -110 -140 -176 -92Q-112 -80 -56 -84Z" fill={mix('honey', 'ginger', 0.18)} lift={3} />
        <Paper d="M-28 -306C44 -262 82 -190 88 -88Q36 -76 -28 -82Z" fill={palette.snow} lift={3} />
        {name ? (
          <text x={26} y={-112} textAnchor="middle" fontSize={Math.min(40, 170 / name.length)} fontWeight={700} fill={palette.night} data-name="">
            {name}
          </text>
        ) : (
          <Star x={20} y={-142} r={34} />
        )}
      </g>
      <Paper d="M-214 -78Q-110 -56 0 -58Q120 -58 228 -92Q222 -30 176 14Q0 30 -164 16Q-204 -22 -214 -78Z" fill={hull} lift={4} />
      <path d="M-211 -62Q-110 -40 0 -42Q120 -42 224 -74L220 -56Q116 -26 0 -26Q-110 -24 -206 -46Z" fill={mix('snow', 'honey', 0.12)} />
      <path d={blob([[-190, 6], [-120, 13], [-40, 19], [60, 17], [140, 12], [204, 2], [180, 24], [60, 32], [-60, 33], [-160, 24]])} fill={mix('snow', 'haze', 0.45)} opacity={0.85} />
    </g>
  )
})

/** Nose to the right, about 110 long, centred on 0,0. */
export const Fish = memo(function Fish({ tone }: { tone: string }) {
  return (
    <g>
      <Paper d="M-34 0Q-56 -30 -72 -28Q-62 0 -74 26Q-54 26 -34 4Z" fill={mix(tone, 'plum', 0.2)} lift={1.5} />
      <Paper d={blob([[-42, 0], [-14, -26], [26, -24], [54, 0], [26, 22], [-14, 24]])} fill={tone} lift={2} />
      <path d="M10 -24Q-2 0 10 22" fill="none" stroke={palette.snow} strokeWidth={5} strokeLinecap="round" />
      <path d="M-12 -24Q-24 0 -12 22" fill="none" stroke={palette.snow} strokeWidth={5} strokeLinecap="round" />
      <circle cx={34} cy={-6} r={5} fill={palette.night} />
    </g>
  )
})
