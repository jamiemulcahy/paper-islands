import { describe, expect, it } from 'vitest'
import { bellFor, BELLS, BUSY, callTime, choose, close, closing, ENOUGH, following, MORE, nextBell, nextStep, parseKeepsake, peal, pealed, playback, PLENTY, pull, ring, ropeReady, SETTLED, startRound, TUNE_IDS, TUNES, WINDOWS, type Round, type TuneId } from './logic.ts'

const names = (tune: TuneId) => TUNES[tune].notes.map(([note]) => note).join(' ')
const beats = (tune: TuneId) => TUNES[tune].notes.reduce((sum, [, length]) => sum + length, 0)
const follow = (round: Round, times: number) => {
  for (let i = 0; i < times; i++) round = ring(round, nextBell(round) ?? 0)
  return round
}
const ringOften = (round: Round, times: number) => {
  for (let i = 0; i < times; i++) round = ring(round, 0)
  return round
}

describe('the bells', () => {
  it('are one major scale, low to high', () => {
    expect(BELLS.slice(1).map((bell, i) => bell.midi - (BELLS[i]?.midi ?? 0))).toEqual([2, 2, 1, 2, 2, 2, 1])
  })
})

describe('the tunes', () => {
  // Written out again from the songs, one word at a time, rather than copied from the data.
  it('Twinkle Twinkle: "twinkle twinkle little star, how I wonder what you are"', () => {
    expect(names('star')).toBe(['C C', 'G G', 'A A', 'G', 'F', 'F', 'E E', 'D', 'D', 'C'].join(' '))
    expect(beats('star')).toBe(4 * 4)
  })
  it('Joy to the World: down all eight bells, then "let earth receive her King"', () => {
    expect(names('angel')).toBe(["C'", 'B', 'A', 'G', 'F', 'E', 'D', 'C', 'G', 'A', 'A B', 'B', "C'"].join(' '))
    expect(beats('angel')).toBe(7 * 2) // Seven bars of two, counting the pick-ups inside them.
  })
  it('Jingle Bells: the second half of the chorus', () => {
    expect(names('sleigh')).toBe(
      ['E E E', 'E E E', 'E G C D E', 'F F F F', 'F E E', 'E E', 'G G', 'F D', 'C'].join(' '),
    )
    expect(beats('sleigh')).toBe(8 * 4 - 1) // Eight bars of four, less the last rest.
  })
  it.each(TUNE_IDS)('%s fits the bells, is a sensible length and ends at home', (tune) => {
    const { notes } = TUNES[tune]
    for (const [note] of notes) expect(bellFor(note)).toBeGreaterThanOrEqual(0)
    expect(notes.length).toBeGreaterThanOrEqual(14)
    expect(notes.length).toBeLessThanOrEqual(26)
    expect(['C', "C'"]).toContain(notes[notes.length - 1]?.[0])
  })
  it.each(TUNE_IDS)('%s plays back what she rang, gently, in under 15 seconds', (tune) => {
    const strikes = playback(tune)
    expect(strikes.map(({ bell }) => BELLS[bell]?.note).join(' ')).toBe(names(tune))
    strikes.slice(1).forEach(({ at }, i) => expect(at - (strikes[i]?.at ?? 0)).toBeGreaterThanOrEqual(160))
    expect(strikes[strikes.length - 1]?.at).toBeLessThan(15_000)
  })
})

describe('playing', () => {
  it('lets her ring anything for as long as she likes', () => {
    const round = ringOften(startRound(), 200)
    expect(round).toMatchObject({ phase: 'play', rung: 200, lit: 0 })
    expect(nextBell(round)).toBeNull()
  })
  it('never ends by surprise while playtime lasts and nobody has called time', () => {
    expect(ringOften(startRound(), PLENTY - 1).due).toBeNull()
    expect(callTime(ringOften(startRound(), PLENTY - 1), false).due).toBeNull()
  })
  it('waits when she rings another bell, and loses nothing', () => {
    const waiting = follow(choose(startRound(), 'star'), 3)
    const after = ring(ring(waiting, 1), 7)
    expect(after).toMatchObject({ step: 3, lit: waiting.lit, phase: 'play' })
    expect(nextBell(after)).toBe(nextBell(waiting))
  })
  it.each(TUNE_IDS)('%s lights the village a little with every note, then plays back', (tune) => {
    let round = choose(startRound(), tune)
    for (let i = 0; i < TUNES[tune].notes.length; i++) {
      expect(round.phase).toBe('play')
      const next = follow(round, 1)
      expect(next.lit).toBeGreaterThan(round.lit)
      round = next
    }
    expect(round).toMatchObject({ phase: 'echo', lit: WINDOWS })
    expect(nextBell(round)).toBeNull()
    expect(ring(round, 2)).toMatchObject({ phase: 'echo', lit: WINDOWS })
  })
  it('keeps her place if the same card is touched again, and starts fresh for another', () => {
    const round = follow(choose(startRound(), 'star'), 4)
    expect(choose(round, 'star')).toBe(round)
    expect(choose(round, 'sleigh')).toMatchObject({ tune: 'sleigh', step: 0, lit: 0, phase: 'play' })
  })
  it('lets another tune start during the playback, but not once the ending has begun', () => {
    const echo = follow(choose(startRound(), 'star'), 14)
    expect(choose(echo, 'angel')).toMatchObject({ phase: 'play', tune: 'angel', step: 0 })
    expect(choose(echo, 'star')).toBe(echo)
    const ending: Round = { ...echo, phase: 'glowing' }
    expect(choose(ending, 'angel')).toBe(ending)
  })
})

