import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { slab } from '../art/cut.ts'
import { mix, palette } from '../art/palette.ts'
import { Paper } from '../art/Paper.tsx'
import type { Point } from './geometry.ts'
import { prefersReducedMotion } from './motion.ts'
import { say, type LineId } from './voice.ts'

export const HINT_TIMES = { intro: 1_300, glow: 8_000, show: 16_000 } as const

/** 'rest': nothing. 'glow': light up the useful thing. 'show': the ghost hand is demonstrating. */
export type HintPhase = 'rest' | 'glow' | 'show'

export interface Hint {
  phase: HintPhase
  /** The demonstration has finished. <HintHand> calls this for you. */
  finish(): void
  /** Say it and show it again now. <Guide> calls this when Pip is tapped. */
  replay(): void
}

export interface HintOptions {
  onlyWhenAsked?: boolean
  /** Milliseconds without a touch before the introduction. */
  whenQuiet?: number
  /**
   * Introduce it now, once, even if she's busy: the move is shown while she carries on playing, and her touches
   * neither put it off nor send it away. Only for the way out of a game she could otherwise play for ever.
   */
  insist?: boolean
}

/**
 * Help that comes from waiting, never from mistakes. When `step` changes, the line is spoken and the move shown
 * once. After that: 8 idle seconds, a glow; 16, one more demonstration; then quiet until she touches something.
 * Pass null for no hints (during an animation, or at the ending). `onlyWhenAsked` waits for Pip to be tapped.
 *
 * Touching something before the introduction skips it: she's already busy. For a step that arrives while she is
 * busy with something else, give `whenQuiet`: the introduction then waits for a pause that long instead.
 */
export function useHint(step: string | null, line?: LineId, { onlyWhenAsked = false, whenQuiet, insist = false }: HintOptions = {}): Hint {
  const [state, setState] = useState<{ step: string | null; phase: HintPhase }>({ step: null, phase: 'rest' })
  const insisting = useRef(insist)
  useEffect(() => {
    insisting.current = insist // Read as she touches, so a step can start to insist without being introduced afresh.
  }, [insist])
  const actions = useRef({ finish: () => {}, replay: () => {} })

  useEffect(() => {
    if (step === null) return
    let timers: number[] = []
    let introduced = false
    let replaying = false
    /** She has pressed something since this step began. Until then, any lift or move belongs to the touch that began it. */
    let pressed = false
    let shown = false
    let insisted = false
    const to = (phase: HintPhase) => setState((was) => (was.step === step && was.phase === phase ? was : { step, phase }))
    const later = (ms: number, act: () => void) => timers.push(window.setTimeout(act, ms))
    const clear = () => {
      timers.forEach((id) => window.clearTimeout(id))
      timers = []
    }
    const show = () => {
      if (line) say(line)
      to('show')
    }
    const wait = () => {
      clear()
      if (onlyWhenAsked) return
      later(HINT_TIMES.glow, () => to('glow'))
      later(HINT_TIMES.show, show)
    }
    const introduce = () => {
      clear()
      insisted = insisting.current
      later(insisted ? HINT_TIMES.intro : (whenQuiet ?? HINT_TIMES.intro), () => {
        shown = true
        show()
      })
    }
    let lastMove = 0
    const active = (event: Event) => {
      if (event.type === 'pointermove') {
        // Only a drag counts as busy; a mouse resting on the scene doesn't.
        if (!(event as PointerEvent).buttons || event.timeStamp - lastMove < 1000) return
        lastMove = event.timeStamp
      }
      if (event.type === 'pointerup' && replaying) {
        replaying = false // The end of the tap on Pip that asked for this.
        return
      }
      if (insisting.current && !introduced) {
        if (!insisted && !shown) introduce()
        if (insisted) return
      }
      if (event.type === 'pointerdown' || event.type === 'keydown') pressed = true
      if (!introduced && !shown && !onlyWhenAsked && (!pressed || whenQuiet !== undefined)) return introduce()
      introduced = true
      to('rest')
      wait()
    }
    actions.current = {
      finish() {
        to('rest')
        if (!introduced) wait()
        introduced = true
      },
      replay() {
        clear()
        replaying = true
        shown = true
        show()
      },
    }
    if (!onlyWhenAsked) introduce()
    const events = ['pointerdown', 'pointerup', 'pointermove', 'keydown']
    events.forEach((type) => window.addEventListener(type, active, true))
    return () => {
      clear()
      events.forEach((type) => window.removeEventListener(type, active, true))
      actions.current = { finish: () => {}, replay: () => {} }
    }
  }, [step, line, onlyWhenAsked, whenQuiet])

  const finish = useCallback(() => actions.current.finish(), [])
  const replay = useCallback(() => actions.current.replay(), [])
  const phase = state.step === step ? state.phase : 'rest'
  return useMemo(() => ({ phase, finish, replay }), [phase, finish, replay])
}

