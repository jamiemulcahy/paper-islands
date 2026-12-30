import { useEffect, useRef, useState, type ReactNode } from 'react'
import { blob, disc, type XY } from '../../../art/cut.ts'
import { mix, palette } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { prefersReducedMotion, useReducedMotion } from '../../../core/motion.ts'
import { armAt, both, Cloth, LEG, partsOf, TORSO } from './clothes.tsx'
import type { Hair, Look } from './saved.ts'
import { SLOTS, type Outfit, type Tint } from './wardrobe.ts'

/** fuss is a wobbly lip and no more: the baby never really cries. */
export type Mood = 'calm' | 'happy' | 'giggle' | 'fuss' | 'sour' | 'open' | 'chew' | 'surprise' | 'yawn' | 'sleepy' | 'sleep' | 'raspberry'
export type Arms = 'down' | 'out' | 'up' | 'peek' | 'mouth' | 'hold'

export interface BabyProps {
  look: Look
  mood?: Mood
  outfit?: Outfit
  arms?: Arms
  /** What's underneath. The baby always has something on; 'none' is for when bubbles or a towel do the covering. */
  under?: 'vest' | 'nappy' | 'none'
  /** Which nappy, when it shows. */
  nappy?: number
  /** Add one for a single bounce (or wriggle). */
  bounces?: number
  wriggles?: number
  /** Leave out what a high chair, bath or blanket hides. */
  legs?: boolean
  /** Which way the eyes go. */
  gaze?: { x: number; y: number }
  /** Over the skin and under the hat: splats, mud, foam. In the baby's coordinates. */
  over?: ReactNode
  /** Held in front, drawn last. */
  front?: ReactNode
}

export const NAPPIES: readonly Tint[] = [
  { fill: mix('snow', '#ffffff', 0.45), mark: mix('dusk', 'haze', 0.3), pattern: 'stars' },
  { fill: mix('honey', 'snow', 0.55), mark: mix('berry', 'honey', 0.2), pattern: 'hearts' },
  { fill: mix('moss', 'snow', 0.5), mark: mix('pine', 'moss', 0.4), pattern: 'spots' },
]
export const NAPPY = blob(both([[0, -74], [58, -80], [98, -76], [102, -34], [66, 2], [0, 14]]))

const HEAD = blob(both([[0, -398], [66, -386], [108, -340], [122, -272], [100, -212], [52, -188], [0, -182]]))
const ARM = blob([[-20, -10], [14, -16], [26, 18], [25, 66], [16, 92], [-14, 92], [-25, 66], [-26, 20]])
const TURN: Record<Arms, number> = { down: -26, out: -82, up: -152, peek: 166, mouth: 142, hold: 38 }
const LEAN: Partial<Record<Mood, number>> = { giggle: -5, fuss: 4, sleepy: 6, sleep: 9, surprise: -2, sour: 5, yawn: -3 }

/**
 * The baby, facing her, sitting on 0,0. About 400 wide and 430 tall. Seen from above on a mat or in the cot, the same
 * drawing is a baby lying down.
 */