describe('the rope', () => {
  it('does nothing until she has had a good ring', () => {
    const early = ringOften(startRound(), ENOUGH - 1)
    expect(pull(early)).toBe(early)
    expect(pull(ring(early, 3))).toMatchObject({ phase: 'peal', tune: null })
  })
  it('rings every bell once, high to low, and lights the whole village', () => {
    expect(peal().map(({ bell }) => bell)).toEqual([7, 6, 5, 4, 3, 2, 1, 0])
    const start = pull(ringOften(startRound(), ENOUGH))
    expect(pealed(start, BELLS.length).lit).toBe(WINDOWS)
    expect(pealed({ ...start, lit: 20 }, 1).lit).toBe(20)
  })
})

describe('the keepsake', () => {
  it('comes back the same, and survives nonsense', () => {
    expect(parseKeepsake({ bell: 3, tune: 'star' })).toEqual({ bell: 3, tune: 'star' })
    expect(parseKeepsake({ bell: 0, tune: 'dragon' })).toEqual({ bell: 0, tune: null })
    for (const odd of [null, 'x', {}, { bell: 9 }, { bell: 1.5 }, { bell: '2' }, []]) expect(parseKeepsake(odd)).toBeNull()
  })
})

describe('an ending that always comes', () => {
  /** She rings `pick(i)` without a single pause, as the game would see it. */
  const nonStop = (timeUp: boolean, pick: (round: Round, i: number) => number, from = startRound(), before: (round: Round, i: number) => Round = (round) => round) => {
    let round = callTime(from, timeUp)
    for (let i = 0; i < 400; i++) {
      if (round.phase !== 'play') return { round, rings: i }
      round = callTime(ring(before(round, i), pick(round, i)), timeUp)
    }
    throw new Error('it never ended')
  }

  it('comes to someone who never pauses', () => {
    const { round, rings } = nonStop(false, (_, i) => i % 8)
    expect(round.phase).toBe('peal')
    expect(rings).toBe(PLENTY + MORE * 2)
  })
  it('comes sooner once playtime is used up', () => {
    const { round, rings } = nonStop(true, (_, i) => i % 8)
    expect(round.phase).toBe('peal')
    expect(rings).toBe(SETTLED + MORE * 2)
  })
  it('comes to someone who keeps swapping cards', () => {
    for (const timeUp of [false, true]) {
      const { rings } = nonStop(timeUp, (round) => nextBell(round) ?? 0, startRound(), (round, i) => choose(round, TUNE_IDS[i % 3] ?? 'star'))
      expect(rings).toBeLessThan(PLENTY + MORE * 2 + 30)
    }
  })
  it('comes when a tune is left half done', () => {
    const { round } = nonStop(false, () => 3, follow(choose(startRound(), 'star'), 2))
    expect(round.phase).toBe('peal')
  })
  it('lets a tune in progress finish, and plays that back instead', () => {
    const late = choose({ ...startRound(), rung: PLENTY + MORE - 1, due: PLENTY }, 'star')
    const { round } = nonStop(true, (now) => nextBell(now) ?? 0, late)
    expect(round).toMatchObject({ phase: 'echo', tune: 'star', lit: WINDOWS })
    const middle = follow(late, 6)
    expect(closing(middle)).toBe(true)
    expect(close(middle)).toBe(middle)
  })
  it('waits for a pause first, and starts nothing new meanwhile', () => {
    const round = { ...ringOften(startRound(), PLENTY + MORE), due: PLENTY }
    expect(round.phase).toBe('play')
    expect(choose(round, 'star')).toBe(round)
    expect(close(round).phase).toBe('peal')
    const early = { ...round, rung: round.rung - 1 }
    expect(close(early)).toBe(early)
  })
  it('brings the rope early when playtime is over, but not before she has begun', () => {
    expect(ropeReady(callTime(ringOften(startRound(), SETTLED - 1), true))).toBe(false)
    expect(ropeReady(callTime(ringOften(startRound(), SETTLED), true))).toBe(true)
    expect(ropeReady(callTime(ringOften(startRound(), SETTLED), false))).toBe(false)
  })
})

describe('what Pip mentions', () => {
  const steps = (rounds: Round[]) => rounds.map(nextStep)
  it('is the cards before the rope, however steadily she rings', () => {
    const at = (rung: number, mentioned = false) => callTime({ ...startRound(), rung, mentioned }, false)
    expect(steps([at(0), at(SETTLED), at(ENOUGH), at(BUSY), at(PLENTY)])).toEqual(['ring', 'choose', 'choose', 'choose', 'choose'])
    expect(steps([at(SETTLED, true), at(ENOUGH, true), at(PLENTY, true)])).toEqual(['choose', 'rope', 'time-for-rope'])
  })
  it('is only the rope once playtime is over', () => {
    expect(nextStep(callTime(ringOften(startRound(), SETTLED), true))).toBe('time-for-rope')
  })
  it('is the tune while she’s playing one', () => {
    const playing = follow(choose({ ...startRound(), rung: PLENTY, due: PLENTY }, 'angel'), 2)
    expect(following(playing)).toBe(true)
    expect(nextStep(playing)).toBe('follow')
    expect(nextStep(ringOften(playing, 20))).toBe('time-for-rope')
  })
})
