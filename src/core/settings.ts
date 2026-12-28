import { config } from '../config.ts'
import { createStore, useStore } from './storage.ts'

export const PLAYTIME_CHOICES = [0, 10, 15, 20, 30] as const

export interface Settings {
  /** Everything audible, voice included. */
  sound: boolean
  voice: boolean
  /** Minutes, 0 for off. */
  playtime: number
}

const fallback: Settings = { sound: true, voice: true, playtime: config.defaultPlaytime }

export function parseSettings(raw: unknown): Settings | null {
  if (typeof raw !== 'object' || raw === null) return null
  const saved = raw as Partial<Record<keyof Settings, unknown>>
  return {
    sound: typeof saved.sound === 'boolean' ? saved.sound : fallback.sound,
    voice: typeof saved.voice === 'boolean' ? saved.voice : fallback.voice,
    playtime: PLAYTIME_CHOICES.find((minutes) => minutes === saved.playtime) ?? fallback.playtime,
  }
}

export const settings = createStore<Settings>('settings', { kind: 'setting', fallback, parse: parseSettings })

export function useSettings(): Settings {
  return useStore(settings)
}

export function changeSettings(change: Partial<Settings>): void {
  settings.set((current) => ({ ...current, ...change }))
}
