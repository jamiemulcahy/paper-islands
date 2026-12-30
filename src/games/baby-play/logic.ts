import type { Point } from '../../core/geometry.ts'

export const GAMES = ['peek', 'tickle', 'bubbles', 'tower'] as const
export type Toy = (typeof GAMES)[number]
/** How many moves finish each one. Peekaboo takes two for each peek: down, then up. */
export const MOVES: Record<Toy, number> = { peek: 6, tickle: 5, bubbles: 7, tower: 4 }

export interface Play {
  played: readonly Toy[]
  now: Toy | null
  moves: number
}
export const START: Play = { played: [], now: null, moves: 0 }

/** The one the baby is thinking of. Any other is just as welcome. */
export const wish = (play: Play, round: number): Toy | null => {
  const left = GAMES.filter((toy) => !play.played.includes(toy))
  return left[round % Math.max(1, left.length)] ?? null
}
export const choose = (play: Play, toy: Toy): Play => (play.now || play.played.includes(toy) ? play : { ...play, now: toy, moves: 0 })
export const move = (play: Play): Play => (play.now && play.moves < MOVES[play.now] ? { ...play, moves: play.moves + 1 } : play)
export const finished = (play: Play) => play.now !== null && play.moves >= MOVES[play.now]
/** Puts the toy away once its last laugh is over. */
export const putAway = (play: Play): Play => (play.now && finished(play) ? { played: [...play.played, play.now], now: null, moves: 0 } : play)
export const allDone = (play: Play) => play.now === null && play.played.length === GAMES.length

/** Ticklish places, in the baby's coordinates. */
export const TICKLES: readonly Point[] = [{ x: 136, y: -34 }, { x: 0, y: -96 }, { x: 0, y: -196 }, { x: -136, y: -34 }, { x: 112, y: -268 }]
