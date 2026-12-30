import { mix, palette } from '../../../art/palette.ts'

/** What the baby can wear. Ids are saved on the iPad, so they are never renamed. */
export const SLOTS = ['hat', 'top', 'bottom', 'feet', 'extra'] as const
export type Slot = (typeof SLOTS)[number]

export const STYLES = {
  hat: ['bobble', 'bunny', 'sunhat', 'crown', 'flowers', 'dino'],
  top: ['tee', 'jumper', 'dress', 'raincoat', 'dungarees', 'bear'],
  bottom: ['trousers', 'shorts', 'tutu', 'frills'],
  feet: ['booties', 'wellies', 'trainers', 'paws'],
  extra: ['scarf', 'glasses', 'cape', 'bowtie', 'bib', 'moustache'],
} as const satisfies Record<Slot, readonly string[]>

export interface Worn {
  style: string
  /** Which of the TINTS. Touching what the baby wears moves it on by one. */
  tint: number
}
export type Outfit = Partial<Record<Slot, Worn>>

export type Pattern = 'plain' | 'stripes' | 'spots' | 'stars' | 'checks' | 'hearts'
export interface Tint {
  fill: string
  mark: string
  pattern: Pattern
}

/** Six colourings, each with a pattern of its own, so they differ by more than colour. */
export const TINTS: readonly Tint[] = [
  { fill: mix('berry', 'plum', 0.06), mark: mix('snow', 'berry', 0.08), pattern: 'stripes' },
  { fill: mix('dusk', 'night', 0.12), mark: palette.honey, pattern: 'stars' },
  { fill: palette.honey, mark: mix('ginger', 'berry', 0.35), pattern: 'spots' },
  { fill: mix('moss', 'pine', 0.3), mark: mix('snow', 'moss', 0.2), pattern: 'checks' },
  { fill: mix('berry', 'snow', 0.58), mark: mix('berry', 'plum', 0.15), pattern: 'hearts' },
  { fill: mix('plum', 'haze', 0.3), mark: mix('honey', 'snow', 0.35), pattern: 'plain' },
]
export const tintOf = (tint: number): Tint => TINTS[tint % TINTS.length] as Tint

export const isStyle = (slot: Slot, style: unknown): style is string => (STYLES[slot] as readonly unknown[]).includes(style)

export function parseOutfit(raw: unknown): Outfit {
  if (typeof raw !== 'object' || raw === null) return {}
  const outfit: Outfit = {}
  for (const slot of SLOTS) {
    const worn = (raw as Record<string, unknown>)[slot]
    if (typeof worn !== 'object' || worn === null) continue
    const { style, tint } = worn as Record<string, unknown>
    if (isStyle(slot, style)) outfit[slot] = { style, tint: typeof tint === 'number' && Number.isFinite(tint) ? Math.abs(Math.trunc(tint)) % TINTS.length : 0 }
  }
  return outfit
}
