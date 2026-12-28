import { describe, expect, it } from 'vitest'
import type { GameMeta } from '../core/game.ts'
import { LOWEST_TARGET, MIN_TARGET } from '../core/geometry.ts'
import { GAMES, gameIn, worldOf } from './registry.ts'
import { hitOf, layoutFor, MOST_WORLDS } from './start-layout.ts'
import { makeSum } from './sum.ts'
import { FOUND, homeOf, leadTo, openWorlds, WORLDS } from './worlds.ts'

describe('the grown-ups’ sum', () => {
  it('always has a two-digit answer and is written in words', () => {
    for (let i = 0; i < 100; i++) {
      for (let j = 0; j < 100; j += 9) {
        const rolls = [i / 100, j / 100]
        const { question, answer } = makeSum(() => rolls.shift() ?? 0)
        expect(answer).toBeGreaterThanOrEqual(10)
        expect(answer).toBeLessThanOrEqual(18)
        expect(question).toMatch(/^What is [a-z]+ plus [a-z]+\?$/)
        expect(question).not.toMatch(/undefined/)
      }
    }
  })
})

describe('games', () => {
  it('each have their own id, and those in the village their own building', () => {
    expect(GAMES.length).toBeGreaterThan(0)
    expect(new Set(GAMES.map((game) => game.id)).size).toBe(GAMES.length)
    for (const game of GAMES.filter((each) => worldOf(each) === 'christmas')) expect(game.building && gameIn(game.building)).toBe(game)
    for (const game of GAMES) expect(game.id).toMatch(/^[a-z0-9-]+$/)
  })
})

describe('worlds', () => {
  const Nothing = () => null
  const game = (id: string, more: Partial<GameMeta> = {}): GameMeta => ({ id, title: id, practises: '', ...more })
  const village = { id: 'christmas', title: 'Village', order: 1, Picture: Nothing, Home: Nothing }
  const wood = { id: 'wood', title: 'Wood', order: 2, game: 'run', Picture: Nothing }
  const both = [game('bells', { building: 'chapel' }), game('run', { world: 'wood' })]
  const open = openWorlds([wood, village], both)

  it('appear in their order, and only when there is something to play', () => {
    expect(open.map((world) => world.door)).toEqual(['/world/christmas', '/play/run'])
    expect(openWorlds([wood, village], [game('bells')]).map((world) => world.id)).toEqual(['christmas'])
    // A game of that name in another world isn't it.
    expect(openWorlds([wood], [game('run')])).toEqual([])
    expect(openWorlds([{ ...wood, Picture: undefined }], both)).toEqual([])
  })

  it('home leads from a game to its hub, and from there or a single-game world to the start page', () => {
    expect(homeOf('/play/bells', open, both)).toBe('/world/christmas')
    expect(homeOf('/play/run', open, both)).toBe('/')
    expect(homeOf('/world/christmas', open, both)).toBe('/')
    expect(homeOf('/play/lost', open, both)).toBe('/')
  })

  it('addresses lead somewhere sensible, awake or asleep', () => {
    const lead = (place: Parameters<typeof leadTo>[0], asleep = false) => leadTo(place, asleep, open, both)
    expect(lead('/play/bells')).toBe('/play/bells')
    expect(lead('/world/wood')).toBe('/play/run')
    expect(lead('/world/lost')).toBe('/')
    expect(lead('/play/lost')).toBe('/')
    expect(lead('/play/bells', true)).toBe('/world/christmas')
    expect(lead('/world/christmas', true)).toBe('/world/christmas')
    expect(lead('/play/run', true)).toBe('/')
    expect(lead('/world/wood', true)).toBe('/')
  })

  it('every one found is complete, and every game belongs to one', () => {
    const ids = FOUND.map((world) => world.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(FOUND.map((world) => world.order)).size).toBe(ids.length)
    for (const world of FOUND) {
      expect(world.Picture).toBeDefined()
      expect(Boolean(world.Home) !== Boolean(world.game)).toBe(true)
    }
    for (const each of GAMES) expect(WORLDS.map((world) => world.id)).toContain(worldOf(each))
    // The start page needs a new arrangement in start-layout.ts before there can be more.
    expect(WORLDS.length).toBeLessThanOrEqual(MOST_WORLDS)
  })

  it('have an island each, big enough to touch and off the bottom edge', () => {
    for (let count = 1; count <= MOST_WORLDS; count++) {
      for (const upright of [false, true]) {
        const { islands, shore } = layoutFor(count, upright)
        expect(islands).toHaveLength(count)
        for (const island of islands) {
          const hit = hitOf(island)
          expect(Math.min(hit.width, hit.height)).toBeGreaterThanOrEqual(MIN_TARGET)
          expect(hit.x).toBeGreaterThanOrEqual(0)
          expect(hit.x + hit.width).toBeLessThanOrEqual(1600)
          expect(hit.y + hit.height).toBeLessThanOrEqual(upright ? shore : LOWEST_TARGET)
        }
      }
    }
  })
})
