import { memo, useId, type ReactNode } from 'react'
import { blob, cut, fringe, random, ridge, slab, snowLine, type XY } from './cut.ts'
import { mix, palette, shade } from './palette.ts'
import { Paper } from './Paper.tsx'

interface Placed {
  x: number
  y: number
  scale?: number
}

const at = ({ x, y, scale = 1 }: Placed) => `translate(${x} ${y}) scale(${scale})`

/** A distant or garden fir, about 200 wide and 300 tall at scale 1, standing on y. */
export const Pine = memo(function Pine({ tone = palette.pine, snow = true, seed = 1, ...place }: Placed & { tone?: string; snow?: boolean; seed?: number }) {
  const tiers: [top: number, half: number, bottom: number, wide: number, points: number][] = [
    [-170, 40, -36, 98, 7],
    [-232, 28, -106, 76, 6],
    [-280, 12, -180, 52, 5],
  ]
  const cap = snowLine([[-42, -214], [-24, -262], [-1, -304], [20, -258], [36, -212]], 17, seed)
  return (
    <g transform={at(place)}>
      <Paper d={slab(-11, -44, 22, 44, seed)} fill={shade.woodDark} lift={1} edge={false} />
      {tiers.map(([top, half, bottom, wide, points], i) => (
        <g key={i}>
          <Paper d={fringe(top, half, bottom, wide, points, seed + i)} fill={mix(tone, 'moss', i * 0.09)} lift={2.5} />
          {snow && i < 2 && (
            <path d={snowLine([[-wide * 0.86, bottom - 10], [-wide * 0.62, bottom - 38], [-wide * 0.4, bottom - 66]], 13, seed + i * 3)} fill={palette.snow} />
          )}
          {snow && i < 2 && (
            <path d={snowLine([[wide * 0.46, bottom - 54], [wide * 0.66, bottom - 30], [wide * 0.88, bottom - 6]], 11, seed + i * 5)} fill={shade.snowShade} />
          )}
        </g>
      ))}
      {snow && <Paper d={cap} fill={palette.snow} lift={1} />}
    </g>
  )
})

/** A snowy hill or drift through these points, filled well past the bottom of the screen. */
export const Hill = memo(function Hill({ points, fill = palette.snow, lift = 7 }: { points: readonly XY[]; fill?: string; lift?: number }) {
  // Hills throw their shadow up and back, onto whatever stands behind them.
  const d = ridge(points, 2600)
  return (
    <g>
      <path d={d} fill={shade.shadow} opacity={0.08} transform={`translate(${lift * 0.6} ${-lift * 1.5})`} />
      <path d={d} fill={shade.shadow} opacity={0.1} transform={`translate(${lift * 0.3} ${-lift * 0.7})`} />
      <path d={d} fill={fill} />
    </g>
  )
})

/** Hung on a wall or stood in the snow. `lit` adds a pool of lamplight. About 60 wide, 100 tall, hanging from y. */
export const Lantern = memo(function Lantern({ lit = true, ...place }: Placed & { lit?: boolean }) {
  return (
    <g transform={at(place)}>
      {lit && <Halo x={0} y={58} r={150} strength={1.2} />}
      <path d="M-12 14Q0 -10 12 14" fill="none" stroke={shade.woodDark} strokeWidth={5} />
      <g data-night={lit ? 'lit' : undefined}>
        <Paper d={cut([[-20, 28], [20, 28], [24, 88], [-24, 88]], 3)} fill={lit ? shade.lamplight : shade.darkGlass} lift={2} />
      </g>
      <path d={cut([[-3, 28], [3, 28], [3, 88], [-3, 88]], 2)} fill={shade.woodDark} />
      <Paper d={cut([[-30, 30], [0, 8], [30, 30]], 5)} fill={shade.woodDark} lift={1} />
      <Paper d={slab(-28, 84, 56, 11, 4)} fill={shade.woodDark} lift={1} />
    </g>
  )
})

/** How lamplight fades with distance: bright at the heart, then a long soft edge that ends in nothing. */
const FALLOFF = [[0, 1], [0.12, 0.92], [0.26, 0.7], [0.42, 0.43], [0.58, 0.22], [0.74, 0.09], [0.88, 0.02], [1, 0]] as const
/** The same with a heart you can't see through, for a light she has to notice against blue, where thin honey goes grey. */
const BEACON = [[0, 1], [0.5, 1], [0.6, 0.88], [0.7, 0.62], [0.8, 0.33], [0.9, 0.1], [1, 0]] as const

