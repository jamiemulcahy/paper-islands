import { useCallback, useEffect, useRef, useState } from 'react'
import { playSound, type SoundName } from '../../../core/index.ts'
import type { Mood } from './Baby.tsx'

export interface Feeling {
  mood: Mood
  bounces: number
  wriggles: number
  /** Feel something for a moment, then go back to `usual`. */
  feel(mood: Mood, how?: { ms?: number; sound?: SoundName; move?: 'bounce' | 'wriggle' }): void
}

/** How the baby feels: usually `usual`, with something else for a moment whenever something happens. */
export function useFeeling(usual: Mood): Feeling {
  const [passing, setPassing] = useState<Mood | null>(null)
  const [bounces, setBounces] = useState(0)
  const [wriggles, setWriggles] = useState(0)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const feel = useCallback<Feeling['feel']>((mood, { ms = 1100, sound, move } = {}) => {
    window.clearTimeout(timer.current)
    setPassing(mood)
    timer.current = window.setTimeout(() => setPassing(null), ms)
    if (sound) playSound(sound)
    if (move === 'bounce') setBounces((n) => n + 1)
    if (move === 'wriggle') setWriggles((n) => n + 1)
  }, [])
  return { mood: passing ?? usual, bounces, wriggles, feel }
}

/** Does `act` once, `ms` after `when` becomes true. Leaving cancels it. */
export function useAfter(when: boolean, ms: number, act: () => void): void {
  const latest = useRef(act)
  useEffect(() => {
    latest.current = act
  })
  useEffect(() => {
    if (!when) return
    const id = window.setTimeout(() => latest.current(), ms)
    return () => window.clearTimeout(id)
  }, [when, ms])
}
