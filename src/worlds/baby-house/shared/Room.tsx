import { memo, useId, type ReactNode } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { BLEED } from '../../../core/geometry.ts'

export interface Paint {
  wall: string
  /** The wallpaper's quiet pattern. */
  motif: string
  pattern?: 'stripes' | 'dots' | 'tiles' | 'sprigs'
  skirting: string
  floor: string
}

/** Each room has a colour of its own, the same in the house on the island as inside. */
export const PAINTS = {
  dress: { wall: mix(mix('berry', 'snow', 0.72), 'honey', 0.12), motif: mix(mix('berry', 'snow', 0.8), 'honey', 0.12), pattern: 'stripes', skirting: shade.snowShade, floor: shade.woodLight },
  dinner: { wall: mix('honey', 'snow', 0.55), motif: mix('honey', 'snow', 0.72), pattern: 'dots', skirting: mix('snow', 'honey', 0.15), floor: mix(shade.woodLight, 'berry', 0.12) },
  bath: { wall: mix('haze', 'snow', 0.25), motif: mix('haze', 'snow', 0.55), pattern: 'tiles', skirting: mix('dusk', 'haze', 0.4), floor: mix('dusk', 'haze', 0.55) },
  nappy: { wall: mix('moss', 'snow', 0.62), motif: mix('moss', 'snow', 0.78), pattern: 'dots', skirting: palette.snow, floor: shade.woodLight },
  play: { wall: mix('honey', 'snow', 0.7), motif: mix(mix('honey', 'snow', 0.5), 'ginger', 0.06), pattern: 'stripes', skirting: palette.snow, floor: shade.woodLight },
  tidy: { wall: mix(mix('moss', 'haze', 0.5), 'snow', 0.5), motif: mix(mix('moss', 'haze', 0.5), 'snow', 0.68), pattern: 'sprigs', skirting: palette.snow, floor: mix(shade.woodLight, 'ginger', 0.2) },
  bed: { wall: mix('plum', 'haze', 0.6), motif: mix('plum', 'haze', 0.75), pattern: 'sprigs', skirting: mix('haze', 'snow', 0.5), floor: mix(shade.woodLight, 'plum', 0.2) },
} as const satisfies Record<string, Paint>
export type RoomName = keyof typeof PAINTS

/** Wall, skirting and floorboards, painted well past the edges. The floor starts at `floor`. */
export const Room = memo(function Room({ paint, floor = 760, children }: { paint: Paint; floor?: number; children?: ReactNode }) {
  const { x, y, width } = BLEED
  let motif = ''
  if (paint.pattern === 'stripes') for (let i = 0; i < 28; i++) motif += slab(x + i * 160, y, 80, floor - y, i + 1, 0.001)
  if (paint.pattern === 'dots') for (let row = 0; row < 26; row++) for (let i = 0; i < 37; i++) motif += disc(x + i * 120 + (row % 2) * 60, floor - 60 - row * 88, 9, row + i + 1, 0.06)
  if (paint.pattern === 'sprigs') for (let row = 0; row < 20; row++) for (let i = 0; i < 28; i++) motif += sprig(x + i * 160 + (row % 2) * 80, floor - 70 - row * 116)
  if (paint.pattern === 'tiles') {
    for (let row = 0; row < 22; row++) motif += slab(x, floor - row * 104, width, 6, row + 1, 0.0004)
    for (let i = 0; i < 42; i++) motif += slab(x + i * 106, y, 6, floor - y, i + 1, 0.0004)
  }
  return (
    <g>
      <rect {...BLEED} fill={paint.wall} />
      <path d={motif} fill={paint.motif} />
      <Paper d={slab(x, floor - 34, width, 40, 3, 0.0003)} fill={paint.skirting} lift={3} />
      <rect x={x} y={floor} width={width} height={2600} fill={paint.floor} />
      <rect x={x} y={floor} width={width} height={9} fill={mix(paint.floor, 'plum', 0.35)} />
      {[62, 142, 246, 380, 560, 790, 1080].map((down, i) => (
        <path key={down} d={slab(x, floor + down, width, 4 + i * 0.7, i + 1, 0.0003)} fill={mix(paint.floor, 'plum', 0.22)} />
      ))}
      {children}
    </g>
  )
})

const sprig = (x: number, y: number) => `M${x} ${y + 15}Q${x - 2} ${y} ${x + 1} ${y - 13}L${x + 4} ${y - 13}Q${x + 3} ${y} ${x + 4} ${y + 15}ZM${x} ${y + 3}Q${x - 18} ${y + 1} ${x - 17} ${y - 12}Q${x - 2} ${y - 11} ${x} ${y + 3}ZM${x + 3} ${y - 2}Q${x + 20} ${y - 3} ${x + 20} ${y - 16}Q${x + 5} ${y - 15} ${x + 3} ${y - 2}Z`

/** An oval rug on the floor. */
export function Rug({ x, y, rx, ry, tone, trim }: { x: number; y: number; rx: number; ry: number; tone: string; trim: string }) {
  const oval = (k: number) => blob(Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 14) * Math.PI * 2) * rx * k, y + Math.sin((i / 14) * Math.PI * 2) * ry * k]))
  return (
    <g>
      <Paper d={oval(1)} fill={tone} lift={3} />
      <path d={oval(0.86)} fill={trim} />
      <path d={oval(0.76)} fill={tone} />
    </g>
  )
}

