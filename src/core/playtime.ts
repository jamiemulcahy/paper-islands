import { useSyncExternalStore } from 'react'
import { settings } from './settings.ts'
import { createStore } from './storage.ts'

export interface Playtime {
  usedMs: number
  /** Clock time of the last tick, to notice a long break. */
  lastSeen: number
  /** The village has gone to sleep. Only a grown-up wakes it. */
  asleep: boolean
}

const FRESH: Playtime = { usedMs: 0, lastSeen: 0, asleep: false }
const LONG_BREAK = 60 * 60_000
const TICK = 5_000

export function isTimeUp(state: Playtime, minutes: number): boolean {
  return minutes > 0 && state.usedMs >= minutes * 60_000
}

/** Adds play time. An hour or more away starts a fresh count, unless time was already up. */
export function addPlay(state: Playtime, now: number, elapsedMs: number, minutes: number): Playtime {
  const away = now - state.lastSeen > LONG_BREAK
  const usedMs = away && !state.asleep && !isTimeUp(state, minutes) ? 0 : state.usedMs
  // A tick much longer than TICK means the iPad was asleep: don't count that.
  return { ...state, lastSeen: now, usedMs: usedMs + Math.min(Math.max(0, elapsedMs), TICK * 2) }
}

export function parsePlaytime(raw: unknown): Playtime | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { usedMs, lastSeen, asleep } = raw as Record<string, unknown>
  if (typeof usedMs !== 'number' || !Number.isFinite(usedMs) || usedMs < 0) return null
  return { usedMs, lastSeen: typeof lastSeen === 'number' ? lastSeen : 0, asleep: asleep === true }
}

const playtime = createStore<Playtime>('playtime', { kind: 'setting', fallback: FRESH, parse: parsePlaytime })

/** Is it time to finish? The round in progress always carries on; only the ending changes. */
export const timeIsUp = () => isTimeUp(playtime.get(), settings.get().playtime)
export const isAsleep = () => playtime.get().asleep && settings.get().playtime > 0

export function settleForTheNight(): void {
  if (!playtime.get().asleep) playtime.set((state) => ({ ...state, asleep: true }))
}

/** Wakes the village and starts a fresh count. */
export function wakeUp(): void {
  playtime.set({ ...FRESH, lastSeen: Date.now() })
}

function subscribe(changed: () => void) {
  const stop = [playtime.subscribe(changed), settings.subscribe(changed)]
  return () => stop.forEach((end) => end())
}
export const useTimeIsUp = () => useSyncExternalStore(subscribe, timeIsUp)
export const useIsAsleep = () => useSyncExternalStore(subscribe, isAsleep)

/** Counts while the page is on screen. Called once by the app. */
export function startCountingPlay(): () => void {
  let last = Date.now()
  const tick = () => {
    const now = Date.now()
    if (!document.hidden && !isAsleep()) {
      playtime.set((state) => addPlay(state, now, now - last, settings.get().playtime))
    }
    last = now
  }
  tick()
  const id = window.setInterval(tick, TICK)
  return () => window.clearInterval(id)
}
