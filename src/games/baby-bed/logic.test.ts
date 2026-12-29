import { describe, expect, it } from 'vitest'
import { drowse, give, lightsOut, lookIn, PAGES, playNext, SPOTS, start, tuckIn, TUNE, turnPage } from './logic.ts'

describe('bedtime', () => {
  it('goes from the story to lights out', () => {
    let night = start()
    for (let i = 0; i <= PAGES.length; i++) night = turnPage(night)
    expect(night.step).toBe('find')
    for (const spot of SPOTS.filter((each) => each !== night.hiding)) night = lookIn(night, spot)
    expect(night.step).toBe('find')
    night = tuckIn(give(lookIn(night, night.hiding)))
    expect(night.step).toBe('song')
    for (let i = 0; i < TUNE.length; i++) night = playNext(night)
    expect(drowse(night)).toBe('sleep')
    expect(lightsOut(night).step).toBe('done')
  })
  it('only gets sleepier, and never leaves the light to turn itself off', () => {
    let night = { ...start(), step: 'song' as const, notes: 0 } as ReturnType<typeof start>
    const moods = TUNE.map(() => drowse((night = playNext(night))))
    expect(moods[0]).toBe('calm')
    expect(moods[moods.length - 1]).toBe('sleep')
    expect(night.step).toBe('lamp')
    expect(playNext(night)).toBe(night)
  })
  it('hides Teddy somewhere new next time', () => {
    expect(new Set([0, 1, 2].map((round) => start(round).hiding)).size).toBe(SPOTS.length)
  })
})
