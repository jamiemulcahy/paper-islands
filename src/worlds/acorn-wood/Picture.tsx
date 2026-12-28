import { memo } from 'react'
import { blob, cut, disc, random, slab } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo } from '../../art/scenery.tsx'
import type { PictureProps } from '../../core/game.ts'
import { hazelStanding } from '../../games/acorn-wood/art/hazel.ts'
import { PaperArt } from '../../games/acorn-wood/art/PaperArt.tsx'
import { placed } from '../../games/acorn-wood/art/sheets.ts'

const amber = mix('honey', 'ginger', 0.3)
const rust = mix('ginger', 'berry', 0.42)
const gold = mix('honey', 'snow', 0.12)
const bark = mix('ginger', 'plum', 0.68)
const grass = mix('moss', 'honey', 0.32)
const plank = mix('ginger', 'snow', 0.3)

/**
 * An island of autumn wood on the start page, with a rope bridge to run across. The near end of the bridge is kept
 * clear for Hazel, who stands on HAZEL. When the site sleeps, so does she.
 */
export const HAZEL = { x: -196, y: -120 } as const
const AWAKE = placed(hazelStanding(), HAZEL.x, HAZEL.y, { scale: 1 })
const ASLEEP = placed(hazelStanding('blink'), HAZEL.x, HAZEL.y, { scale: 1 })

export default memo(function Picture({ asleep }: PictureProps) {
  return (
    <g>
      <Paper d={blob([[-304, -22], [-240, -36], [0, -42], [240, -36], [306, -20], [280, 24], [150, 40], [-20, 44], [-190, 38], [-280, 22]])} fill={mix('plum', 'ginger', 0.45)} lift={5} />
      <Paper d={blob([[-240, -20], [-226, -90], [-150, -128], [-60, -132], [20, -124], [130, -150], [230, -120], [272, -20], [0, 0]])} fill={mix(grass, 'pine', 0.42)} lift={6} />
      <Slim x={-92} y={-118} height={290} tone={mix(rust, 'plum', 0.2)} seed={3} />
      <Slim x={-24} y={-118} height={360} tone={amber} seed={5} />
      <Slim x={250} y={-90} height={300} tone={gold} seed={7} />
      {/* Two banks with a stream between. */}
      <path d={blob([[-70, -60], [0, -66], [40, -50], [30, 24], [-60, 26], [-90, -10]])} fill={mix('dusk', 'haze', 0.4)} />
      <path d="M-56 -30Q-30 -38 -8 -30M-40 -6Q-14 -14 16 -5" fill="none" stroke={palette.snow} strokeWidth={4} strokeLinecap="round" />
      <Bank d={LEFT_BANK} turf={LEFT_TURF} />
      <Bank d={RIGHT_BANK} turf={RIGHT_TURF} />
      <Oak asleep={asleep} />
      <Bridge />
      <Fallen />
      <PaperArt art={asleep ? ASLEEP : AWAKE} />
    </g>
  )
})

const LEFT_BANK = blob([[-304, -10], [-300, -80], [-272, -116], [-210, -124], [-140, -118], [-98, -96], [-92, -50], [-66, -14], [-90, 14], [-190, 20], [-280, 12]])
const LEFT_TURF = blob([[-306, -62], [-296, -94], [-268, -118], [-210, -126], [-140, -120], [-96, -98], [-86, -66], [-98, -50], [-120, -60], [-146, -42], [-176, -56], [-204, -36], [-236, -52], [-262, -34], [-292, -46]])
const RIGHT_BANK = blob([[20, 14], [14, -40], [36, -96], [90, -112], [190, -108], [270, -84], [304, -40], [300, -6], [220, 14], [110, 20]])
const RIGHT_TURF = blob([[12, -58], [34, -98], [90, -114], [190, -110], [272, -86], [306, -48], [298, -24], [272, -36], [246, -18], [214, -34], [180, -14], [148, -32], [112, -16], [80, -36], [50, -22], [24, -36]])

