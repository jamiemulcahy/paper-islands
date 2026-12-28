/** The eight bells, low to high: one octave of C major, starting on the C above middle C. */
export const BELLS = [
  { note: 'C', midi: 72 },
  { note: 'D', midi: 74 },
  { note: 'E', midi: 76 },
  { note: 'F', midi: 77 },
  { note: 'G', midi: 79 },
  { note: 'A', midi: 81 },
  { note: 'B', midi: 83 },
  { note: "C'", midi: 84 },
] as const

export type NoteName = (typeof BELLS)[number]['note']
export type TuneId = 'star' | 'angel' | 'sleigh'

export interface Tune {
  title: string
  /** One beat of the playback, in milliseconds. */
  beat: number
  /** Each note, and how many beats it lasts. Lengths matter only when the tune is played back. */
  notes: readonly (readonly [note: NoteName, beats: number])[]
}

/** Traditional melodies, all long in the public domain, written out by hand. */
export const TUNES: Record<TuneId, Tune> = {
  /** French folk melody, 1761. The first two lines. */
  star: {
    title: 'Twinkle Twinkle Little Star',
    beat: 560,
    notes: [
      ['C', 1], ['C', 1], ['G', 1], ['G', 1], ['A', 1], ['A', 1], ['G', 2],
      ['F', 1], ['F', 1], ['E', 1], ['E', 1], ['D', 1], ['D', 1], ['C', 2],
    ],
  },
  /** "Antioch", Lowell Mason, 1839. "Joy to the world, the Lord is come. Let earth receive her King." */
  angel: {
    title: 'Joy to the World',
    beat: 660,
    notes: [
      ["C'", 1], ['B', 0.75], ['A', 0.25], ['G', 1.5], ['F', 0.5], ['E', 1], ['D', 1], ['C', 1.5],
      ['G', 0.5], ['A', 1.5], ['A', 0.5], ['B', 1.5], ['B', 0.5], ["C'", 2],
    ],
  },
  /**
   * James Pierpont, 1857; the chorus as it has been sung since the 1890s. "Jingle bells, jingle bells, jingle all
   * the way! Oh what fun it is to ride in a one-horse open sleigh", with the ending that comes home.
   */
  sleigh: {
    title: 'Jingle Bells',
    beat: 400,
    notes: [
      ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2],
      ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
      ['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5],
      ['G', 1], ['G', 1], ['F', 1], ['D', 1], ['C', 3],
    ],
  },
}
export const TUNE_IDS: readonly TuneId[] = ['star', 'angel', 'sleigh']

export const bellFor = (note: NoteName) => BELLS.findIndex((bell) => bell.note === note)

/** Windows in the village below. They light as she plays, and are all lit at the end of anything. */
export const WINDOWS = 25
/** Rings before the rope comes down, so a first curious touch can't end the game. */
export const ENOUGH = 16
/** Rings before Pip mentions the picture cards. With playtime over, the rope comes this soon instead. */
export const SETTLED = 5
/** Still no pause by now: Pip mentions the cards anyway, so they always come before the rope. */
export const BUSY = 20
/** Rings before Pip points out the rope, even if she's busy. */
export const PLENTY = 40
/** Rings after that before the closing peal waits for a pause, and as many again before it stops waiting. */
export const MORE = 40
/** This many rings away from the tune, and she's no longer following it. */
const ADRIFT = 12

/**
 * play: any bell, any time, with or without a tune waiting.
 * echo: the tune she made plays back. peal: the rope was pulled and all the bells ring down.
 * glowing: the small success moment. done: the two choices.
 */
export type Phase = 'play' | 'echo' | 'peal' | 'glowing' | 'done'

export interface Round {
  phase: Phase
  tune: TuneId | null
  /** How many notes of the tune have been rung. */
  step: number
  /** Every ring she has made, in or out of a tune. */
  rung: number
  /** The bell she rang last. */
  last: number
  /** Village windows alight. */
  lit: number
  /** Rings since the tune last moved on. */
  stray: number
  /** Pip has mentioned the picture cards, or she has found them herself. */
  mentioned: boolean
  /** How many rings she had made when it became time for the rope. */
  due: number | null
}

export const startRound = (): Round => ({ phase: 'play', tune: null, step: 0, rung: 0, last: 0, lit: 0, stray: 0, mentioned: false, due: null })

const share = (part: number, whole: number) => Math.round((WINDOWS * part) / whole)

