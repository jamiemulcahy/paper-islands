import { memo, useRef, type ReactNode } from 'react'
import { blob, cut, disc, random, slab, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { prefersReducedMotion } from '../../../core/motion.ts'
import { Halo } from '../../../art/scenery.tsx'
import { useJolt } from './Baby.tsx'
import { both } from './clothes.tsx'
import type { Teddy } from './saved.ts'

const line = (d: string, stroke: string, width = 5) => <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
const ink = palette.night

/** What the baby is thinking of, in a paper cloud. Its tail points to the baby, down on the `side` given. */
export function Thought({ x, y, side = 'left', shown = true, children }: { x: number; y: number; side?: 'left' | 'right'; shown?: boolean; children: ReactNode }) {
  const flip = side === 'left' ? 1 : -1
  return (
    <g transform={`translate(${x} ${y})`} className="fade" style={{ opacity: shown ? 1 : 0 }} pointerEvents="none">
      <Paper d={disc(-92 * flip, 104, 17, 3)} fill={palette.snow} lift={2} />
      <Paper d={disc(-122 * flip, 138, 10, 4)} fill={palette.snow} lift={2} />
      <Paper d={blob([[-104, 20], [-122, -24], [-86, -66], [-36, -92], [24, -90], [82, -74], [118, -26], [106, 26], [70, 66], [10, 82], [-54, 72]])} fill={palette.snow} lift={5} />
      {children}
    </g>
  )
}

/** Wraps something that jumps, wobbles or squashes once each time `count` goes up. */
export function Jolt({ count, kind = 'hop', children }: { count: number; kind?: 'hop' | 'wobble' | 'squash'; children: ReactNode }) {
  const element = useRef<SVGGElement>(null)
  const frames = {
    hop: [0, -26, 0, -9, 0].map((y) => `translate(0px, ${y}px)`),
    wobble: [0, -9, 8, -5, 3, 0].map((turn) => `rotate(${turn}deg)`),
    squash: ['scale(1, 1)', 'scale(1.1, 0.86)', 'scale(0.95, 1.06)', 'scale(1, 1)'],
  }[kind]
  useJolt(element, count, frames, 480)
  return <g ref={element}>{children}</g>
}

/** A pool of light where the thing in her hand could go. It comes on as she picks it up, by a drag or a tap. Draw it behind that place. */
export function Here({ x, y, r = 330, on }: { x: number; y: number; r?: number; on: boolean }) {
  return (
    <g className="fade" style={{ opacity: on ? 1 : 0 }} data-here={on || undefined}>
      <Halo x={x} y={y} r={r} strength={2} />
    </g>
  )
}

const GONE: Keyframe[] = [{ opacity: 0 }, { opacity: 0 }]
/** Runs once when it's first drawn. For puffs, drops and things that fly off. With reduced motion it plays `still`: nothing, unless it's here to stay. */
export function Fly({ frames, still = GONE, ms = 900, delay = 0, children }: { frames: Keyframe[]; still?: Keyframe[]; ms?: number; delay?: number; children: ReactNode }) {
  const started = useRef(false)
  return (
    <g
      ref={(element) => {
        if (!element || started.current) return
        started.current = true
        element.animate(prefersReducedMotion() ? still : frames, { duration: ms, delay, easing: 'ease-out', fill: 'both' })
      }}
      pointerEvents="none"
    >
      {children}
    </g>
  )
}

export function Book({ tone, mark = 'star' }: { tone: string; mark?: 'star' | 'moon' | 'fish' | 'plain' }) {
  return (
    <g>
      <Paper d={slab(-48, -60, 102, 124, 4)} fill={palette.snow} lift={2} />
      <Paper d={slab(-56, -64, 102, 124, 3)} fill={tone} lift={2} />
      <path d={slab(-56, -64, 15, 124, 5)} fill={mix(tone, 'night', 0.25)} />
      {mark === 'star' && <path d={starAt(4, -8, 28)} fill={palette.honey} />}
      {mark === 'moon' && <path d="M10 -36A30 30 0 1 0 28 16A26 26 0 1 1 10 -36Z" fill={palette.honey} />}
      {mark === 'fish' && <path d="M-26 -8Q0 -34 24 -10L40 -24L38 10L24 -6Q0 18 -26 -8Z" fill={palette.honey} />}
    </g>
  )
}
export function starAt(cx: number, cy: number, r: number): string {
  return cut(
    Array.from({ length: 10 }, (_, i): XY => [cx + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.48 : r), cy - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.48 : r)]),
    3,
    0.01,
  )
}

