import { useEffect, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { MIN_TARGET, type Point } from './geometry.ts'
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
  /** Also answers a second and third finger, for things played with two hands. Everything else is first finger only. */
  anyFinger?: boolean
  children: ReactNode
}

const HALF = MIN_TARGET / 2

/** Anything on the stage that does something when touched. Any mouse button counts. */
export function Tap({ label, onTap, disabled = false, anyFinger = false, children, hit }: TapProps) {
  const stage = useStage()
  /** The finger holding it down. */
  const [pressed, setPressed] = useState<number | null>(null)
  const area = hit ?? { x: -HALF, y: -HALF, width: MIN_TARGET, height: MIN_TARGET }

  useEffect(() => {
    if (pressed === null) return
    const lift = (event: Event) => (event as globalThis.PointerEvent).pointerId === pressed && setPressed(null)
    window.addEventListener('pointerup', lift)
    window.addEventListener('pointercancel', lift)
    return () => {
      window.removeEventListener('pointerup', lift)
      window.removeEventListener('pointercancel', lift)
    }
  }, [pressed])

  const press = (event: PointerEvent) => {
    if (disabled) return
    // Claimed even here, so while one of these is held nothing else on the stage takes a second finger.
    const first = claimPointer(event)
    if (!first && !anyFinger) return
    setPressed(event.pointerId)
    onTap(stage.toStage(event.clientX, event.clientY))
  }
  const key = (event: KeyboardEvent) => {
    if (disabled || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    onTap({ x: area.x + area.width / 2, y: area.y + area.height / 2 })
  }

  const cx = area.x + area.width / 2
  const cy = area.y + area.height / 2
  return (
    <g
      className={disabled ? undefined : 'tappable'}
      data-tap=""
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onPointerDown={press}
      onKeyDown={key}
    >
      <g transform={pressed !== null ? `translate(${cx} ${cy}) scale(0.97) translate(${-cx} ${-cy})` : undefined}>{children}</g>
      <rect {...area} fill="transparent" />
    </g>
  )
}
