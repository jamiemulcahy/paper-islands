import { describe, expect, it } from 'vitest'
import { meadow } from '../paths/meadow.ts'
import { stream } from '../paths/stream.ts'
import { treetops } from '../paths/treetops.ts'
import { beginner, fumbler, walk } from './bots.ts'
import { HELP_AFTER, OVER_AFTER, Sim, STEP, type Buttons } from './sim.ts'
import { topAt } from './trail.ts'

const PATHS = { meadow: meadow(), treetops: treetops(), stream: stream() }
const each = Object.entries(PATHS)
const RIGHT: Buttons = { dir: 1, jump: false }

describe.each(each)('the %s path', (_, path) => {
  it.each([
    ['goes right and jumps when the ground runs out', () => beginner(), 90],
    ['is slow to jump again', () => beginner({ slow: 0.5 }), 90],
    ['only ever taps', () => beginner({ holds: false }), 90],
    ...[1, 2, 3, 4, 5, 6].map((seed) => [`presses anything (${seed})`, () => fumbler(seed), 240] as const),
  ] as const)('is finished by someone who %s', (_name, bot, limit) => {
    const result = walk(new Sim(path), bot(), limit)
    expect(result.finished).toBe(true)
    expect(result.longestReturn).toBeLessThan(2)
  })

  it('has nowhere she can get stuck', () => {
    for (const piece of path.pieces) {
      if (piece.help !== undefined || piece.look === 'door' || piece.motion) continue
      for (const part of [0.08, 0.5, 0.92]) {
        const x = piece.x0 + (piece.x1 - piece.x0) * part
        if (x > path.finish.x) continue
        const sim = new Sim(path, Math.max(path.start.x, x))
        Object.assign(sim, { x, y: topAt(piece, x), px: x, py: topAt(piece, x), on: piece.id })
        const tries = [beginner(), fumbler(1), fumbler(2)]
        const out = tries.some((bot) => walk(sim, bot, 150).finished)
        expect(out, `from ${piece.look} at ${Math.round(x)}`).toBe(true)
      }
    }
  }, 30_000) // Thousands of steps: over the usual five seconds on a busy computer.

  it('has three golden acorns, and all can be reached', () => {
    const golden = path.things.flatMap((t) => (t.kind === 'golden' ? [t] : []))
    expect(golden.map((g) => g.n).sort()).toEqual([0, 1, 2])
    for (const g of golden) {
      const flight = path.things.find((t) => t.kind === 'flight' && g.x > t.x)
      const from = flight ? flight.x - 100 : Math.max(path.start.x, g.x - 1400)
      let got = false
      for (let seed = 1; seed <= 80 && !got; seed++) {
        const sim = new Sim(path, from)
        const bot = fumbler(seed)
        while (sim.time < 60 && sim.x < g.x + 2500 && !got) {
          sim.step(bot(sim))
          got = sim.found.has(g.n)
        }
      }
      expect(got, `golden ${g.n}`).toBe(true)
    }
  })

  it('can be carried on from anywhere', () => {
    for (let x = path.start.x + 1200; x < path.finish.x - 200; x += 1700) {
      const sim = new Sim(path, x)
      expect(sim.x).toBeLessThanOrEqual(x + 100)
      expect(walk(sim, beginner(), 120).finished, `from ${x}`).toBe(true)
    }
  })
})

describe('falling', () => {
  /** Only ever runs right, so falls in the first water every time. */
  it('brings her back within two seconds, helps, and in the end carries her over', () => {
    const sim = new Sim(PATHS.stream)
    const water = PATHS.stream.waters[0]
    if (!water) throw new Error('no water')
    let falls = 0
    let helped = 0
    let since = 0
    let over = false
    while (sim.time < 60 && !over) {
      sim.step(RIGHT)
      if (sim.mode === 'carried') since += STEP
      else since = 0
      expect(since).toBeLessThan(2)
      for (const e of sim.events) {
        if (e.kind === 'splash') falls++
        // It comes just before the splash of the same fall.
        if (e.kind === 'help') helped = falls + 1
      }
      sim.events.length = 0
      over = sim.grounded && sim.x > water.x1 + 20
    }
    expect(helped).toBe(HELP_AFTER)
    expect(over).toBe(true)
    expect(falls).toBeLessThanOrEqual(OVER_AFTER)
  })

  it('never lasts longer than a bump', () => {
    const sim = new Sim(PATHS.meadow, 11000)
    let longest = 0
    for (let i = 0; i < 120 * 30; i++) {
      sim.step(RIGHT)
      longest = Math.max(longest, sim.stun)
    }
    expect(longest).toBeLessThan(0.5)
  })
})

describe('jumping', () => {
  const ground = () => new Sim(PATHS.meadow)
  const highest = (hold: number) => {
    const sim = ground()
    let top = 0
    for (let i = 0; i < 240; i++) {
      sim.step({ dir: 0, jump: i * STEP < hold })
      top = Math.min(top, sim.y)
    }
    return -top
  }
  it('goes higher the longer she holds, and is never tiny', () => {
    expect(highest(0.05)).toBeGreaterThan(110)
    expect(highest(0.6)).toBeGreaterThan(highest(0.05) + 40)
  })
  it('floats down on her leaf while she holds on', () => {
    const sim = ground()
    let fastest = 0
    for (let i = 0; i < 120 * 1.4; i++) {
      sim.step({ dir: 0, jump: true })
      if (sim.gliding) fastest = Math.max(fastest, sim.vy)
    }
    expect(fastest).toBeGreaterThan(60)
    expect(fastest).toBeLessThan(160)
  })
  it('still works just after running off an edge, and just before landing', () => {
    const sim = new Sim(PATHS.stream, 900)
    while (sim.grounded) sim.step(RIGHT)
    for (let i = 0; i < 10; i++) sim.step(RIGHT)
    sim.step({ dir: 1, jump: true })
    expect(sim.vy).toBeLessThan(-800)

    const early = ground()
    early.step({ dir: 0, jump: true })
    while (!(early.vy > 0 && early.y > -90)) early.step({ dir: 0, jump: false })
    early.step({ dir: 0, jump: true })
    for (let i = 0; i < 30; i++) early.step({ dir: 0, jump: false })
    expect(early.jumps).toBe(2)
  })
})

describe('the raft', () => {
  it('waits for her, and carries her even when she jumps on the spot', () => {
    const path = PATHS.stream
    const raft = path.pieces.find((p) => p.look === 'raft')
    if (!raft) throw new Error('no raft')
    const sim = new Sim(path, raft.x0 - 200)
    while (sim.on !== raft.id) sim.step(RIGHT)
    for (let i = 0; i < 60; i++) sim.step(RIGHT)
    let splashes = 0
    for (let i = 0; i < 120 * 14; i++) {
      sim.step({ dir: 0, jump: i % 200 < 60 })
      splashes += sim.events.filter((e) => e.kind === 'splash' && e.n === 0).length
      sim.events.length = 0
    }
    expect(splashes).toBe(0)
    expect(sim.x).toBeGreaterThan(raft.x0 + 3000)
  })
})
