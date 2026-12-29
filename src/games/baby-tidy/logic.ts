import type { Point } from '../../core/geometry.ts'

export type Home = 'toys' | 'books' | 'washing'
export const THINGS = [
  { id: 'ball', home: 'toys' },
  { id: 'book-star', home: 'books' },
  { id: 'jumper', home: 'washing' },
  { id: 'duck', home: 'toys' },
  { id: 'book-moon', home: 'books' },
  { id: 'cuddly', home: 'toys' },
  { id: 'trousers', home: 'washing' },
  { id: 'block', home: 'toys' },
  { id: 'book-fish', home: 'books' },
  { id: 'hat', home: 'washing' },
  { id: 'boat', home: 'toys' },
  { id: 'dress', home: 'washing' },
] as const satisfies readonly { id: string; home: Home }[]
export type ThingId = (typeof THINGS)[number]['id']
export const homeOf = (id: ThingId): Home => THINGS.find((thing) => thing.id === id)?.home ?? 'toys'

/** The first go has nine things to put away. Later ones have a few more. */
export const howMany = (round: number) => Math.min(THINGS.length, 9 + round)
/** After these many are away, the baby helps by taking one out again. */
export const MISCHIEF = [4, 7] as const
export const PAIRS = 3

export interface Tidy {
  step: 'sort' | 'socks' | 'done'
  floor: readonly ThingId[]
  /** Put away, latest last. */
  away: readonly ThingId[]
  /** How often the baby has helped. */
  pranks: number
  socks: readonly number[]
  paired: readonly number[]
}
export const start = (round: number): Tidy => ({
  step: 'sort',
  floor: THINGS.slice(0, howMany(round)).map(({ id }) => id),
  away: [],
  pranks: 0,
  socks: Array.from({ length: PAIRS }, (_, i) => (i * 2 + round) % 6),
  paired: [],
})

export function putAway(tidy: Tidy, id: ThingId, home: Home): Tidy {
  if (!tidy.floor.includes(id) || homeOf(id) !== home) return tidy
  const floor = tidy.floor.filter((other) => other !== id)
  return { ...tidy, floor, away: [...tidy.away, id], step: floor.length ? 'sort' : 'socks' }
}
/** Is the baby about to take something out? Never the last thing left, so the end is always the end. */
export const upToSomething = ({ step, away, pranks, floor }: Tidy) => step === 'sort' && floor.length > 1 && away.length === MISCHIEF[pranks]
export function prank(tidy: Tidy): Tidy {
  const id = tidy.away[tidy.away.length - 1]
  if (!id || !upToSomething(tidy)) return tidy
  return { ...tidy, away: tidy.away.slice(0, -1), floor: [...tidy.floor, id], pranks: tidy.pranks + 1 }
}
export function pair(tidy: Tidy, sock: number, onto: number): Tidy {
  if (tidy.step !== 'socks' || sock !== onto || tidy.paired.includes(sock)) return tidy
  const paired = [...tidy.paired, sock]
  return { ...tidy, paired, step: paired.length === tidy.socks.length ? 'done' : 'socks' }
}

/** Places on the floor, clear of each other and of the baby. */
export const FLOOR: readonly Point[] = [
  [500, 704], [1340, 704], [836, 868], [1172, 868], [668, 700], [1004, 704], [1500, 864], [500, 866], [1172, 702], [668, 868], [1340, 868], [836, 704],
].map(([x = 0, y = 0]) => ({ x, y }))
