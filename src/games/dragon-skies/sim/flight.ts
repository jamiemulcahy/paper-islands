/** Where a flight goes and what's along the way. Heights are always measured up from the ground below. */
export const FLIGHT_IDS = ['valley', 'peaks', 'stars'] as const
export type FlightId = (typeof FLIGHT_IDS)[number]

/** Kinds of gem. Each has its own shape as well as its own colour. */
export const TONES = 5

export type Thing =
  | { kind: 'gem'; x: number; up: number; tone: number }
  /** A paper lantern on a post, or adrift with nothing under it. */
  | { kind: 'lantern'; x: number; up: number; adrift: boolean }
  /** Someone with a marshmallow on a stick. */
  | { kind: 'mallow'; x: number; up: number }
  | { kind: 'corn'; x: number; up: number }
  /** A big gem in a block of ice. */
  | { kind: 'ice'; x: number; up: number; tone: number }
  /** Somebody waiting for a lift. */
  | { kind: 'balloon'; x: number; up: number }
  | { kind: 'rocket'; x: number; up: number }
  /** A white cloud to go through, or a grey one to warm up. */
  | { kind: 'cloud'; x: number; up: number; rain: boolean }
  | { kind: 'hoop'; x: number; up: number }

export type ThingKind = Thing['kind']

export interface Flight {
  id: FlightId
  /** Where she sits before setting off. */
  start: number
  /** The great lantern. */
  finish: number
  /** In order from left to right. */
  things: readonly Thing[]
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const within = (value: number) => Math.min(1, Math.max(0, value))

/** How far down the picture the ground is: gentle swells, level at both ends. */
export function ground(flight: Pick<Flight, 'start' | 'finish'>, x: number): number {
  const rise = smooth(within((x - flight.start - 500) / 900)) * smooth(within((flight.finish - 1100 - x) / 900))
  return -rise * (22 * Math.sin(x / 520) + 15 * Math.sin(x / 233 + 1))
}

/** The highest she goes, and the lowest and highest a gem is put. */
export const CEILING = 610
export const LOWEST = 90
export const HIGHEST = 540