/** Bare earth with turf hanging over the edge. */
function Bank({ d, turf }: { d: string; turf: string }) {
  return (
    <g>
      <Paper d={d} fill={mix('ginger', 'plum', 0.3)} lift={7} />
      <Paper d={turf} fill={grass} lift={3} />
    </g>
  )
}

/** Planks on two ropes, sagging over the stream. */
function Bridge() {
  const [from, to, sag] = [-122, 52, 34]
  const at = (t: number): readonly [number, number] => [from + (to - from) * t, -112 + (1 - (2 * t - 1) ** 2) * sag]
  const posts = [[from - 6, -106], [to + 6, -102]] as const
  return (
    <g>
      <path d={`M${from - 6} -158Q${(from + to) / 2} -92 ${to + 6} -154`} fill="none" stroke={mix(bark, 'night', 0.1)} strokeWidth={4.5} />
      {[0.2, 0.4, 0.6, 0.8].map((t) => (
        <path key={t} d={`M${at(t)[0]} ${at(t)[1]}V${at(t)[1] - 44 + Math.abs(t - 0.5) * 8}`} stroke={mix(bark, 'night', 0.1)} strokeWidth={3} />
      ))}
      {Array.from({ length: 9 }, (_, i) => {
        const [x, y] = at((i + 0.5) / 9)
        return <Paper key={i} d={slab(x - 8.5, y - 5, 17, 13, i + 1, 0.04)} fill={i % 2 ? plank : mix(plank, 'ginger', 0.3)} lift={1.5} />
      })}
      {posts.map(([x, y], i) => (
        <Paper key={i} d={slab(x - 6, y - 58, 12, 64, i + 2)} fill={bark} lift={2} />
      ))}
    </g>
  )
}

/** A leafy edge: scallops all the way round an oval. */
function leafy(cx: number, cy: number, rx: number, ry: number, count: number, seed: number): string {
  const next = random(seed)
  const points = Array.from({ length: count }, (_, i) => {
    const a = ((i + (next() - 0.5) * 0.4) / count) * Math.PI * 2
    const r = 0.94 + next() * 0.12
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r] as const
  })
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const [x0, y0] = points[0] ?? [cx, cy]
  let d = `M${at(x0, y0)}`
  points.forEach(([x, y], i) => {
    const [x2, y2] = points[(i + 1) % count] ?? [x0, y0]
    d += `Q${at(cx + ((x + x2) / 2 - cx) * 1.3, cy + ((y + y2) / 2 - cy) * 1.3)} ${at(x2, y2)}`
  })
  return d + 'Z'
}

const LEAF = 'M0 -11Q9 -4 1 11Q-9 3 0 -11Z'

interface Crown {
  cx: number
  cy: number
  rx: number
  ry: number
  tone: string
  seed: number
}

/** A paper crown with loose leaves on it, lighter towards the upper left where the light comes from. */
function Leaves({ cx, cy, rx, ry, tone, seed, count }: Crown & { count: number }) {
  const next = random(seed + 1)
  return (
    <g>
      <Paper d={leafy(cx, cy, rx, ry, 14, seed)} fill={tone} lift={4} />
      {Array.from({ length: count }, (_, i) => {
        const [a, r] = [next() * Math.PI * 2, Math.sqrt(next()) * 0.84]
        const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]
        return <path key={i} d={LEAF} transform={`translate(${(cx + x * rx).toFixed(1)} ${(cy + y * ry).toFixed(1)}) rotate(${Math.round(next() * 180)})`} fill={x + y < 0.1 ? mix(tone, 'snow', 0.28) : mix(tone, 'plum', 0.2)} />
      })}
    </g>
  )
}

