import { useSyncExternalStore } from 'react'

const PREFIX = 'paper-islands:'

export interface Store<T> {
  get(): T
  set(next: T | ((current: T) => T)): void
  reset(): void
  subscribe(changed: () => void): () => void
}

export interface StoreOptions<T> {
  /** 'made' is something she made: the grown-ups' reset clears it. 'setting' survives the reset. */
  kind: 'made' | 'setting'
  /** For a 'setting' that is really how hard a game has become: the reset puts it back to the start too. */
  difficulty?: boolean
  fallback: T
  /** Turn whatever was saved into a safe value, or return null to use the fallback. Never trust `raw`. */
  parse(raw: unknown): T | null
}

const startsOver = new Set<Store<unknown>>()

function area(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null // Blocked. Everything still works, it just isn't remembered.
  }
}

/** Saved on this device only. Missing, blocked, full or corrupt storage all fall back quietly. */
export function createStore<T>(key: string, { kind, difficulty = false, fallback, parse }: StoreOptions<T>): Store<T> {
  const name = `${PREFIX}${kind}:${key}`
  const listeners = new Set<() => void>()
  let value: T | undefined

  const read = (): T => {
    try {
      const text = area()?.getItem(name)
      return (text ? parse(JSON.parse(text)) : null) ?? fallback
    } catch {
      return fallback
    }
  }
  const announce = () => listeners.forEach((changed) => changed())

  const store: Store<T> = {
    get: () => (value ??= read()),
    set(next) {
      value = typeof next === 'function' ? (next as (current: T) => T)(store.get()) : next
      try {
        area()?.setItem(name, JSON.stringify(value))
      } catch {
        // Full or blocked: keep the in-memory value.
      }
      announce()
    },
    reset() {
      value = fallback
      try {
        area()?.removeItem(name)
      } catch {
        // Nothing to clear.
      }
      announce()
    },
    subscribe(changed) {
      listeners.add(changed)
      return () => listeners.delete(changed)
    },
  }
  if (kind === 'made' || difficulty) startsOver.add(store as Store<unknown>)
  return store
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get)
}

/** Back to the very start: clears everything she has made, and every game is at its easiest again. Settings stay. */
export function startAfresh(): void {
  startsOver.forEach((store) => store.reset())
}
