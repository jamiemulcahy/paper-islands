import { createStore } from '../../core/index.ts'
import { COATS } from './art/dragon.ts'
import { FLIGHT_IDS, TONES, type FlightId } from './sim/flight.ts'
import { PANES } from './sim/sim.ts'

export interface Saved {
  /** Which colours Toast is wearing. */
  coat: number
  /** The great lantern as she last lit it on each flight: the kind of gem in every pane. */
  lamps: Record<FlightId, readonly number[] | null>
}

export const NOTHING: Saved = { coat: 0, lamps: { valley: null, peaks: null, stars: null } }

const record = (raw: unknown): Record<string, unknown> => (typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {})
const whole = (raw: unknown, below: number): raw is number => typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw < below
const lampOf = (raw: unknown): readonly number[] | null => (Array.isArray(raw) && raw.length === PANES && raw.every((tone) => whole(tone, TONES)) ? (raw as number[]) : null)

export function parseSaved(raw: unknown): Saved | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { coat, lamps } = record(raw)
  return {
    coat: whole(coat, COATS.length) ? coat : 0,
    lamps: Object.fromEntries(FLIGHT_IDS.map((id) => [id, lampOf(record(lamps)[id])])) as Record<FlightId, readonly number[] | null>,
  }
}

export const savedSkies = createStore<Saved>('dragon-skies', { kind: 'made', fallback: NOTHING, parse: parseSaved })

export const nextCoat = (): void => savedSkies.set((now) => ({ ...now, coat: (now.coat + 1) % COATS.length }))
export const keepLamp = (id: FlightId, panes: readonly number[]): void => savedSkies.set((now) => ({ ...now, lamps: { ...now.lamps, [id]: [...panes] } }))
