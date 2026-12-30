import { createStore } from '../../../core/index.ts'
import { mix } from '../../../art/palette.ts'
import { parseOutfit, type Outfit } from './wardrobe.ts'

export type Hair = 'tuft' | 'fluff' | 'puffs' | 'curl' | 'fringe' | 'bunches'
export interface Look {
  skin: string
  hair: Hair
  hairTone: string
}

/** The babies she can choose between. Saved by place in this list, so only ever add to the end. */
export const LOOKS: readonly Look[] = [
  { skin: mix(mix(mix('snow', 'honey', 0.24), 'ginger', 0.1), 'berry', 0.1), hair: 'tuft', hairTone: mix('ginger', 'berry', 0.3) },
  { skin: mix('ginger', 'plum', 0.42), hair: 'puffs', hairTone: mix('plum', 'night', 0.62) },
  { skin: mix(mix('ginger', 'snow', 0.5), 'berry', 0.05), hair: 'fringe', hairTone: mix('plum', 'night', 0.7) },
  { skin: mix(mix(mix('snow', 'honey', 0.14), 'ginger', 0.05), 'berry', 0.11), hair: 'curl', hairTone: mix('honey', 'ginger', 0.25) },
  { skin: mix(mix('ginger', 'snow', 0.18), 'plum', 0.12), hair: 'fluff', hairTone: mix('plum', 'night', 0.5) },
  { skin: mix(mix(mix('snow', 'honey', 0.26), 'ginger', 0.22), 'berry', 0.08), hair: 'bunches', hairTone: mix('ginger', 'plum', 0.55) },
]

export const HOODS = ['bear', 'frog', 'duck'] as const
export type Hood = (typeof HOODS)[number]
export const TEDDIES = ['bunny', 'elephant', 'bear'] as const
export type Teddy = (typeof TEDDIES)[number]

export interface House {
  /** Which of LOOKS, or null until she has chosen. */
  look: number | null
  /** What the baby has on, in every room. */
  outfit: Outfit
  /** Photos she has taken, newest first. They hang on the wall. */
  photos: readonly Outfit[]
  /** Nappy pattern, bath towel and cuddly she chose last. */
  nappy: number
  hood: Hood | null
  teddy: Teddy | null
}

export const MOST_PHOTOS = 3
export const EMPTY: House = { look: null, outfit: {}, photos: [], nappy: 0, hood: null, teddy: null }

const whole = (value: unknown, below: number): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < below ? value : null)

export function parseHouse(raw: unknown): House | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { look, outfit, photos, nappy, hood, teddy } = raw as Record<string, unknown>
  return {
    look: whole(look, LOOKS.length),
    outfit: parseOutfit(outfit),
    photos: Array.isArray(photos) ? photos.slice(0, MOST_PHOTOS).map(parseOutfit) : [],
    nappy: whole(nappy, 3) ?? 0,
    hood: HOODS.find((each) => each === hood) ?? null,
    teddy: TEDDIES.find((each) => each === teddy) ?? null,
  }
}

export const house = createStore<House>('baby-house', { kind: 'made', fallback: EMPTY, parse: parseHouse })
export const keep = (change: Partial<House>) => house.set((now) => ({ ...now, ...change }))
export const lookOf = ({ look }: House): Look => LOOKS[look ?? 0] as Look