export function Baby(props: BabyProps) {
  const { look, mood = 'calm', outfit = {}, arms = 'down', under = 'vest', nappy = 0, bounces = 0, wriggles = 0, legs = true, gaze, over, front } = props
  const body = useRef<SVGGElement>(null)
  useJolt(body, bounces, [0, -30, 0, -13, 0].map((y) => `translate(0px, ${y}px)`), 620)
  useJolt(body, wriggles, [0, -5, 5, -4, 3, 0].map((turn) => `rotate(${turn}deg)`), 700)

  const worn = SLOTS.map((slot) => partsOf(slot, outfit[slot]))
  const [hat, top, bottom, feet, extra] = worn as [Parts, Parts, Parts, Parts, Parts]
  const skinShade = mix(look.skin, 'plum', 0.2)
  const vest = mix('snow', '#ffffff', 0.35)
  const raised = arms === 'up' || arms === 'peek' || arms === 'mouth'
  // A full suit or trousers under a skirt: bottoms go on first, so a top hangs over them.
  const armsDrawn = ([-1, 1] as const).map((side) => (
    <g key={side} className="baby-limb" style={{ transform: armAt(side, TURN[arms]) }}>
      <Paper d={ARM} fill={look.skin} lift={2} />
      <Paper d={disc(0, 94, 22, 4, 0.03)} fill={look.skin} lift={1} />
      <path d="M-8 104L-9 113M4 105L5 114" stroke={skinShade} strokeWidth={3.5} strokeLinecap="round" />
      {under === 'vest' && !top.arm && <Paper d={blob([[-24, -14], [14, -20], [31, 10], [34, 34], [2, 42], [-32, 34], [-30, 12]])} fill={mix(vest, 'haze', 0.16)} lift={1.5} />}
      {top.arm}
    </g>
  ))
  return (
    <g ref={body} data-baby={mood}>
      {extra.back}
      {legs &&
        ([-1, 1] as const).map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <Paper d={LEG} fill={look.skin} lift={2} />
            <Paper d={disc(140, -34, 33, 3, 0.03)} fill={mix(look.skin, 'snow', 0.12)} lift={2} />
            <g fill={mix(look.skin, 'snow', 0.12)}>
              <path d={[[118, -58, 8], [132, -67, 8], [147, -68, 9], [162, -62, 11]].map(([x = 0, y = 0, r = 8], i) => disc(x, y, r, i + 2)).join('')} />
            </g>
            <path d={disc(142, -26, 13, 5)} fill={mix(look.skin, 'berry', 0.25)} opacity={0.6} />
            {bottom.leg}
            {top.leg}
            {feet.foot ?? top.foot}
          </g>
        ))}
      <Paper d={blob(both(TORSO))} fill={look.skin} lift={2} />
      {under === 'vest' ? (
        <>
          <Paper d={blob(both([[0, -178], [44, -200], [76, -158], [92, -86], [90, -30], [48, 6], [0, 12]]))} fill={vest} lift={1.5} />
          <path d="M-42 -196Q0 -160 42 -196" fill="none" stroke={mix('haze', 'snow', 0.4)} strokeWidth={6} />
          <path d={[-24, 0, 24].map((x, i) => disc(x, -8, 5, i + 1)).join('')} fill={mix('haze', 'dusk', 0.2)} />
        </>
      ) : (
        <path d="M-5 -98Q0 -92 5 -98" fill="none" stroke={skinShade} strokeWidth={4} strokeLinecap="round" />
      )}
      {under === 'nappy' && <Cloth d={NAPPY} tint={NAPPIES[nappy % 3] as Tint} box={[-110, -84, 110, 20]} />}
      {bottom.torso}
      {top.torso}
      {bottom.neck}
      {!raised && armsDrawn}
      {extra.neck}
      <g className="baby-head" style={{ transform: `translate(0px, -196px) rotate(${LEAN[mood] ?? 0}deg) translate(0px, 196px)` }}>
        <HairBehind {...look} />
        {[-1, 1].map((side) => (
          <g key={side}>
            <Paper d={disc(side * 119, -270, 21, 4)} fill={look.skin} lift={2} />
            <path d={disc(side * 119, -269, 10, 5)} fill={skinShade} opacity={0.6} />
          </g>
        ))}
        <Paper d={HEAD} fill={look.skin} lift={3} />
        <Face mood={mood} look={look} gaze={gaze} />
        <HairFront {...look} flat={hat.head !== undefined && outfit.hat?.style !== 'flowers' && outfit.hat?.style !== 'crown'} />
        {extra.face}
        {over}
        {hat.head}
      </g>
      {raised && armsDrawn}
      {front}
    </g>
  )
}
type Parts = ReturnType<typeof partsOf>