const HAND =
  'M-13 12Q-13 -2 0 -2Q13 -2 13 12L14 62Q17 52 28 53Q38 54 39 66Q44 58 53 60Q63 62 63 74Q68 69 75 72Q83 76 82 88L80 122Q78 156 50 162L16 162Q-6 160 -18 138L-44 100Q-52 88 -44 80Q-36 73 -26 82L-13 97Z'

export interface HintHandProps {
  hint: Hint
  /** Where to press. */
  from: Point
  /** Where to drag to. Leave out to show a tap. */
  to?: Point
  /** A pale copy of the piece, drawn around 0,0, that travels with the hand. */
  children?: ReactNode
}

/** The paper hand that shows the move, once, while `hint.phase` is 'show'. Draw it last, on top. */
export function HintHand({ hint, from, to, children }: HintHandProps) {
  if (hint.phase !== 'show') return null
  return (
    <Demonstration key={`${from.x},${from.y}`} from={from} to={to} done={hint.finish}>
      {children}
    </Demonstration>
  )
}

function Demonstration({ from, to, done, children }: { from: Point; to?: Point; done(): void; children?: ReactNode }) {
  const mover = useRef<SVGGElement>(null)
  const hand = useRef<SVGGElement>(null)
  const [start] = useState({ from, to: to ?? from })
  const drags = to !== undefined

  useEffect(() => {
    const [a, b] = [start.from, start.to].map((p) => `translate(${p.x}px, ${p.y}px)`) as [string, string]
    const still = prefersReducedMotion()
    const duration = drags ? 3400 : 2200
    const soft = 'cubic-bezier(.45,.05,.35,1)'
    // With reduced motion the hand appears at the start, fades, then appears at the end.
    const path: Keyframe[] = !drags
      ? [{ transform: a, opacity: 0 }, { transform: a, opacity: 1, offset: 0.2 }, { transform: a, opacity: 1, offset: 0.8 }, { transform: a, opacity: 0 }]
      : still
        ? [
            { transform: a, opacity: 0 },
            { transform: a, opacity: 1, offset: 0.12 },
            { transform: a, opacity: 1, offset: 0.36 },
            { transform: a, opacity: 0, offset: 0.48, easing: 'step-end' },
            { transform: b, opacity: 0, offset: 0.52 },
            { transform: b, opacity: 1, offset: 0.64 },
            { transform: b, opacity: 1, offset: 0.88 },
            { transform: b, opacity: 0 },
          ]
        : [
            { transform: a, opacity: 0 },
            { transform: a, opacity: 1, offset: 0.12 },
            { transform: a, opacity: 1, offset: 0.27, easing: soft },
            { transform: b, opacity: 1, offset: 0.76 },
            { transform: b, opacity: 1, offset: 0.88 },
            { transform: b, opacity: 0 },
          ]
    const travel = mover.current?.animate(path, { duration, fill: 'both' })
    const up = 'translate(16px, 22px) rotate(-18deg)'
    const down = 'translate(0px, 0px) rotate(-18deg)'
    const press = still
      ? null
      : hand.current?.animate(
          drags
            ? [{ transform: up }, { transform: down, offset: 0.22 }, { transform: down, offset: 0.8 }, { transform: up, offset: 0.9 }, { transform: up }]
            : [{ transform: up }, { transform: up, offset: 0.3 }, { transform: down, offset: 0.48 }, { transform: up, offset: 0.68 }, { transform: up }],
          { duration, fill: 'both' },
        )
    if (travel) travel.onfinish = done
    return () => {
      travel?.cancel()
      press?.cancel()
    }
  }, [start, drags, done])

  return (
    <g ref={mover} style={{ opacity: 0 }} pointerEvents="none" data-hint-hand="">
      {children && <g opacity={0.7}>{children}</g>}
      <g ref={hand} style={{ transform: 'rotate(-18deg)' }}>
        <Paper d={HAND} fill={palette.snow} lift={3} shadow={1.4} />
        <path d="M39 68L40 100M63 78L62 106" stroke={mix('snow', 'haze', 0.9)} strokeWidth={4} strokeLinecap="round" />
        <Paper d={slab(4, 156, 68, 38, 3)} fill={palette.moss} lift={2} />
      </g>
    </g>
  )
}
