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