/**
 * The fill for a pool of light: the one gradient in the whole set, and only ever light. Use <Halo> if you can;
 * use this directly when many small lights should share one fill: `fill={`url(#${id})`}`.
 */
export function LightFill({ id, tone = palette.honey, solid = false }: { id: string; tone?: string; solid?: boolean }) {
  return (
    // eslint-disable-next-line no-restricted-syntax -- the one place light is made
    <radialGradient id={id}>
      {(solid ? BEACON : FALLOFF).map(([offset, opacity]) => (
        <stop key={offset} offset={offset} stopColor={solid && offset < 0.3 ? shade.lamplight : tone} stopOpacity={opacity} />
      ))}
    </radialGradient>
  )
}

export interface HaloProps {
  x: number
  y: number
  r: number
  /** Give a flatter one to lay light along a floor or snow. */
  ry?: number
  /** 1 is a lamp, 2 is something to notice. */
  strength?: number
  tone?: string
  /** Can't be seen through at the heart. For a light she has to notice against blue. */
  solid?: boolean
}

/** Lamplight: a soft warm pool on the paper behind. Still, so it's cheap. It stays bright when night falls, and never catches a touch. */
export const Halo = memo(function Halo({ x, y, r, ry = r, strength = 1, tone, solid }: HaloProps) {
  const id = useId()
  return (
    <g data-night="lit" pointerEvents="none">
      <LightFill id={id} tone={tone} solid={solid} />
      <ellipse cx={x} cy={y} rx={r} ry={ry} fill={`url(#${id})`} opacity={solid ? 1 : Math.min(1, 0.5 * strength)} />
    </g>
  )
})

/** An open wooden crate or tray, seen from the front, with its top left corner at x, y. */
export const Crate = memo(function Crate({ x, y, width, height, seed = 1 }: { x: number; y: number; width: number; height: number; seed?: number }) {
  const rail = 26
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(0, 0, width, height, seed, 0.006)} fill={shade.woodLight} lift={6} />
      <path d={slab(rail, rail, width - rail * 2, height - rail * 2, seed + 1, 0.006)} fill={mix('ginger', 'plum', 0.5)} />
      {/* The inside back, lower right of the frame's shadow. */}
      <path d={slab(rail + 9, rail + 13, width - rail * 2 - 9, height - rail * 2 - 13, seed + 2, 0.006)} fill={mix('ginger', 'plum', 0.38)} />
    </g>
  )
})

/** A plain sheet of thick paper, for cards and labels, centred on 0,0. */
export const Card = memo(function Card({ width, height, seed = 1, fill = palette.snow }: { width: number; height: number; seed?: number; fill?: string }) {
  const [w, h, r] = [width / 2, height / 2, Math.min(width, height) * 0.14]
  const next = random(seed)
  // Each edge sits a hair off true, and its two corners agree about where it is.
  const [t, e, b, l] = [0, 0, 0, 0].map(() => (next() - 0.5) * 5) as [number, number, number, number]
  const d = `M${-w + r} ${-h + t}L${w - r} ${-h - t}Q${w + e} ${-h} ${w + e} ${-h + r}L${w - e} ${h - r}Q${w} ${h + b} ${w - r} ${h + b}L${-w + r} ${h - b}Q${-w + l} ${h} ${-w + l} ${h - r}L${-w - l} ${-h + r}Q${-w} ${-h + t} ${-w + r} ${-h + t}Z`
  return <Paper d={d} fill={fill} lift={5} />
})

/** A little snow settled round the foot of something standing on 0,0 outdoors. Draw it last. */
export const SnowFoot = memo(function SnowFoot({ width = 126 }: { width?: number }) {
  const w = width / 2
  return <path d={blob([[-w, 8], [-w * 0.64, -8], [-w * 0.12, -13], [w * 0.48, -9], [w, 8], [w * 0.06, 18]])} fill={palette.snow} />
})

/** A wooden sign on a post, standing on y. */
/** A small paper star, where a name would go. */
export function Star({ x, y, r }: { x: number; y: number; r: number }) {
  const points = Array.from({ length: 10 }, (_, i): XY => {
    const [turn, reach] = [(i * Math.PI) / 5, i % 2 ? r * 0.5 : r]
    return [x + Math.sin(turn) * reach, y - Math.cos(turn) * reach]
  })
  return <Paper d={cut(points, 5, 0.01)} fill={palette.honey} lift={1.5} />
}

