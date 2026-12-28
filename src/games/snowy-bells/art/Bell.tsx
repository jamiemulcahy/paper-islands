import { memo, useEffect, useRef } from 'react'
import { disc, slab, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { prefersReducedMotion } from '../../../core/motion.ts'
import { STRAP, TALL } from '../layout.ts'

/** Drawn 200 wide across the lip and 220 tall, crown at 0,0, then scaled. */
const BODY = 'M0 0C32 -1 53 14 57 48C61 98 68 140 99 184Q106 199 92 203Q0 224 -92 203Q-106 199 -99 184C-68 140 -61 98 -57 48C-53 14 -32 -1 0 0Z'

/** Half the bell's width at a height, read off the curve above, so bands fit the paper exactly. */
const SIDE: readonly XY[] = [[0, 0], [32, 6], [47, 18], [55, 34], [57.5, 48], [60, 75], [64, 104], [71, 131], [82, 157], [99, 184], [101, 194]]
function half(y: number): number {
  for (let i = 1; i < SIDE.length; i++) {
    const [[x0, y0], [x1, y1]] = [SIDE[i - 1] ?? [0, 0], SIDE[i] ?? [0, 0]]
    if (y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
  }
  return 100
}
/** A strip round the bell, sagging a little in the middle as it goes round the curve. */
function band(top: number, bottom: number, sag = 12): string {
  const [a, m, b] = [half(top), half((top + bottom) / 2), half(bottom)]
  return `M${-a} ${top}Q0 ${top + sag * 1.7} ${a} ${top}Q${m} ${(top + bottom) / 2} ${b} ${bottom}Q0 ${bottom + sag * 1.9} ${-b} ${bottom}Q${-m} ${(top + bottom) / 2} ${-a} ${top}Z`
}
/** Points spaced round the bell at a height, for dots and diamonds. */
const around = (y: number, count: number, sag = 11): XY[] =>
  Array.from({ length: count }, (_, i) => {
    const u = ((i + 0.5) / count) * 2 - 1
    return [u * half(y) * 0.96, y + sag * (1 - u * u)]
  })

const star = (cx: number, cy: number, r: number) =>
  'M' + Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const length = i % 2 ? r * 0.46 : r
    return `${(cx + Math.cos(a) * length).toFixed(1)} ${(cy + Math.sin(a) * length).toFixed(1)}`
  }).join('L') + 'Z'
const diamond = ([x, y]: XY, w: number, h: number) => `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`
const HEART = 'M0 142C-20 126 -38 112 -36 92C-34 74 -10 70 0 88C10 70 34 74 36 92C38 112 20 126 0 142Z'

/** Low bells are deep in colour, high ones pale, so the order shows even in black and white. */
const COLOURS = [
  mix('plum', 'berry', 0.25),
  mix('berry', 'plum', 0.08),
  mix('ginger', 'berry', 0.2),
  mix('pine', 'moss', 0.35),
  mix('ginger', 'honey', 0.62),
  mix('moss', 'snow', 0.28),
  mix('haze', 'dusk', 0.12),
  palette.snow,
]

function Pattern({ bell }: { bell: number }) {
  const cream = palette.snow
  switch (bell) {
    case 0: // Three stripes.
      return <path d={band(62, 74) + band(90, 106) + band(124, 142)} fill={mix(cream, 'berry', 0.12)} />
    case 1: // Dots.
      return <path d={[...around(66, 4), ...around(97, 5), ...around(130, 5)].map(([x, y], i) => disc(x, y, 8.5, i + 1)).join('')} fill={cream} />
    case 2: // Zigzag.
      return (
        <>
          <path d={band(66, 136)} fill={mix('ginger', 'plum', 0.6)} />
          <path d="M-59 98L-42 122L-24 92L-8 126L9 94L25 125L42 92L62 102" fill="none" stroke={cream} strokeWidth={13} strokeLinejoin="round" />
        </>
      )
    case 3: // One heart.
      return <Paper d={HEART} fill={cream} lift={1.5} />
    case 4: // Scallops, like roof tiles.
      return (
        <path
          d={[66, 98, 130].map((y, row) => around(y, 4 + row).map(([x, at]) => { const r = (half(y) / (4 + row)) * 0.92; return `M${x - r} ${at - 8}A${r} ${r * 1.1} 0 0 0 ${x + r} ${at - 8}Z` }).join('')).join('')}
          fill={mix('ginger', 'plum', 0.35)}
        />
      )
    case 5: // One star.
      return <Paper d={star(0, 108, 44)} fill={palette.pine} lift={1.5} />
    case 6: // Diamonds.
      return (
        <>
          <path d={band(74, 132)} fill={mix('dusk', 'night', 0.3)} />
          <path d={around(103, 4).map((p) => diamond(p, 12, 22)).join('')} fill={cream} />
        </>
      )
    default: // Berries and leaves.
      return (
        <>
          <path d="M-4 104C-20 78 -46 78 -52 90C-44 110 -22 116 -4 104ZM4 104C20 78 46 78 52 90C44 110 22 116 4 104Z" fill={palette.pine} />
          <path d={disc(-12, 112, 12, 2) + disc(12, 112, 12, 3) + disc(0, 94, 12, 4)} fill={palette.berry} />
        </>
      )
  }
}

