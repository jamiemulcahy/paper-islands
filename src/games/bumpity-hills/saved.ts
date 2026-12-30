import { createStore } from '../../core/index.ts'
import { CAR_KINDS, FIRST_PAINT, PAINTS, type CarKind } from './art/cars.ts'
import { TRACK_IDS, type TrackId } from './sim/track.ts'

/** The picture Pip takes at the end of a race: her car as it was, mud and all, and who came by in what order. */
export interface Photo {
  car: CarKind
  paint: number
  muddy: boolean
  /** 0 is her, 1 to 3 her friends. */
  order: readonly number[]
}

export interface Saved {
  car: CarKind
  /** How she has painted each car. */
  paints: Record<CarKind, number>
  /** Her latest from each race. */
  photos: Record<TrackId, Photo | null>
  /** 0 to 3: how briskly her friends drive the last stretch. Never shown. */
  pace: number
}

export const NOTHING: Saved = { car: 'roadster', paints: FIRST_PAINT, photos: { farm: null, beach: null, cakes: null, moon: null }, pace: 0 }

const record = (raw: unknown): Record<string, unknown> => (typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {})
const whole = (raw: unknown, below: number): number | null => (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw < below ? raw : null)
const carOf = (raw: unknown): CarKind | null => CAR_KINDS.find((kind) => kind === raw) ?? null

function photoOf(raw: unknown): Photo | null {
  const { car, paint, muddy, order } = record(raw)
  const [kind, colour] = [carOf(car), whole(paint, PAINTS.length)]
  if (!kind || colour === null || !Array.isArray(order) || [...order].sort().join() !== '0,1,2,3') return null
  return { car: kind, paint: colour, muddy: muddy === true, order: order as number[] }
}

export function parseSaved(raw: unknown): Saved | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { car, paints, photos, pace } = raw as Record<string, unknown>
  return {
    car: carOf(car) ?? NOTHING.car,
    paints: Object.fromEntries(CAR_KINDS.map((kind) => [kind, whole(record(paints)[kind], PAINTS.length) ?? FIRST_PAINT[kind]])) as Record<CarKind, number>,
    photos: Object.fromEntries(TRACK_IDS.map((id) => [id, photoOf(record(photos)[id])])) as Record<TrackId, Photo | null>,
    pace: whole(pace, 4) ?? 0,
  }
}

export const savedHills = createStore<Saved>('bumpity-hills', { kind: 'made', fallback: NOTHING, parse: parseSaved })

/** Touching a car gets in it. Touching it again paints it the next colour. */
export function touchCar(car: CarKind): void {
  savedHills.set((now) => (now.car === car ? { ...now, paints: { ...now.paints, [car]: (now.paints[car] + 1) % PAINTS.length } } : { ...now, car }))
}

/** After a race she led, her friends try a touch harder next time. After one she didn't, they take it easier. */
export function keepPhoto(id: TrackId, order: readonly number[], muddy: boolean): void {
  savedHills.set((now) => ({
    ...now,
    photos: { ...now.photos, [id]: { car: now.car, paint: now.paints[now.car], muddy, order: [...order] } },
    pace: Math.min(3, Math.max(0, now.pace + (order[0] === 0 ? 1 : -1))),
  }))
}
