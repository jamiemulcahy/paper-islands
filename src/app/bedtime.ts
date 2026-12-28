import { useEffect } from 'react'
import { settleForTheNight, useIsAsleep, useTimeIsUp } from '../core/playtime.ts'
import { say, type LineId } from '../core/voice.ts'

/** For every place she can come home to. When playtime is up, it falls asleep until a grown-up wakes it. */
export function useBedtime(goodnight?: LineId): boolean {
  const timeUp = useTimeIsUp()
  const asleep = useIsAsleep() || timeUp
  useEffect(() => {
    if (!timeUp) return
    settleForTheNight()
    if (!goodnight) return
    const id = window.setTimeout(() => say(goodnight), 1200)
    return () => window.clearTimeout(id)
  }, [timeUp, goodnight])
  return asleep
}