/** Just the bell, hanging from its strap at 0,0. */
export const BellArt = memo(function BellArt({ bell, width }: { bell: number; width: number }) {
  const colour = COLOURS[bell] ?? palette.snow
  const size = (width / 200) * (TALL / 1.1)
  return (
    <g>
      <path d={slab(-width * 0.05, -8, width * 0.1, STRAP + 12, bell + 2)} fill={shade.woodDark} />
      <g transform={`translate(0 ${STRAP}) scale(${size})`}>
        <Paper d="M-26 6Q-28 -16 0 -17Q28 -16 26 6Z" fill={mix(colour, 'plum', 0.35)} lift={2} />
        <Paper d={BODY} fill={colour} lift={5} />
        <Pattern bell={bell} />
        <path d={band(168, 186, 13)} fill={mix(colour, 'plum', 0.38)} />
      </g>
    </g>
  )
})

const CLAPPER = memo(function Clapper({ width }: { width: number }) {
  const size = width / 200
  return (
    <g transform={`translate(0 ${STRAP}) scale(${size})`}>
      <Paper d={disc(0, 222, 19, 4)} fill={shade.woodDark} lift={2} />
    </g>
  )
})

/** The angle something is turned to right now, so a second ring carries on from there instead of jumping. */
function angleOf(element: Element): number {
  const found = /matrix\(([^,]+),([^,]+)/.exec(window.getComputedStyle(element).transform)
  return found ? (Math.atan2(Number(found[2]), Number(found[1])) * 180) / Math.PI : 0
}
const turn = (degrees: number): string => `rotate(${degrees.toFixed(2)}deg)`

/** A bell that swings from 0,0 and settles, once each time `rings` goes up. */
export const Bell = memo(function Bell({ bell, width, rings }: { bell: number; width: number; rings: number }) {
  const body = useRef<SVGGElement>(null)
  const clapper = useRef<SVGGElement>(null)
  const seen = useRef(rings)
  useEffect(() => {
    if (rings === seen.current) return
    seen.current = rings
    const swing = (element: SVGGElement | null, reach: number) => {
      if (!element) return
      const from = angleOf(element)
      element.getAnimations?.().forEach((old) => old.cancel())
      element.animate(
        [
          { transform: turn(from), easing: 'ease-out' },
          { transform: turn(reach), offset: 0.14, easing: 'ease-in-out' },
          { transform: turn(reach * -0.62), offset: 0.38, easing: 'ease-in-out' },
          { transform: turn(reach * 0.34), offset: 0.6, easing: 'ease-in-out' },
          { transform: turn(reach * -0.14), offset: 0.81, easing: 'ease-in-out' },
          { transform: turn(0) },
        ],
        { duration: 1900 },
      )
    }
    const side = rings % 2 ? 1 : -1
    const calm = prefersReducedMotion() ? 0.4 : 1
    swing(body.current, 8.5 * side * calm)
    swing(clapper.current, -5 * side * calm)
  }, [rings])
  return (
    <g ref={body}>
      <g ref={clapper}>
        <CLAPPER width={width} />
      </g>
      <BellArt bell={bell} width={width} />
    </g>
  )
})
