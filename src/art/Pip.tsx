import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion, useReducedMotion } from '../core/motion.ts'
import { blob, cut } from './cut.ts'
import { mix, palette, shade } from './palette.ts'
import { Paper } from './Paper.tsx'

export type PipPose = 'watch' | 'look' | 'point' | 'happy' | 'sleep'

export interface PipProps {
  /** Where the feet stand. Pip is about 190 wide and 180 tall at scale 1. */
  x: number
  y: number
  scale?: number
  facing?: 'left' | 'right'
  pose?: PipPose
  /** Add one to make Pip hop, once. */
  hops?: number
}

const brown = mix('ginger', 'plum', 0.55)
const brownDark = mix('ginger', 'plum', 0.8)
const breast = mix('berry', 'honey', 0.3)

const BODY = blob([[6, -172], [44, -162], [72, -130], [82, -88], [66, -44], [26, -18], [-26, -17], [-66, -42], [-80, -86], [-64, -134], [-32, -164]])
const BELLY = blob([[70, -78], [58, -38], [24, -17], [-22, -17], [-48, -36], [-34, -66], [12, -82]])
const COLLAR = blob([[26, -165], [60, -148], [80, -110], [78, -74], [56, -46], [16, -40], [-14, -62], [-24, -100], [-6, -144]])
const BREAST = blob([[34, -158], [62, -142], [78, -108], [74, -76], [52, -54], [18, -50], [-4, -70], [-10, -102], [6, -142]])
const WING = blob([[-14, -118], [-42, -120], [-70, -92], [-92, -50], [-112, -26], [-66, -34], [-26, -50], [-4, -84]])
const FEATHERS = blob([[-30, -98], [-54, -88], [-80, -56], [-98, -34], [-60, -44], [-30, -62]])
/** The wing held out, from the shoulder at 0,0. */
const REACH =
  'M-16 -4C-8 -24 14 -22 32 -8C54 10 84 14 116 0Q131 -6 134 1Q135 8 122 13Q133 13 132 20Q130 27 114 27Q121 31 116 36Q109 41 92 38C62 46 28 42 4 28C-12 18 -22 10 -16 -4Z'
const REACH_FEATHERS = 'M10 18C36 32 66 32 98 23Q108 21 114 27Q121 31 116 36Q109 41 92 38C62 44 30 38 10 18Z'
const TAIL = cut([[-56, -74], [-132, -62], [-140, -36], [-58, -34]], 4, 0.05)
const FOOT = 'M-3 -26 L3 -26 L3 -5 L15 1 L13 5 L1 1 L-11 5 L-13 1 L-3 -5Z'

/** The same shapes for a game that draws Pip on a canvas. */
export const PIP = { BODY, BELLY, COLLAR, BREAST, WING, FEATHERS, TAIL, FOOT, brown, brownDark, breast } as const

/**
 * The guide in every game: a small round robin who watches, tilts, points and hops. Never sad, never in the way.
 * For Pip as a guide who repeats the instruction when tapped, use <Guide> from core.
 */
export function Pip({ x, y, scale = 1, facing = 'right', pose = 'watch', hops = 0 }: PipProps) {
  const hopper = useRef<SVGGElement>(null)
  const seen = useRef(hops)
  useEffect(() => {
    if (hops === seen.current) return
    seen.current = hops
    if (prefersReducedMotion()) return
    hopper.current?.animate(
      [
        { transform: 'translate(0px, 0px)', easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: 'translate(0px, -34px)', easing: 'cubic-bezier(.6,0,.8,.3)' },
        { transform: 'translate(0px, 0px)' },
      ],
      { duration: 520 },
    )
  }, [hops])

  const asleep = pose === 'sleep'
  const blinking = useBlink(pose === 'watch' || pose === 'look' || pose === 'point')
  const lean = { watch: 0, look: 9, point: 4, happy: -5, sleep: 5 }[pose]
  const wing = { watch: 0, look: 0, point: 0, happy: 38, sleep: -6 }[pose]

  return (
    <g transform={`translate(${x} ${y}) scale(${facing === 'left' ? -scale : scale} ${scale})`}>
      <g ref={hopper}>
        {!asleep && (
          <g fill={brownDark}>
            <path d={FOOT} transform="translate(-14 0)" />
            <path d={FOOT} transform="translate(20 0)" />
          </g>
        )}
        <g className="pip-lean" style={{ transform: `translate(0px, ${asleep ? 16 : 0}px) rotate(${lean}deg)` }}>
          <Paper d={TAIL} fill={brownDark} lift={2} transform={asleep ? 'rotate(-10 -56 -50)' : 'rotate(12 -56 -50)'} />
          <Paper d={BODY} fill={brown} lift={3} />
          <path d={BELLY} fill={palette.snow} />
          <path d={COLLAR} fill={mix('haze', 'snow', 0.15)} />
          <Paper d={BREAST} fill={breast} lift={1} />
          <Paper d={cut([[70, -127], [103, -112], [70, -101]], 2, 0.05)} fill={mix('honey', 'plum', 0.3)} lift={1} />
          {asleep || pose === 'happy' || blinking ? (
            <path
              d={pose === 'happy' ? 'M30 -114 Q41 -130 52 -114' : 'M30 -120 Q41 -108 52 -120'}
              fill="none"
              stroke={palette.night}
              strokeWidth={6}
              strokeLinecap="round"
            />
          ) : (
            <>
              <circle cx={41} cy={-118} r={10} fill={palette.night} />
              <circle cx={38} cy={-122} r={3} fill={palette.snow} />
            </>
          )}
          {pose === 'point' ? (
            // Swung forward from the shoulder: a soft curve, with the feather tips fanned at the end.
            <g key="pointing" transform="translate(-10 -100)">
              <g className="pip-point">
                <Paper d={REACH} fill={brownDark} lift={2} />
                <path d={REACH_FEATHERS} fill={mix(brownDark, shade.shadow, 0.18)} />
              </g>
            </g>
          ) : (
            <g key="folded" className="pip-wing" style={{ transform: `translate(-14px, -108px) rotate(${wing}deg) translate(14px, 108px)` }}>
              <Paper d={WING} fill={brownDark} lift={2} />
              <path d={FEATHERS} fill={mix(brownDark, shade.shadow, 0.18)} />
            </g>
          )}
        </g>
      </g>
    </g>
  )
}

/** A slow blink now and then, so Pip looks alive without drawing the eye. */
function useBlink(allowed: boolean): boolean {
  const still = useReducedMotion()
  const [shut, setShut] = useState(false)
  useEffect(() => {
    if (!allowed || still) return
    const id = window.setTimeout(() => setShut(!shut), shut ? 160 : 5200)
    return () => window.clearTimeout(id)
  }, [allowed, still, shut])
  return allowed && !still && shut
}