/** Plays once each time `count` goes up. Not at all with reduced motion. */
export function useJolt(element: { current: SVGGElement | null }, count: number, frames: readonly string[], duration: number): void {
  const seen = useRef(count)
  const [steps] = useState(frames)
  useEffect(() => {
    if (count === seen.current) return
    seen.current = count
    if (!prefersReducedMotion()) element.current?.animate(steps.map((transform) => ({ transform })), { duration, easing: 'ease-in-out' })
  }, [count, element, steps, duration])
}

const INK = palette.night

function Face({ mood, look, gaze }: { mood: Mood; look: Look; gaze?: { x: number; y: number } }) {
  const still = useReducedMotion()
  const open = mood === 'calm' || mood === 'fuss' || mood === 'open' || mood === 'surprise' || mood === 'raspberry'
  const [shut, setShut] = useState(false)
  useEffect(() => {
    if (!open || still) return
    const id = window.setTimeout(() => setShut(!shut), shut ? 150 : 4300)
    return () => window.clearTimeout(id)
  }, [open, still, shut])
  const mouth = mix('berry', 'plum', 0.45)
  const tongue = mix('berry', 'snow', 0.35)
  const line = (d: string, width = 6.5) => <path d={d} fill="none" stroke={INK} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  const big = mood === 'surprise' || mood === 'open'
  const eye = (x: number) => {
    const side = Math.sign(x)
    if (mood === 'giggle' || mood === 'sour') return line(`M${x - side * 14} -290L${x + side * 13} -276L${x - side * 14} -262`)
    if (mood === 'happy' || mood === 'chew') return line(`M${x - 16} -270Q${x} -294 ${x + 16} -270`)
    if (mood === 'sleep' || mood === 'yawn' || (shut && open)) return line(`M${x - 16} -278Q${x} -262 ${x + 16} -278`)
    const r = big ? 17 : 15
    return (
      <g>
        <circle cx={x} cy={-274} r={r} fill={INK} />
        <circle cx={x - 5 + (gaze?.x ?? 0) * 6} cy={-280 + (gaze?.y ?? 0) * 6} r={r * 0.36} fill={palette.snow} />
        {mood === 'sleepy' && (
          <>
            <path d={`M${x - 20} -296H${x + 20}V-275Q${x} -268 ${x - 20} -275Z`} fill={look.skin} />
            {line(`M${x - 17} -275Q${x} -268 ${x + 17} -275`, 5)}
          </>
        )}
      </g>
    )
  }
  return (
    <g>
      <g fill={mix('berry', look.skin, 0.35)} opacity={0.42}>
        <path d={disc(-80, -240, mood === 'chew' ? 27 : 21, 3)} />
        <path d={disc(80, -240, mood === 'chew' ? 27 : 21, 6)} />
      </g>
      {eye(-49)}
      {eye(49)}
      {mood === 'fuss' && line('M-66 -306L-36 -314M66 -306L36 -314', 5)}
      {(big || mood === 'yawn') && line('M-62 -314Q-48 -324 -34 -316M62 -314Q48 -324 34 -316', 5)}
      <path d="M-8 -252Q0 -243 8 -252" fill="none" stroke={mix(look.skin, 'plum', 0.42)} strokeWidth={5.5} strokeLinecap="round" />
      {(mood === 'calm' || mood === 'sleepy') && line('M-15 -226Q0 -211 15 -226')}
      {mood === 'sleep' && line('M-8 -222Q0 -215 8 -222', 5.5)}
      {mood === 'fuss' && line('M-19 -213Q-10 -227 0 -221Q10 -227 19 -213')}
      {mood === 'sour' && line('M-20 -221Q-13 -229 -7 -221T7 -221T20 -221')}
      {mood === 'chew' && line('M-14 -222Q0 -213 14 -224')}
      {(mood === 'happy' || mood === 'giggle') && (
        <>
          <path d={mood === 'happy' ? 'M-25 -231Q0 -236 25 -231Q22 -203 0 -202Q-22 -203 -25 -231Z' : 'M-32 -235Q0 -242 32 -235Q30 -197 0 -196Q-30 -197 -32 -235Z'} fill={mouth} />
          <path d={mood === 'happy' ? 'M-14 -209Q0 -219 14 -209Q8 -202 0 -202Q-8 -202 -14 -209Z' : 'M-19 -206Q0 -218 19 -206Q10 -196 0 -196Q-10 -196 -19 -206Z'} fill={tongue} />
          <path d="M-7 -235L-7 -227Q0 -224 7 -227L7 -235Z" fill={palette.snow} />
        </>
      )}
      {mood === 'surprise' && <path d={disc(0, -219, 13, 4)} fill={mouth} />}
      {(mood === 'open' || mood === 'yawn') && (
        <>
          <path d={blob(both([[0, -243], [22, -238], [27, -218], [18, -197], [0, -193]]))} fill={mouth} />
          <path d="M-17 -205Q0 -216 17 -205Q10 -194 0 -194Q-10 -194 -17 -205Z" fill={tongue} />
        </>
      )}
      {mood === 'raspberry' && (
        <>
          {line('M-20 -228Q0 -219 20 -228')}
          <Paper d={blob(both([[0, -227], [13, -225], [14, -207], [0, -199]]))} fill={tongue} lift={1} />
        </>
      )}
    </g>
  )
}

