import { describe, expect, it } from 'vitest'
import { allDone, choose, finished, GAMES, move, MOVES, putAway, START, wish } from './logic.ts'

describe('playtime', () => {
  it('plays all four in any order, once each', () => {
    let play = START
    for (const toy of [...GAMES].reverse()) {
      play = choose(play, toy)
      for (let i = 0; i < MOVES[toy]; i++) {
        expect(putAway(play)).toBe(play)
        play = move(play)
      }
      expect(finished(play)).toBe(true)
      expect(move(play)).toBe(play)
      play = putAway(play)
    }
    expect(allDone(play)).toBe(true)
    expect(choose(play, 'peek')).toBe(play)
    expect(wish(play, 3)).toBeNull()
  })
  it('only ever wishes for something still to play', () => {
    const play = { ...START, played: ['peek', 'bubbles'] as const }
    for (let round = 0; round < 5; round++) expect(play.played).not.toContain(wish(play, round))
  })
  it('keeps to one at a time', () => {
    const play = choose(START, 'tower')
    expect(choose(play, 'peek')).toBe(play)
  })
  it('leaves peekaboo with the blanket off', () => {
    expect(MOVES.peek % 2).toBe(0)
  })
})
