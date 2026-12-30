import { useSyncExternalStore } from 'react'

const query =
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

export function prefersReducedMotion(): boolean {
  return query?.matches ?? false
}

function subscribe(changed: () => void) {
  query?.addEventListener('change', changed)
  return () => query?.removeEventListener('change', changed)
}

/** True when ambient motion must be left out entirely. Things she moves herself still move. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false)
}

/** Ease out: quick to respond, slow to settle. */
export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

/** Runs `frame` from 0 to 1 over `ms`. Returns a function that stops it. */
export function tween(ms: number, frame: (t: number) => void, done?: () => void): () => void {
  let id = 0
  let start: number | null = null
  const step = (now: number) => {
    start ??= now
    const t = Math.min(1, (now - start) / ms)
    frame(easeOut(t))
    if (t < 1) id = requestAnimationFrame(step)
    else done?.()
  }
  id = requestAnimationFrame(step)
  return () => cancelAnimationFrame(id)
}

/** One small movement, about 0,0, that says "I felt that". */
const JOLTS = {
  /** A piece has come to rest. */
  land: { ms: 380, frames: ['scale(1, 1)', 'scale(1.1, 0.88)', 'scale(0.96, 1.05)', 'scale(1, 1)'] },
  /** Something hung up by its top. */
  swing: { ms: 900, frames: [0, 13, -9, 5, -2, 0].map((turn) => `translate(0px, -56px) rotate(${turn}deg) translate(0px, 56px)`) },
  /** Picked up with a tap, and waiting. */
  ready: { ms: 340, frames: ['scale(1)', 'scale(1.12)', 'scale(0.97)', 'scale(1)'] },
  /** Back where it was, or not for moving just now. */
  rock: { ms: 380, frames: [0, -6, 5, -2, 0].map((turn) => `rotate(${turn}deg)`) },
  /** Stretching up to say hello. */
  hop: { ms: 480, frames: [0, -22, 0, -7, 0].map((y) => `translate(0px, ${y}px)`) },
} as const
export type JoltName = keyof typeof JOLTS

/** Plays it once. With reduced motion, nothing moves. */
export function jolt(element: Element | null, name: JoltName): void {
  if (!element || prefersReducedMotion()) return
  const { ms, frames } = JOLTS[name]
  element.animate(frames.map((transform) => ({ transform })), { duration: ms, easing: 'ease-in-out' })
}
