import { memo } from 'react'
import { blob, random, type XY } from '../../../art/cut.ts'
import { mix, palette } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { band, holds, outline, toPath, type Shape } from '../shapes.ts'

interface Wrap {
  paper: string
  ink: string
  ribbon: string
  pattern: 'stripes' | 'spots' | 'tartan' | 'sprigs' | 'candy'
}

/** Five papers, each with its own pattern as well as its own colour. */
const WRAPS: readonly [Wrap, ...Wrap[]] = [
  { paper: mix('berry', 'plum', 0.1), ink: mix('berry', 'snow', 0.3), ribbon: palette.snow, pattern: 'stripes' },
  { paper: palette.pine, ink: mix('pine', 'snow', 0.62), ribbon: palette.honey, pattern: 'spots' },
  { paper: palette.honey, ink: mix('honey', 'ginger', 0.45), ribbon: mix('berry', 'plum', 0.1), pattern: 'tartan' },
  { paper: mix('dusk', 'night', 0.32), ink: mix('dusk', 'snow', 0.66), ribbon: mix('berry', 'snow', 0.55), pattern: 'sprigs' },
  { paper: palette.snow, ink: mix('berry', 'snow', 0.42), ribbon: mix('pine', 'moss', 0.25), pattern: 'candy' },
]

function Pattern({ points, wrap }: { points: XY[]; wrap: Wrap }) {
  const bands = (degrees: number, step: number, width: number) =>
    Array.from({ length: 13 }, (_, i) => (i - 6) * step)
      .map((at) => band(points, degrees, at - width / 2, at + width / 2))
      .join('')
  switch (wrap.pattern) {
    case 'stripes':
      return <path d={bands(90, 34, 10)} fill={wrap.ink} />
    case 'candy':
      return <path d={bands(38, 38, 15)} fill={wrap.ink} />
    case 'tartan':
      return (
        <g fill={wrap.ink}>
          <path d={bands(0, 46, 17)} opacity={0.6} />
          <path d={bands(90, 46, 17)} opacity={0.6} />
        </g>
      )
    case 'spots':
    case 'sprigs': {
      const spots: XY[] = []
      const step = wrap.pattern === 'spots' ? 31 : 42
      for (let row = -6; row <= 6; row++) for (let i = -6; i <= 6; i++) spots.push([(i + (row % 2 ? 0.5 : 0)) * step, row * step * 0.8])
      const next = random(5)
      const inside = spots.filter(([x, y]) => holds(points, x, y, wrap.pattern === 'spots' ? 9 : 13))
      if (wrap.pattern === 'spots') {
        return <path d={inside.map(([x, y]) => `M${(x - 6).toFixed(1)} ${y.toFixed(1)}a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z`).join('')} fill={wrap.ink} />
      }
      return (
        <path
          d={inside
            .map(([x, y]) => {
              const spin = next()
              return [0, 1, 2].map((arm) => {
                const angle = spin + (arm * Math.PI) / 3
                const [dx, dy] = [Math.cos(angle) * 8.5, Math.sin(angle) * 8.5]
                return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)}L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`
              }).join('')
            })
            .join('')}
          stroke={wrap.ink}
          strokeWidth={3.4}
          strokeLinecap="round"
          fill="none"
        />
      )
    }
  }
}

const LOOP = blob([[-2, -1], [-14, -19], [-36, -25], [-45, -11], [-38, 5], [-18, 8]])
const TAILS = 'M-3 0L-25 32L-13 31L-7 39L4 6L13 38L19 29L31 28L6 -2Z'

function Bow({ y, fill, scale }: { y: number; fill: string; scale: number }) {
  return (
    <g transform={`translate(0 ${y}) scale(${scale})`}>
      <Paper d={TAILS} fill={mix(fill, 'night', 0.16)} lift={1} edge={false} />
      <Paper d={LOOP} fill={fill} lift={1.5} />
      <g transform="scale(-1 1)">
        <Paper d={LOOP} fill={fill} lift={1.5} />
      </g>
      <path d={blob([[-25, -13], [-33, -15], [-37, -9], [-31, -3], [-21, -4]])} fill={mix(fill, 'night', 0.28)} />
      <path d={blob([[25, -13], [33, -15], [37, -9], [31, -3], [21, -4]])} fill={mix(fill, 'night', 0.28)} />
      <Paper d={blob([[-9, -8], [2, -11], [10, -6], [9, 6], [-1, 9], [-10, 5]])} fill={mix(fill, '#ffffff', 0.14)} lift={1} />
    </g>
  )
}

/** Where the bow sits, as a share of the size, so it always lands inside the silhouette. */
const KNOT: Record<Shape, number> = { circle: -0.06, square: -0.06, oblong: -0.1, triangle: 0.16, star: 0.03, heart: -0.1, hexagon: -0.04, half: 0.02, dome: 0.02 }

/** One wrapped present, drawn around 0,0. Ribbon and bow stay inside the outline, so it fits its space exactly. */
export const Gift = memo(function Gift({ shape, size, wrap }: { shape: Shape; size: number; wrap: number }) {
  const paper = WRAPS[wrap % WRAPS.length] ?? WRAPS[0]
  const points = outline(shape, size)
  const piece = shape === 'half' || shape === 'dome'
  const knot = KNOT[shape] * size
  const wide = size * 0.052
  const d = toPath(points)
  return (
    <g>
      <Paper d={d} fill={paper.paper} lift={3} />
      <Pattern points={points} wrap={paper} />
      {!piece && <path d={band(points, 90, knot - wide, knot + wide)} fill={mix(paper.ribbon, 'night', 0.08)} />}
      {/* Halves get one ribbon, square to their long side. */}
      <path d={band(points, shape === 'half' ? 45 : 0, -wide, wide)} fill={paper.ribbon} />
      <Bow y={knot} fill={paper.ribbon} scale={piece ? 0.72 : 0.62 + size / 640} />
    </g>
  )
})