/** The bell the tune is waiting for, or null when nothing is waiting. */
export function nextBell({ phase, tune, step }: Round): number | null {
  const note = phase === 'play' && tune ? TUNES[tune].notes[step] : undefined
  return note ? bellFor(note[0]) : null
}

/** She's playing a tune, not just leaving it waiting. Nothing about the ending comes up meanwhile. */
export const following = (round: Round) => round.phase === 'play' && round.tune !== null && round.stray < ADRIFT

/** She has rung plenty, or playtime is over: from here on the round is looking for its ending. */
export function callTime(round: Round, timeUp: boolean): Round {
  const due = round.due === null && round.phase === 'play' && (round.rung >= PLENTY || (timeUp && round.rung >= SETTLED))
  return due ? { ...round, due: round.rung } : round
}

/** The bells will ring themselves down at her next pause. No new tune starts, so this always arrives. */
export const closing = (round: Round) => round.due !== null && round.rung >= round.due + MORE

/** The closing peal, when it's time and she isn't in the middle of a tune. */
export function close(round: Round): Round {
  return round.phase === 'play' && closing(round) && !following(round) ? { ...round, phase: 'peal', tune: null, step: 0 } : round
}

/** She rings a bell. It always counts as a ring; it moves the tune on only if the tune was waiting for it. */
export function ring(round: Round, bell: number): Round {
  const next: Round = { ...round, rung: round.rung + 1, last: bell, stray: round.stray + 1 }
  if (!round.tune || nextBell(round) !== bell) {
    // She never paused: the peal joins in with her.
    return round.due !== null && next.rung >= round.due + MORE * 2 ? close(next) : next
  }
  next.stray = 0
  const { notes } = TUNES[round.tune]
  next.step = round.step + 1
  next.lit = share(next.step, notes.length)
  if (next.step === notes.length) next.phase = 'echo'
  return next
}

/** Touching the card that's already playing changes nothing, so a double tap can't lose her place. */
export function choose(round: Round, tune: TuneId): Round {
  if ((round.phase !== 'play' && round.phase !== 'echo') || round.tune === tune || closing(round)) return round
  return { ...round, phase: 'play', tune, step: 0, lit: 0, stray: 0, mentioned: true }
}

export const ropeReady = (round: Round) => round.phase === 'play' && (round.rung >= ENOUGH || round.due !== null)

export function pull(round: Round): Round {
  return ropeReady(round) ? { ...round, phase: 'peal', tune: null, step: 0 } : round
}

/** Lights the village as the peal goes down. Lights already on stay on. */
export function pealed(round: Round, count: number): Round {
  return round.phase === 'peal' ? { ...round, lit: Math.max(round.lit, share(count, BELLS.length)) } : round
}

export interface Strike {
  bell: number
  /** Milliseconds from the start. */
  at: number
}

/** The tune as she'll hear it back. */
export function playback(tune: TuneId): Strike[] {
  const { beat, notes } = TUNES[tune]
  let at = 0
  return notes.map(([note, beats]) => {
    const strike = { bell: bellFor(note), at }
    at += beats * beat
    return strike
  })
}

/** What Pip would say next. Null while the bells are playing by themselves. */
export function nextStep(round: Round): 'ring' | 'follow' | 'choose' | 'rope' | 'time-for-rope' | null {
  if (round.phase !== 'play') return null
  if (following(round) || (round.tune && round.due === null)) return 'follow'
  // The cards come first, once, unless playtime ran out before she had got that far.
  if (round.due !== null && (round.mentioned || round.due < BUSY)) return 'time-for-rope'
  if (round.rung >= SETTLED && !(round.mentioned && ropeReady(round))) return 'choose'
  return ropeReady(round) ? 'rope' : 'ring'
}

/** What bell ringers call rounds: every bell once, high to low. */
export const peal = (): Strike[] => BELLS.map((_, i) => ({ bell: BELLS.length - 1 - i, at: i * 300 }))

/** What stands beside the chapel afterwards: the last bell she rang, and the picture of the tune if there was one. */
export interface Keepsake {
  bell: number
  tune: TuneId | null
}

export function parseKeepsake(raw: unknown): Keepsake | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { bell, tune } = raw as Record<string, unknown>
  if (typeof bell !== 'number' || !BELLS[bell]) return null
  return { bell, tune: TUNE_IDS.find((id) => id === tune) ?? null }
}
