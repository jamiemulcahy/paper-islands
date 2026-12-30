import { useEffect } from 'react'
import { coreLines } from '../core/lines.ts'
import { settleForTheNight, useIsAsleep, useTimeIsUp } from '../core/playtime.ts'
import { say } from '../core/voice.ts'

/** Long enough for the line to finish, so touching again and again doesn't keep starting it over. */
const LINE_MS = 6000

/**
 * For every place she can come home to. When playtime is up, it falls asleep until a grown-up wakes it. Pip says why
 * on arriving, and again whenever she touches the sleeping picture: otherwise it just looks broken.
 */
export function useBedtime(): boolean {
  const timeUp = useTimeIsUp()
  const asleep = useIsAsleep() || timeUp
  useEffect(() => {
    if (timeUp) settleForTheNight()
  }, [timeUp])
  useEffect(() => {
    if (!asleep) return
    const arriving = window.setTimeout(() => say(coreLines.asleep), 1200)
    // Not counted from arriving: a page that has just opened may have no sound until this first touch.
    let answered = -LINE_MS
    const answer = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || event.target.closest('button, .grownups')) return
      if (event.timeStamp - answered < LINE_MS) return
      window.clearTimeout(arriving)
      answered = event.timeStamp
      say(coreLines.asleep)
    }
    document.addEventListener('pointerup', answer)
    return () => {
      window.clearTimeout(arriving)
      document.removeEventListener('pointerup', answer)
    }
  }, [asleep])
  return asleep
}