/** A window onto a green hill, by day or evening. 0,0 is its top left corner. */
export function Outlook({ x, y, width: w, height: h, evening = false, curtain }: { x: number; y: number; width: number; height: number; evening?: boolean; curtain: string }) {
  const id = useId()
  const sky = evening ? mix('dusk', 'night', 0.45) : mix('haze', 'snow', 0.2)
  const frame = shade.woodLight
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(-18, -18, w + 36, h + 36, 3)} fill={frame} lift={4} />
      <clipPath id={id}>
        <rect width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#${id})`} data-night="lit">
        <rect width={w} height={h} fill={sky} />
        <path d={disc(w * 0.72, h * 0.28, w * 0.12, 3)} fill={evening ? palette.snow : palette.honey} />
        {evening ? (
          <path d={[[0.2, 0.2], [0.4, 0.4], [0.3, 0.12], [0.85, 0.5], [0.12, 0.5]].map(([a = 0, b = 0], i) => disc(w * a, h * b, 3.5, i + 1)).join('')} fill={palette.snow} />
        ) : (
          <path d={blob([[w * 0.08, h * 0.32], [w * 0.2, h * 0.22], [w * 0.34, h * 0.24], [w * 0.46, h * 0.33], [w * 0.28, h * 0.36]])} fill={palette.snow} />
        )}
        <path d={blob([[-40, h * 0.76], [w * 0.3, h * 0.6], [w * 0.7, h * 0.72], [w + 40, h * 0.6], [w + 40, h * 1.3], [-40, h * 1.3]])} fill={evening ? mix('pine', 'night', 0.45) : mix('moss', 'honey', 0.25)} />
        <path d={blob([[-40, h * 0.94], [w * 0.4, h * 0.8], [w + 40, h * 0.9], [w + 40, h * 1.3], [-40, h * 1.3]])} fill={evening ? mix('pine', 'night', 0.25) : palette.moss} />
      </g>
      <path d={slab(w / 2 - 6, 0, 12, h, 4)} fill={frame} />
      <path d={slab(0, h * 0.48, w, 12, 5)} fill={frame} />
      <Paper d={slab(-36, h + 12, w + 72, 26, 6)} fill={frame} lift={3} />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? `translate(${w} 0) scale(-1 1)` : undefined}>
          <Paper d={cut([[-46, -34], [w * 0.3, -34], [w * 0.16, h * 0.5], [w * 0.02, h + 4], [-46, h + 8]], 4, 0.03)} fill={curtain} lift={3} />
          <path d={`M${-22} -20L-26 ${h}M${w * 0.06} -20L-6 ${h * 0.9}`} stroke={mix(curtain, 'plum', 0.18)} strokeWidth={5} strokeLinecap="round" />
        </g>
      ))}
      <Paper d={slab(-62, -48, w + 124, 16, 8)} fill={shade.woodDark} lift={2} />
    </g>
  )
}

/** A table or worktop seen from the front, with its top edge at y. */
export function Worktop({ x, y, width, height, tone, top = shade.woodLight }: { x: number; y: number; width: number; height: number; tone: string; top?: string }) {
  const doors = Math.max(1, Math.round(width / 230))
  const each = (width - 40) / doors
  return (
    <g>
      <Paper d={slab(x + 14, y + 20, width - 28, height, 3, 0.004)} fill={tone} lift={5} />
      {Array.from({ length: doors }, (_, i) => (
        <g key={i}>
          <path d={slab(x + 30 + i * each, y + 60, each - 20, height - 70, i + 2, 0.005)} fill={mix(tone, 'snow', 0.16)} />
          <circle cx={x + 20 + (i + 0.5) * each} cy={y + 88} r={9} fill={palette.honey} />
        </g>
      ))}
      <Paper d={slab(x, y, width, 34, 5, 0.002)} fill={top} lift={4} />
    </g>
  )
}

/** A string of paper flags, high on a wall. */
export function Bunting({ y, tones, from = -200, to = 1800 }: { y: number; tones: readonly string[]; from?: number; to?: number }) {
  const count = Math.round((to - from) / 92)
  const at = (t: number) => ({ x: from + (to - from) * t, y: y + Math.sin(((t * 2.5) % 1) * Math.PI) * 44 })
  const points = Array.from({ length: count + 1 }, (_, i) => at(i / count))
  return (
    <g>
      <path d={'M' + points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')} fill="none" stroke={shade.woodDark} strokeWidth={4} />
      {points.slice(0, -1).map((p, i) => {
        const next = points[i + 1] ?? p
        return <Paper key={i} d={cut([[p.x + 10, p.y], [next.x - 10, next.y], [(p.x + next.x) / 2, (p.y + next.y) / 2 + 62]], i + 1, 0.03)} fill={tones[i % tones.length] ?? palette.honey} lift={1.5} />
      })}
    </g>
  )
}
