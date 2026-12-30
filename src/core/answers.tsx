import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { mix } from '../art/palette.ts'
import type { Point } from './geometry.ts'
import { prefersReducedMotion } from './motion.ts'
import { useStage } from './stage.tsx'

interface Mark {
  at: Point
  /** 'ring': she touched here. 'flecks': something happened here. */
  kind: 'ring' | 'flecks'
  r: number
  tone: string
}
const FLECK = mix('honey', 'ginger', 0.22)
const listeners = new Set<(mark: Mark) => void>()

/** A few flecks of paper jump out from here: something landed, popped or came clean. `r` is the size of the thing. */
export function burst(at: Point, { r = 60, tone = FLECK }: { r?: number; tone?: string } = {}): void {
  listeners.forEach((listen) => listen({ at, kind: 'flecks', r, tone }))
}

const RING = mix('honey', 'snow', 0.2)
/** Old iPads redraw each one, so a flurry of touches only ever shows the last few. */
const MOST = 4
const GONE = 520

/**
 * Small marks that answer her. A touch on nothing in particular leaves a ring, so no touch is ever ignored.
 * Playable things answer for themselves.
 */
export function Answers() {
  const { toStage } = useStage()
  const [marks, setMarks] = useState<readonly (Mark & { id: number })[]>([])
  const next = useRef(0)
  const timers = useRef(new Set<number>())

  const add = useCallback((mark: Mark) => {
    const id = next.current++
    setMarks((all) => [...all, { ...mark, id }].slice(-MOST))
    const timer = window.setTimeout(() => {
      timers.current.delete(timer)
      setMarks((all) => all.filter((other) => other.id !== id))
    }, GONE)
    timers.current.add(timer)
  }, [])
  useEffect(() => {
    const waiting = timers.current
    listeners.add(add)
    return () => {
      listeners.delete(add)
      waiting.forEach((timer) => window.clearTimeout(timer))
    }
  }, [add])
  useEffect(() => {
    const touched = (event: PointerEvent) => {
      const { target } = event
      if (!event.isPrimary || !(target instanceof Element) || !target.closest('[data-stage]')) return
      if (target.closest('[role="button"][aria-disabled="false"]')) return
      add({ at: toStage(event.clientX, event.clientY), kind: 'ring', r: 52, tone: RING })
    }
    window.addEventListener('pointerdown', touched, true)
    return () => window.removeEventListener('pointerdown', touched, true)
  }, [add, toStage])

  return (
    <g pointerEvents="none">
      {marks.map(({ id, at, kind, r, tone }) => (
        <g key={id} transform={`translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`} data-answer={kind}>
          <Spread from={kind === 'ring' ? 0.3 : 0.62}>
            {kind === 'ring' ? <circle r={r} fill="none" stroke={tone} strokeWidth={9} /> : <path d={flecks(r)} fill="none" stroke={tone} strokeWidth={11} strokeLinecap="round" />}
          </Spread>
        </g>
      ))}
    </g>
  )
}

/** Short strokes pointing outwards, not quite evenly spaced. */
function flecks(r: number): string {
  return Array.from({ length: 8 }, (_, i) => {
    const turn = ((i + 0.3 + (i % 3) * 0.12) / 8) * Math.PI * 2
    const [near, far] = [r * 1.12, r * 1.12 + (i % 2 ? 16 : 27)]
    return `M${(Math.cos(turn) * near).toFixed(1)} ${(Math.sin(turn) * near).toFixed(1)}L${(Math.cos(turn) * far).toFixed(1)} ${(Math.sin(turn) * far).toFixed(1)}`
  }).join('')
}

/** Grows and fades, once. With reduced motion it only fades. */
function Spread({ from, children }: { from: number; children: ReactNode }) {
  const element = useRef<SVGGElement>(null)
  useEffect(() => {
    const small = prefersReducedMotion() ? 1 : from
    element.current?.animate(
      [
        { transform: `scale(${small})`, opacity: 0.95 },
        { transform: 'scale(1)', opacity: 0.8, offset: 0.55 },
        { transform: 'scale(1.06)', opacity: 0 },
      ],
      { duration: GONE - 20, easing: 'ease-out', fill: 'forwards' },
    )
  }, [from])
  return <g ref={element}>{children}</g>
}
