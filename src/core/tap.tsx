import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { clamp, MIN_TARGET, type Point } from './geometry.ts'
import { prefersReducedMotion } from './motion.ts'
import { claimPointer } from './pointer.ts'
import { useStage } from './stage.tsx'

export interface TapProps {
  /** Spoken by screen readers, used by tests. */
  label: string
  /** Fires on touch-down, with the place touched. */
  onTap(at: Point): void
  /** The touchable area, in the same coordinates as the children. Defaults to MIN_TARGET square around 0,0. */
  hit?: { x: number; y: number; width: number; height: number }
  disabled?: boolean
  /** Pieces can be put here. With one picked up by a tap, a touch puts it down here and isn't a tap as well. */
  takes?: boolean
  /** Also answers a second and third finger, for things played with two hands. Everything else is first finger only. */
  anyFinger?: boolean
  children: ReactNode
}

const HALF = MIN_TARGET / 2

/** Anything on the stage that does something when touched. Any mouse button counts. */
export function Tap({ label, onTap, disabled = false, takes = false, anyFinger = false, children, hit }: TapProps) {
  const stage = useStage()
  const inside = useRef<SVGGElement>(null)
  const area = hit ?? { x: -HALF, y: -HALF, width: MIN_TARGET, height: MIN_TARGET }

  const cx = area.x + area.width / 2
  const cy = area.y + area.height / 2
  /** Dips and springs back, all of it seen even when the touch was only a moment. One that can't be used now rocks instead. */
  const answer = () => {
    if (prefersReducedMotion()) {
      if (!disabled) inside.current?.animate([{ opacity: 1 }, { opacity: 0.7 }, { opacity: 1 }], { duration: 260 })
      return
    }
    const about = (move: string) => ({ transform: `translate(${cx}px, ${cy}px) ${move} translate(${-cx}px, ${-cy}px)` })
    // The same distance at the edge for a button as for a whole baby.
    const dip = clamp(15 / Math.max(area.width, area.height), 0.02, 0.09)
    const moves = disabled ? ['rotate(0deg)', 'rotate(-3deg)', 'rotate(2.5deg)', 'rotate(0deg)'] : ['scale(1)', `scale(${1 - dip})`, `scale(${1 + dip * 0.5})`, 'scale(1)']
    inside.current?.animate(moves.map(about), { duration: 320, easing: 'ease-out' })
  }

  const press = (event: PointerEvent) => {
    if (disabled) return answer()
    // Claimed even here, so while one of these is held nothing else on the stage takes a second finger.
    const first = claimPointer(event)
    if (!first && !anyFinger) return
    answer()
    onTap(stage.toStage(event.clientX, event.clientY))
  }
  const key = (event: KeyboardEvent) => {
    if (disabled || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    answer()
    onTap({ x: cx, y: cy })
  }

  return (
    <g
      className={disabled ? undefined : 'tappable'}
      data-tap={takes ? 'takes' : ''}
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onPointerDown={press}
      onKeyDown={key}
    >
      <g ref={inside}>{children}</g>
      <rect {...area} fill="transparent" />
    </g>
  )
}