function HairBehind({ hair, hairTone }: Look & { hair: Hair }) {
  if (hair === 'puffs')
    return (
      <g>
        {[-1, 1].map((side) => (
          <Paper key={side} d={disc(side * 96, -384, 45, 5, 0.09)} fill={hairTone} lift={2} />
        ))}
      </g>
    )
  if (hair === 'bunches')
    return (
      <g>
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * 108} -352) scale(${side} 1) rotate(24)`}>
            <Paper d={blob([[-10, -14], [26, -30], [62, -18], [70, 12], [44, 26], [10, 16]])} fill={hairTone} lift={2} />
          </g>
        ))}
      </g>
    )
  return null
}

const CAPS: Record<Exclude<Hair, 'curl' | 'tuft'>, readonly XY[]> = {
  puffs: both([[0, -404], [70, -390], [112, -340], [118, -304], [96, -326], [58, -356], [0, -366]]),
  fringe: [[0, -406], [70, -394], [116, -342], [126, -280], [108, -290], [96, -328], [62, -334], [30, -326], [-4, -334], [-38, -326], [-72, -334], [-98, -326], [-108, -290], [-126, -280], [-116, -342], [-70, -394]],
  fluff: [[-122, -300], [-128, -336], [-108, -352], [-112, -384], [-76, -390], [-64, -418], [-26, -406], [4, -426], [32, -406], [66, -416], [78, -388], [112, -382], [108, -350], [128, -334], [120, -300], [100, -318], [82, -346], [48, -350], [22, -364], [-8, -350], [-40, -362], [-66, -344], [-88, -340], [-102, -316]],
  bunches: [[0, -404], [66, -392], [112, -344], [120, -300], [92, -318], [44, -352], [8, -372], [-34, -346], [-88, -318], [-120, -300], [-112, -344], [-66, -392]],
}

function HairFront({ hair, hairTone, flat }: Look & { flat: boolean }) {
  if (hair === 'tuft')
    return flat ? null : <Paper d="M-34 -388C-40 -414 -22 -436 -2 -440C-8 -428 -6 -420 0 -414C6 -432 26 -442 44 -434C32 -426 30 -416 36 -406C46 -412 58 -410 64 -402C50 -398 42 -380 20 -374C0 -368 -28 -370 -34 -388Z" fill={hairTone} lift={2} />
  if (hair === 'curl')
    return (
      <g>
        {!flat && <path d="M-16 -386C-26 -420 14 -442 30 -420C42 -402 18 -388 10 -402" fill="none" stroke={hairTone} strokeWidth={13} strokeLinecap="round" />}
        <Paper d={blob([[-72, -378], [-30, -400], [0, -402], [34, -400], [74, -376], [36, -374], [10, -360], [-14, -376], [-40, -366]])} fill={hairTone} lift={1.5} />
      </g>
    )
  return <Paper d={blob(CAPS[hair])} fill={hairTone} lift={2} />
}