export const Signpost = memo(function Signpost({ text, ...place }: Placed & { text: string }) {
  const width = Math.max(170, text.length * 34 + 70)
  const w = width / 2
  return (
    <g transform={at(place)}>
      <Paper d={cut([[-12, -150], [12, -152], [14, 8], [-14, 8]], 4)} fill={shade.woodDark} lift={3} />
      <Paper d={cut([[-w, -142], [w - 26, -148], [w + 8, -106], [w - 24, -66], [-w + 5, -70]], 7, 0.01)} fill={shade.woodLight} lift={4} />
      {text ? (
        <text x={-8} y={-86} textAnchor="middle" fontSize={56} fontWeight={700} fill={palette.night} data-name="">
          {text}
        </text>
      ) : (
        <Star x={-8} y={-106} r={25} />
      )}
      <Paper d={snowLine([[-w - 2, -142], [-w * 0.3, -146], [w * 0.4, -148], [w - 22, -148]], 13, 3)} fill={palette.snow} lift={1} />
      <Paper d={blob([[-46, 6], [-26, -14], [4, -20], [34, -12], [52, 6], [0, 14]])} fill={palette.snow} lift={1} />
    </g>
  )
})

/** Low picket fence from x to x + width, standing on y. */
export const Fence = memo(function Fence({ x, y, width, tone = shade.wood }: { x: number; y: number; width: number; tone?: string }) {
  const posts = Math.round(width / 46)
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(-8, -50, width + 6, 11, 2, 0.004)} fill={tone} lift={1.5} />
      {Array.from({ length: posts }, (_, i) => {
        const px = (i * width) / (posts - 1 || 1)
        const top = -76 - ((i * 7) % 5) * 2
        return (
          <g key={i}>
            <Paper d={cut([[px - 10, top + 12], [px, top], [px + 10, top + 12], [px + 9, 6], [px - 9, 6]], i + 3)} fill={tone} lift={1.5} />
            <path d={blob([[px - 13, top + 10], [px - 4, top - 6], [px + 7, top - 3], [px + 13, top + 11], [px, top + 15]])} fill={palette.snow} />
          </g>
        )
      })}
    </g>
  )
})

export interface WindowProps {
  x: number
  y: number
  width: number
  height: number
  lit?: boolean
  arched?: boolean
  frame?: string
  bars?: boolean
  /** Drawn on the glass, in the window's own coordinates: 0,0 is the middle of the sill. */
  children?: ReactNode
}

/** A window in a wall: glass, whatever is inside, crossbars and a snowy sill. x, y is the top left corner. */
export const Window = memo(function Window(props: WindowProps) {
  const { x, y, width: w, height: h, lit = true, arched, frame = shade.woodDark, bars = true, children } = props
  const shape = (inset: number) => {
    const [l, r, t, b] = [inset, w - inset, inset, h - inset]
    if (!arched) return slab(l, t, r - l, b - t, 2, 0.01)
    const spring = t + (r - l) * 0.5
    return `M${l} ${b}L${l} ${spring}Q${l} ${t} ${w / 2} ${t}Q${r} ${t} ${r} ${spring}L${r} ${b}Z`
  }
  const t = Math.max(3, Math.min(w, h) * 0.045)
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={shape(-t * 1.6)} fill={frame} lift={1.5} />
      <path d={shape(0)} fill={lit ? palette.honey : shade.darkGlass} data-night={lit ? 'lit' : undefined} />
      {lit ? (
        <path d={shape(Math.min(w, h) * 0.13)} fill={shade.lamplight} data-night="lit" />
      ) : (
        <path d={cut([[w * 0.1, h * 0.94], [w * 0.52, h * 0.06], [w * 0.74, h * 0.06], [w * 0.32, h * 0.94]], 3)} fill={palette.dusk} opacity={0.22} />
      )}
      {children && <g data-night={lit ? 'lit' : undefined} transform={`translate(${w / 2} ${h})`}>{children}</g>}
      {bars && (
        <g fill={frame}>
          <path d={slab(w / 2 - t / 2, 0, t, h, 5)} />
          <path d={slab(0, h * 0.46, w, t, 6)} />
        </g>
      )}
      <Paper d={slab(-t * 3, h, w + t * 6, t * 2, 7)} fill={frame} lift={1.5} />
      <path d={snowLine([[-t * 3, h + 1], [w * 0.4, h], [w + t * 3, h + 1]], t * 2, 4)} fill={palette.snow} />
    </g>
  )
})
