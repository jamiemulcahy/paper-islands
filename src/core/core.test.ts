import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { capCurve, PEAK } from './audio.ts'
import { nearest, screenToStage } from './geometry.ts'
import { addPlay, isTimeUp, parsePlaytime } from './playtime.ts'
import { claimPointer, releasePointer } from './pointer.ts'
import { parseHash } from './route.ts'
import { parseSettings } from './settings.ts'
import { createStore, startAfresh } from './storage.ts'
import { allLines, chooseVoice } from './voice.ts'

import.meta.glob('../games/*/lines.ts', { eager: true })
import { numberLine } from './lines.ts'
import { MOONLIGHT, under } from '../art/night.ts'

describe('stage', () => {
  it('maps the screen to stage units with the scene centred, whatever the shape', () => {
    const ipad = { left: 0, top: 0, width: 1024, height: 768 }
    expect(screenToStage(512, 384, ipad)).toEqual({ x: 800, y: 500 })
    expect(screenToStage(0, 64, ipad)).toEqual({ x: 0, y: 0 })
    const wide = { left: 0, top: 0, width: 2000, height: 1000 }
    expect(screenToStage(200, 0, wide)).toEqual({ x: 0, y: 0 })
  })
  it('finds the nearest target within reach', () => {
    const slots = [{ x: 0, y: 0, id: 'a' }, { x: 100, y: 0, id: 'b' }]
    expect(nearest({ x: 70, y: 10 }, slots, 60)?.id).toBe('b')
    expect(nearest({ x: 400, y: 0 }, slots, 60)).toBeNull()
  })
})

describe('one finger at a time', () => {
  afterEach(() => releasePointer())
  it('ignores a second finger, but never gets stuck on a lost one', () => {
    expect(claimPointer({ pointerId: 1, isPrimary: true })).toBe(true)
    expect(claimPointer({ pointerId: 2, isPrimary: false })).toBe(false)
    expect(claimPointer({ pointerId: 3, isPrimary: true })).toBe(true)
  })
})

describe('storage', () => {
  let saved: Map<string, string>
  const options = { kind: 'made' as const, fallback: 0, parse: (raw: unknown) => (typeof raw === 'number' ? raw : null) }
  beforeEach(() => {
    saved = new Map()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => saved.get(key) ?? null,
        setItem: (key: string, value: string) => void saved.set(key, value),
        removeItem: (key: string) => void saved.delete(key),
      },
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('remembers, and clears on reset', () => {
    createStore('n', options).set(4)
    const again = createStore('n', options)
    expect(again.get()).toBe(4)
    startAfresh()
    expect(again.get()).toBe(0)
    expect(saved.size).toBe(0)
  })
  it('puts difficulty back to the start as well, but leaves settings alone', () => {
    createStore('hard', { ...options, kind: 'setting', difficulty: true }).set(5)
    createStore('sound', { ...options, kind: 'setting' }).set(6)
    startAfresh()
    expect([...saved.keys()]).toEqual(['paper-islands:setting:sound'])
  })
  it.each(['{broken', '"text"', 'null', ''])('falls back on corrupt data: %s', (text) => {
    saved.set('paper-islands:made:n', text)
    expect(createStore('n', options).get()).toBe(0)
  })
  it('works in memory when storage is blocked', () => {
    vi.stubGlobal('window', {
      get localStorage(): Storage {
        throw new Error('SecurityError')
      },
    })
    const store = createStore('n', options)
    store.set(7)
    expect(store.get()).toBe(7)
  })
  it('repairs settings field by field', () => {
    expect(parseSettings({ sound: false, playtime: 7 })).toEqual({ sound: false, voice: true, playtime: 20 })
    expect(parseSettings('nope')).toBeNull()
  })
})

describe('playtime', () => {
  const minute = 60_000
  const fresh = { usedMs: 0, lastSeen: 1e12, asleep: false }
  it('is up at the limit, and never when off', () => {
    expect(isTimeUp({ ...fresh, usedMs: 10 * minute }, 10)).toBe(true)
    expect(isTimeUp({ ...fresh, usedMs: 9 * minute }, 10)).toBe(false)
    expect(isTimeUp({ ...fresh, usedMs: 900 * minute }, 0)).toBe(false)
  })
  it('adds up, but not the time the iPad was asleep', () => {
    expect(addPlay(fresh, 1e12 + 5000, 5000, 20).usedMs).toBe(5000)
    expect(addPlay(fresh, 1e12 + 30 * minute, 30 * minute, 20).usedMs).toBe(10_000)
  })
  it('starts afresh after a long break, unless time was already up', () => {
    const later = 1e12 + 90 * minute
    expect(addPlay({ ...fresh, usedMs: 5 * minute }, later, 1000, 20).usedMs).toBe(1000)
    expect(isTimeUp(addPlay({ ...fresh, usedMs: 20 * minute }, later, 1000, 20), 20)).toBe(true)
  })
  it('rejects nonsense', () => {
    expect(parsePlaytime({ usedMs: 'lots' })).toBeNull()
    expect(parsePlaytime(null)).toBeNull()
  })
})

describe('voice', () => {
  const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService })
  it('only ever uses a UK voice on the device', () => {
    expect(chooseVoice([voice('Google UK English Female', 'en-GB', false), voice('Samantha', 'en-US')])).toBeNull()
    expect(chooseVoice([voice('Daniel', 'en-GB')])?.name).toBe('Daniel')
    expect(chooseVoice([voice('Daniel', 'en-GB'), voice('Martha', 'en_GB')])?.name).toBe('Martha')
  })
  it('counts from one to ten', () => {
    expect(allLines().get(numberLine(1))).toBe('One')
    expect(allLines().get(numberLine(10))).toBe('Ten')
  })
  it('keeps every line short, and never scolds or calls her clever', () => {
    expect(allLines().size).toBeGreaterThan(4)
    for (const [id, text] of allLines()) {
      expect(text.split('. ').every((sentence) => sentence.split(' ').length <= 8), `${id} is too long`).toBe(true)
      expect(text, id).not.toMatch(/\b(wrong|oops|clever|smart|hurry|quick|score|win|lose)\b/i)
    }
  })
})

describe('sound', () => {
  it('can never pass the cap', () => {
    const curve = capCurve()
    expect(Math.max(...curve)).toBeLessThanOrEqual(PEAK)
    expect(Math.min(...curve)).toBeGreaterThanOrEqual(-PEAK)
    expect(curve[512]).toBeCloseTo(0)
  })
})

describe('routes', () => {
  it('reads the hash, and treats anything odd as home', () => {
    expect(parseHash('#/play/trim-the-tree')).toBe('/play/trim-the-tree')
    expect(parseHash('#/world/christmas')).toBe('/world/christmas')
    for (const odd of ['', '#/', '#/play/../../x', '#/world/', '#/shop/x']) expect(parseHash(odd)).toBe('/')
  })
})

describe('night', () => {
  it('turns cream snow blue rather than grey, and leaves nothing brighter', () => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => parseInt(under(MOONLIGHT, '#f8f4ea').slice(i, i + 2), 16))
    expect(b).toBeGreaterThan(r + 40)
    expect(g).toBeGreaterThan(r)
    expect(under('#ffffff', '#c23b3b')).toBe('#c23b3b')
    expect(under(MOONLIGHT, '#000000')).toBe('#000000')
  })
})