/** A slender tree with one tall crown, standing on y. */
function Slim({ x, y, height, tone, seed }: { x: number; y: number; height: number; tone: string; seed: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={cut([[-5, -height * 0.6], [4, -height * 0.6], [8, 6], [-8, 6]], seed)} fill={mix(bark, 'snow', 0.18)} lift={1.5} />
      <Leaves cx={0} cy={-height * 0.64} rx={height * 0.2} ry={height * 0.36} tone={tone} seed={seed} count={11} />
    </g>
  )
}

const BEHIND: readonly Crown[] = [
  { cx: 50, cy: -318, rx: 84, ry: 62, tone: mix(rust, 'plum', 0.15), seed: 2 },
  { cx: 226, cy: -312, rx: 78, ry: 66, tone: mix(rust, 'plum', 0.08), seed: 4 },
]
const FRONT: readonly Crown[] = [
  { cx: 138, cy: -392, rx: 112, ry: 86, tone: mix('ginger', 'honey', 0.3), seed: 6 },
  { cx: 88, cy: -346, rx: 78, ry: 56, tone: amber, seed: 8 },
  { cx: 186, cy: -338, rx: 70, ry: 52, tone: mix('ginger', 'honey', 0.55), seed: 11 },
]

/** The old oak: somebody lives in it. */
function Oak({ asleep }: { asleep: boolean }) {
  return (
    <g>
      {BEHIND.map((crown) => <Leaves key={crown.seed} {...crown} count={12} />)}
      <g transform="translate(26 -28)">
        <Paper
          d="M42 -52Q78 -80 80 -150Q78 -196 30 -226L-8 -240L-4 -250L42 -240Q82 -226 94 -204Q100 -250 92 -300L116 -302Q122 -250 128 -214Q144 -244 184 -262L192 -252Q152 -226 146 -184Q142 -90 188 -48Q150 -62 138 -46Q118 -58 100 -44Q82 -58 42 -52Z"
          fill={bark}
          lift={4}
        />
        <path d="M92 -190Q100 -130 88 -76M130 -176Q124 -130 136 -84" fill="none" stroke={mix(bark, 'night', 0.3)} strokeWidth={3} strokeLinecap="round" />
        <Halo x={112} y={-140} r={asleep ? 110 : 80} strength={1.2} />
        <Paper d={disc(112, -140, 24, 5, 0.04)} fill={mix(bark, 'snow', 0.25)} lift={1} />
        <g data-night="lit">
          <path d={disc(112, -140, 18, 6, 0.03)} fill={palette.honey} />
          <path d={disc(112, -140, 12, 4, 0.03)} fill={shade.lamplight} />
        </g>
        <path d={slab(110, -159, 4, 38, 2)} fill={bark} />
        <path d={slab(93, -142, 38, 4, 3)} fill={bark} />
        <Acorn x={0} y={-242} scale={1.1} />
        <Acorn x={28} y={-228} scale={0.95} />
        <Acorn x={186} y={-256} />
      </g>
      {FRONT.map((crown) => <Leaves key={crown.seed} {...crown} count={15} />)}
    </g>
  )
}

/** Hanging from its stalk at x, y. */
function Acorn({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-1.5 0L1.5 0L2 10L-2 10Z" fill={bark} />
      <Paper d="M-10 19Q-11 34 0 43Q11 34 10 19Z" fill={mix('honey', 'ginger', 0.5)} lift={1} />
      <Paper d="M-13 20Q-13 8 0 8Q13 8 13 20Q0 25 -13 20Z" fill={mix('ginger', 'plum', 0.4)} lift={1} />
    </g>
  )
}

function Fallen() {
  const next = random(17)
  return (
    <g>
      {Array.from({ length: 24 }, (_, i) => {
        const left = i % 2 === 0
        const x = left ? -280 + next() * 180 : 50 + next() * 230
        const y = (left ? -98 : -76) + next() * 44
        return <path key={i} d={LEAF} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(next() * 180)}) scale(0.9 0.7)`} fill={[amber, rust, gold][i % 3]} />
      })}
    </g>
  )
}
