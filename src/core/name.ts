import { createStore, useStore } from './storage.ts'

export const LONGEST_NAME = 12

export function parseName(raw: unknown): string | null {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trimStart().slice(0, LONGEST_NAME) : null
}

/** The child's first name, typed by a grown-up and kept only on this device. Empty until then. Never put a real one in the code. */
export const childName = createStore<string>('name', { kind: 'setting', fallback: '', parse: parseName })

export function useChildName(): string {
  return useStore(childName).trim()
}

/** What she calls the baby in the Baby House. Typed by a grown-up and kept only on this device, like her own. */
export const babyName = createStore<string>('baby-name', { kind: 'setting', fallback: '', parse: parseName })

export function useBabyName(): string {
  return useStore(babyName).trim()
}
