import { afterEach, beforeEach, expect, it, vi } from 'vitest'

/**
 * Safari 14.0's prefixed audio, at its most awkward: only the old name, `connect` gives nothing back, and
 * resume, suspend and close return no promise.
 */
class Param {
  value = 0
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
}
let started = 0
let contexts: OldContext[] = []
class Node {
  static joins = 0
  gain = new Param()
  frequency = new Param()
  Q = new Param()
  threshold = new Param()
  ratio = new Param()
  connect(): undefined {
    Node.joins++
  }
  start() {
    started++
  }
  stop() {}
}
class OldContext {
  state = 'suspended'
  currentTime = 0
  sampleRate = 44_100
  destination = new Node()
  constructor() {
    contexts.push(this)
  }
  createGain = () => new Node()
  createOscillator = () => new Node()
  createDynamicsCompressor = () => new Node()
  createWaveShaper = () => new Node()
  createBiquadFilter = () => new Node()
  createBufferSource = () => new Node()
  createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) })
  resume(): undefined {
    this.state = 'running'
  }
  suspend(): undefined {
    this.state = 'suspended'
  }
  close(): undefined {
    if (this.state === 'closed') throw new Error('already closed')
    this.state = 'closed'
  }
}

let page: { hidden: boolean; hide?: () => void }
async function load(Context: unknown) {
  vi.resetModules()
  started = 0
  Node.joins = 0
  contexts = []
  page = { hidden: false }
  vi.stubGlobal('window', { webkitAudioContext: Context })
  vi.stubGlobal('document', {
    get hidden() {
      return page.hidden
    },
    addEventListener: (_: string, act: () => void) => (page.hide = act),
  })
  return { ...(await import('./audio.ts')), ...(await import('./settings.ts')) }
}
beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllGlobals())

it('plays every sound on the old prefixed context', async () => {
  const { playNote, playSound, SOUNDS } = await load(OldContext)
  for (const name of Object.keys(SOUNDS) as (keyof typeof SOUNDS)[]) {
    const before = started
    playSound(name)
    expect(started, name).toBeGreaterThan(before)
  }
  const joins = Node.joins
  playNote(72)
  expect(Node.joins).toBe(joins + 8) // Four tones, each through its own envelope and out.
  expect(contexts).toHaveLength(1)
})

it('survives sound off and on, and the iPad locking, without promises', async () => {
  const { playNote, changeSettings } = await load(OldContext)
  playNote(72)
  changeSettings({ sound: false })
  expect(contexts[0]?.state).toBe('suspended')
  changeSettings({ sound: true })
  playNote(72)
  expect(contexts[0]?.state).toBe('running')
  page.hidden = true
  page.hide?.()
  expect(contexts[0]?.state).toBe('closed')
  page.hidden = false
  const before = started
  playNote(72)
  expect(started).toBeGreaterThan(before)
  expect(contexts).toHaveLength(2)
})

it('carries on in silence if audio can’t be made at all', async () => {
  class Broken extends OldContext {
    override createDynamicsCompressor = () => {
      throw new Error('no')
    }
  }
  for (const Context of [Broken, undefined]) {
    const { playSound } = await load(Context)
    expect(() => playSound('tap')).not.toThrow()
    expect(started).toBe(0)
  }
})