/** A cuddly, sitting on 0,70, about 130 across. */
export const Cuddly = memo(function Cuddly({ kind, asleep = false }: { kind: Teddy; asleep?: boolean }) {
  const fur = { bunny: mix('snow', 'berry', 0.18), elephant: mix('dusk', 'haze', 0.5), bear: mix('ginger', 'honey', 0.25) }[kind]
  const inner = mix(fur, 'snow', 0.5)
  const deep = mix(fur, 'plum', 0.25)
  return (
    <g>
      {kind === 'bunny' &&
        [-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * 20} -62) rotate(${side * 14})`}>
            <Paper d={blob([[-13, 8], [-16, -34], [0, -62], [16, -34], [13, 8]])} fill={fur} lift={2} />
            <path d={blob([[-6, 2], [-8, -32], [0, -48], [8, -32], [6, 2]])} fill={mix('berry', 'snow', 0.5)} />
          </g>
        ))}
      {kind === 'bear' && [-1, 1].map((side) => <Paper key={side} d={disc(side * 38, -62, 18, 3)} fill={fur} lift={2} />)}
      {kind === 'elephant' &&
        [-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <Paper d={blob([[24, -62], [62, -74], [82, -40], [66, -6], [30, -10]])} fill={fur} lift={2} />
            <path d={blob([[38, -54], [60, -60], [70, -38], [58, -18], [38, -22]])} fill={mix('berry', 'snow', 0.5)} />
          </g>
        ))}
      {[-1, 1].map((side) => (
        <g key={side}>
          <Paper d={disc(side * 36, 54, 21, 4)} fill={fur} lift={2} />
          <path d={disc(side * 37, 56, 10, 5)} fill={inner} />
          <Paper d={blob([[side * 26, 0], [side * 54, 14], [side * 60, 32], [side * 40, 34], [side * 24, 20]])} fill={fur} lift={1.5} />
        </g>
      ))}
      <Paper d={blob(both([[0, -10], [32, -2], [42, 32], [30, 64], [0, 70]]))} fill={fur} lift={2} />
      <path d={blob(both([[0, 6], [20, 12], [25, 36], [16, 56], [0, 58]]))} fill={inner} />
      <Paper d={blob(both([[0, -78], [36, -70], [50, -38], [36, -8], [0, 0]]))} fill={fur} lift={2} />
      {asleep ? line('M-26 -42Q-18 -34 -10 -42M10 -42Q18 -34 26 -42', ink, 4) : <path d={disc(-18, -42, 5.5, 1) + disc(18, -42, 5.5, 2)} fill={ink} />}
      {kind === 'elephant' ? (
        <>
          <Paper d="M-11 -34Q0 -40 11 -34Q12 -10 6 6Q14 14 24 6Q30 12 24 18Q6 28 -8 10Q-14 -8 -11 -34Z" fill={fur} lift={1.5} />
          {line('M-8 -18Q0 -14 9 -18M-8 -6Q0 -2 7 -6', deep, 3)}
        </>
      ) : (
        <>
          <path d={blob(both([[0, -34], [15, -28], [16, -14], [0, -7]]))} fill={inner} />
          <path d={disc(0, -28, 6, 3)} fill={kind === 'bunny' ? mix('berry', 'plum', 0.2) : ink} />
          {line('M0 -23L0 -18M-7 -16Q0 -10 7 -16', ink, 3)}
        </>
      )}
      {/* A stitched-on patch, from being loved. */}
      <path d={slab(8, 28, 20, 18, 3, 0.05)} fill={palette.honey} />
      {line('M11 32L15 32M20 32L24 32M11 42L15 42M20 42L24 42', palette.ginger, 2)}
    </g>
  )
})

export const Rattle = memo(function Rattle() {
  return (
    <g>
      <Paper d={slab(-8, 6, 16, 56, 3)} fill={shade.woodLight} lift={2} />
      <Paper d={disc(0, 66, 16, 4)} fill={mix('berry', 'plum', 0.1)} lift={2} />
      <Paper d={disc(0, -24, 40, 5)} fill={palette.honey} lift={3} />
      <path d="M-39 -30Q0 -14 39 -30L38 -14Q0 4 -38 -14Z" fill={mix('dusk', 'night', 0.1)} />
      <path d={starAt(0, -46, 11)} fill={palette.snow} />
    </g>
  )
})

export const Duck = memo(function Duck() {
  return (
    <g>
      <Paper d={blob([[-58, -6], [-74, -26], [-50, -22], [-20, -18], [10, -22], [46, -8], [54, 22], [24, 46], [-26, 46], [-54, 26]])} fill={palette.honey} lift={3} />
      <Paper d={disc(28, -38, 32, 4)} fill={palette.honey} lift={2} />
      <Paper d={blob([[52, -44], [84, -40], [82, -28], [52, -24]])} fill={mix('ginger', 'berry', 0.4)} lift={1.5} />
      <Paper d={blob([[-34, 0], [0, -4], [16, 10], [-6, 26], [-34, 20]])} fill={mix('honey', 'ginger', 0.35)} lift={1.5} />
      <circle cx={36} cy={-46} r={6} fill={ink} />
      <circle cx={34} cy={-48} r={2} fill={palette.snow} />
    </g>
  )
})

export const Boat = memo(function Boat() {
  return (
    <g>
      <Paper d={slab(-4, -66, 8, 70, 2)} fill={shade.woodDark} lift={1} />
      <Paper d="M8 -64Q48 -36 50 -8L8 -8Z" fill={palette.snow} lift={2} />
      <Paper d="M-10 -50L-10 -8L-40 -8Q-34 -34 -10 -50Z" fill={palette.honey} lift={2} />
      <Paper d="M-66 0Q0 10 66 0Q58 34 38 42L-38 42Q-58 34 -66 0Z" fill={mix('berry', 'plum', 0.06)} lift={3} />
      <path d="M-62 14Q0 24 62 14L60 20Q0 30 -60 20Z" fill={palette.snow} />
    </g>
  )
})

export const Ball = memo(function Ball({ tone = palette.berry }: { tone?: string }) {
  return (
    <g>
      <Paper d={disc(0, 0, 50, 3, 0.015)} fill={tone} lift={3} />
      <path d="M-49 -8Q0 -34 49 -8L48 12Q0 -12 -48 12Z" fill={palette.snow} />
      <path d={disc(-18, -30, 7, 2)} fill={mix(tone, 'snow', 0.5)} />
    </g>
  )
})

export const Block = memo(function Block({ size = 90, tone, mark }: { size?: number; tone: string; mark: 'star' | 'heart' | 'moon' | 'dot' }) {
  const h = size / 2
  return (
    <g>
      <Paper d={slab(-h, -h, size, size, 3, 0.008)} fill={tone} lift={3} />
      <path d={slab(-h + 9, -h + 9, size - 18, size - 18, 5, 0.01)} fill={mix(tone, 'snow', 0.72)} />
      <g transform={`scale(${size / 100})`} fill={tone}>
        {mark === 'star' && <path d={starAt(0, 0, 27)} />}
        {mark === 'heart' && <path d="M0 24C-42 -4 -20 -34 0 -12C20 -34 42 -4 0 24Z" />}
        {mark === 'moon' && <path d="M8 -27A27 27 0 1 0 24 16A22 22 0 1 1 8 -27Z" />}
        {mark === 'dot' && <path d={disc(0, 0, 21, 3)} />}
      </g>
    </g>
  )
})

/** One sock, hanging from its cuff at 0,-46. Kinds differ in pattern as well as colour. */
export const SOCKS = 6
export const Sock = memo(function Sock({ kind }: { kind: number }) {
  const [tone = '', mark = ''] = [
    [mix('berry', 'plum', 0.06), palette.snow], [mix('dusk', 'night', 0.1), palette.honey], [palette.honey, palette.berry],
    [mix('moss', 'pine', 0.35), palette.snow], [mix('berry', 'snow', 0.55), palette.plum], [mix('plum', 'haze', 0.2), palette.honey],
  ][kind % SOCKS] ?? []
  const decoration = [
    'M-24 -22H26V-12H-24ZM-24 -2H26V8H-24ZM-22 18H52V28H-22Z',
    starAt(1, -14, 12) + starAt(2, 16, 12) + starAt(32, 24, 11),
    [[-8, -18], [12, -8], [-6, 6], [14, 18], [-4, 30], [34, 28]].map(([x = 0, y = 0], i) => disc(x, y, 6, i + 1)).join(''),
    'M-24 -14L-12 -24L0 -14L12 -24L26 -14V-4L12 -14L0 -4L-12 -14L-24 -4ZM-24 12L-12 2L0 12L12 2L26 12V22L12 12L0 22L-12 12L-24 22Z',
    'M2 6C-16 -6 -8 -20 2 -10C12 -20 20 -6 2 6ZM8 34C-10 22 -2 8 8 18C18 8 26 22 8 34Z',
    'M-10 -24H-3V40H-10ZM8 -24H15V40H8Z',
  ][kind % SOCKS]
  return (
    <g>
      <Paper d="M-24 -44L24 -46Q24 -10 26 0Q48 8 58 22Q62 42 40 44L-6 46Q-24 44 -24 22Z" fill={tone} lift={2.5} />
      <path d={decoration} fill={mark} />
      <Paper d={slab(-28, -52, 56, 20, 3)} fill={mix(tone, 'snow', 0.65)} lift={1.5} />
    </g>
  )
})

/** A flannel, for faces and bottoms. */
export const Flannel = memo(function Flannel({ tone = mix('haze', 'snow', 0.4) }: { tone?: string }) {
  return (
    <g>
      <Paper d={blob([[-58, -34], [-20, -46], [22, -38], [60, -44], [66, -4], [58, 38], [18, 44], [-22, 36], [-60, 44], [-66, 4]])} fill={tone} lift={3} />
      {line('M-44 -20Q0 -30 46 -22M-48 22Q0 14 46 24', palette.snow, 7)}
    </g>
  )
})

/** Up to three curls of whiff, in a green that is more funny than foul. */
export function Whiff({ x, y, strength }: { x: number; y: number; strength: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {[[-70, 0, 0.9], [0, -34, 1.15], [72, 4, 0.95]].slice(0, strength).map(([dx = 0, dy = 0, s = 1], i) => (
        <g key={i} transform={`translate(${dx} ${dy}) scale(${s})`} fill="none" strokeLinecap="round">
          <path d="M0 40C-26 20 24 4 0 -18C-18 -36 6 -54 22 -42C34 -30 18 -20 10 -28" stroke={mix('moss', 'pine', 0.35)} strokeWidth={13} />
          <path d="M0 40C-26 20 24 4 0 -18C-18 -36 6 -54 22 -42C34 -30 18 -20 10 -28" stroke={mix('moss', 'honey', 0.55)} strokeWidth={7} />
        </g>
      ))}
    </g>
  )
}

/** A pile of foam: overlapping paper bubbles at these places. */
export const Foam = memo(function Foam({ bubbles, lift = 2 }: { bubbles: readonly (readonly [x: number, y: number, r: number])[]; lift?: number }) {
  return (
    <g>
      {bubbles.map(([x, y, r], i) => (
        <g key={i}>
          <Paper d={disc(x, y, r, i + 1, 0.03)} fill={mix(palette.snow, i % 3 === 0 ? 'haze' : '#ffffff', i % 3 === 0 ? 0.28 : 0.6)} lift={lift} />
          <path d={`M${x - r * 0.55} ${y - r * 0.15}Q${x - r * 0.5} ${y - r * 0.6} ${x - r * 0.05} ${y - r * 0.6}`} fill="none" stroke="#ffffff" strokeWidth={Math.max(3, r * 0.12)} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
})

/** A dollop, with a few drips of its own. */
export function Dollop({ tone, size = 1, seed = 1 }: { tone: string; size?: number; seed?: number }) {
  const next = random(seed + 20)
  const points = Array.from({ length: 14 }, (_, i): XY => {
    const r = 25 * size * (i % 2 ? 0.88 + next() * 0.08 : 0.98 + next() * 0.2)
    return [Math.cos((i / 14) * Math.PI * 2) * r * 1.12, Math.sin((i / 14) * Math.PI * 2) * r]
  })
  return (
    <g>
      <Paper d={blob(points)} fill={tone} lift={2} />
      <path d={blob([[-10 * size, -9 * size], [0, -13 * size], [6 * size, -9 * size], [-2 * size, -6 * size]])} fill={mix(tone, 'snow', 0.5)} />
    </g>
  )
}
