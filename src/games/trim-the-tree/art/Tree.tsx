import { memo, useId } from 'react'
import { cut, disc, fringe, random, slab } from '../../../art/cut.ts'
import { mix, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { LightFill } from '../../../art/scenery.tsx'
import { TREE } from '../logic.ts'

/** Top, half-width at the top, bottom, half-width at the bottom, points along the fringe. */
const TIERS: readonly (readonly [number, number, number, number, number])[] = [
  [540, 130, 768, 318, 13],
  [440, 108, 650, 270, 11],
  [340, 84, 536, 220, 10],
  [246, 58, 420, 170, 8],
  [164, 32, 308, 118, 7],
  [84, 9, 204, 66, 5],
]

/** The bare tree in its bucket, in stage units. Its outline matches logic.ts. */
export const Tree = memo(function Tree() {
  return (
    <g transform={`translate(${TREE.x} 0)`}>
      <Paper d={slab(-26, 740, 52, 110, 3)} fill={shade.woodDark} lift={3} />
      <Paper d={cut([[-104, 818], [104, 814], [86, 938], [-86, 938]], 4)} fill={mix('ginger', 'plum', 0.3)} lift={6} />
      <path d={cut([[-101, 848], [101, 845], [98, 862], [-98, 865]], 6)} fill={mix('ginger', 'plum', 0.6)} />
      <path d={cut([[-91, 902], [91, 900], [89, 915], [-89, 917]], 7)} fill={mix('ginger', 'plum', 0.6)} />
      <Paper d={slab(-112, 806, 224, 20, 8)} fill={shade.woodLight} lift={2} />
      {TIERS.map(([top, topHalf, bottom, half, points], i) => {
        const tone = mix('pine', 'moss', i * 0.05)
        const mid = bottom - (bottom - top) * 0.3
        const inner = topHalf + (half - topHalf) * 0.66
        return (
          <g key={i}>
            <Paper d={fringe(top, topHalf, bottom, half, points, i + 2, 0.62)} fill={mix(tone, 'night', 0.12)} lift={6} />
            <Paper d={fringe(top, topHalf * 0.94, mid, inner, points - 2, i + 9, 0.6)} fill={mix(tone, 'moss', 0.16)} lift={3} />
          </g>
        )
      })}
    </g>
  )
})

export interface Bulb {
  x: number
  y: number
}

/** Bulbs strung in loose swags, one string per tier, in the order they light: bottom to top. */
export const BULBS: readonly Bulb[] = TIERS.flatMap(([, , bottom, half], tier) => {
  const count = [8, 7, 6, 5, 3, 0][tier] ?? 0
  const next = random(tier + 31)
  return Array.from({ length: count }, (_, i) => {
    const u = ((i + 0.5) / count) * 2 - 1
    const lean = tier % 2 ? 1 : -1
    return {
      x: Math.round(TREE.x + u * half * 0.86),
      y: Math.round(bottom - 62 + 34 * (1 - u * u) + lean * u * 14 + (next() - 0.5) * 8),
    }
  })
})

/** The string itself and the sleeping bulbs. */
export const LightString = memo(function LightString() {
  const strings: Bulb[][] = []
  for (const bulb of BULBS) {
    const last = strings[strings.length - 1]
    const previous = last?.[last.length - 1]
    if (last && previous && bulb.x > previous.x) last.push(bulb)
    else strings.push([bulb])
  }
  return (
    <g>
      {strings.map((string, i) => (
        <path
          key={i}
          d={string.map((b, j) => (j ? `Q${(b.x + (string[j - 1]?.x ?? 0)) / 2} ${(b.y + (string[j - 1]?.y ?? 0)) / 2 + 13} ${b.x} ${b.y - 9}` : `M${b.x} ${b.y - 9}`)).join('')}
          fill="none"
          stroke={mix('pine', 'night', 0.65)}
          strokeWidth={3}
        />
      ))}
      {BULBS.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y})`}>
          <path d={slab(-4, -12, 8, 8, i)} fill={mix('pine', 'night', 0.65)} />
          <path d={disc(0, 3, 8.5, i + 1)} fill={mix('haze', 'honey', 0.35)} />
        </g>
      ))}
    </g>
  )
})

/** The same bulbs, awake. They come on one after another, slowly, from the bottom up. */
export const Lights = memo(function Lights({ on, slowly = false }: { on: boolean; slowly?: boolean }) {
  const glow = useId()
  return (
    <g data-night="lit">
      <LightFill id={glow} />
      {BULBS.map((b, i) => (
        <g
          key={i}
          className="fade"
          transform={`translate(${b.x} ${b.y})`}
          style={{ opacity: on ? 1 : 0, transitionDelay: slowly ? `${200 + i * 60}ms` : '0ms' }}
        >
          <circle cy={3} r={56} fill={`url(#${glow})`} pointerEvents="none" opacity={0.85} />
          <path d={disc(0, 3, 10, i + 1)} fill={mix('honey', 'snow', 0.55)} />
        </g>
      ))}
    </g>
  )
})
