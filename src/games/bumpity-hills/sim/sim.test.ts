import { describe, expect, it } from 'vitest'
import { Sim, STEP, type Held } from './sim.ts'
import { ground, slope, TOP, TRACK_IDS, type TrackId } from './track.ts'
import { trackOf } from './tracks.ts'

type Driver = (sim: Sim) => Held
/** Only ever holds the go pad. */
const steady: Driver = () => ({ go: true, hop: false })
/** Holds go and hops over whatever is coming, with a somersault whenever there's room. */
const keen: Driver = (sim) => {
  const { her } = sim
  const soon = sim.track.things.some((t) => t.kind === 'block' && t.x - her.x > 60 && t.x - her.x < 170)
  return { go: true, hop: (her.grounded && soon) || (!her.grounded && her.vy > -500 && sim.time % 0.2 < 0.1) }
}
/** Has one thumb on the hop pad, and presses it when the mood takes her. */
const bouncy: Driver = (sim) => ({ go: false, hop: sim.time % 1.3 < 0.7 })
/** Goes for two seconds, then has a look round for three. */
const dawdler: Driver = (sim) => ({ go: sim.time % 5 < 2, hop: false })

function race(id: TrackId, driver: Driver, pace = 0, each?: (sim: Sim) => void) {
  const sim = new Sim(trackOf(id), pace)
  while (!sim.done && sim.time < 900) {
    sim.step(driver(sim))
    each?.(sim)
  }
  return sim
}
const crossed = (sim: Sim) => sim.time - sim.over

describe.each(TRACK_IDS)('the %s race', (id) => {
  it('is gentle enough to drive, and level at both ends', () => {
    const track = trackOf(id)
    for (let x = 0; x < track.finish; x += 40) expect(Math.abs(slope(track, x))).toBeLessThan(0.62)
    for (const x of [track.start, track.finish]) expect(Math.abs(slope(track, x))).toBeLessThan(0.01)
    // Ramps, springs and puddles need flat road to sit on.
    for (const t of track.things) {
      if (t.kind === 'ramp' || t.kind === 'puddle') for (let x = t.x; x <= t.x + t.long; x += 40) expect(Math.abs(slope(track, x))).toBeLessThan(0.02)
      if (t.kind === 'spring' || t.kind === 'block' || t.kind === 'wash') expect(Math.abs(slope(track, t.x))).toBeLessThan(0.2)
    }
  })

  it('takes a couple of minutes, however she drives', () => {
    for (const driver of [steady, keen, bouncy]) {
      const sim = race(id, driver)
      expect(sim.done).toBe(true)
      expect(crossed(sim)).toBeGreaterThan(75)
      expect(crossed(sim)).toBeLessThan(170)
      expect([...sim.order].sort()).toEqual([0, 1, 2, 3])
    }
  })

  it('is hers to win by holding on, even at her friends’ briskest', () => {
    expect(race(id, steady).order[0]).toBe(0)
    expect(race(id, keen, 3).order[0]).toBe(0)
  })

  it('goes better the better she drives', () => {
    expect(crossed(race(id, keen))).toBeLessThan(crossed(race(id, steady)))
  })

  it('never leaves her without company, even if she dawdles', () => {
    let lonely = 0
    const sim = race(id, dawdler, 0, (s) => {
      if (s.mode === 'race' && !s.friends.some((f) => Math.abs(f.x - s.her.x) < 800)) lonely += STEP
    })
    expect(sim.done).toBe(true)
    expect(lonely).toBeLessThan(4)
  })

  it('keeps every car on or above the road', () => {
    race(id, keen, 2, (s) => {
      for (const c of [s.her, ...s.friends]) {
        if (!(c.y <= s.surface(c.x) + 0.5) || !(c.vx >= 0) || !(c.vx <= 960)) throw new Error(`lost a car at ${c.x} ${c.y} ${c.vx}`)
      }
    })
  })

  it('has Hare asleep as she goes by', () => {
    let seen = false
    race(id, steady, 0, (s) => {
      const hare = s.friends[0]
      if (hare?.asleep && Math.abs(hare.x - s.her.x) < 200) seen = true
    })
    expect(seen).toBe(true)
  })
})

describe('driving', () => {
  const run = (sim: Sim, seconds: number, held: Held) => {
    for (let t = 0; t < seconds; t += STEP) sim.step(held)
  }
  it('nobody moves until she does', () => {
    const sim = new Sim(trackOf('farm'))
    run(sim, 5, { go: false, hop: false })
    expect([sim.her, ...sim.friends].every((c) => c.vx === 0)).toBe(true)
    run(sim, 2, { go: true, hop: false })
    expect(sim.her.vx).toBeCloseTo(TOP, -1)
    expect(sim.friends.every((f) => f.vx > 0)).toBe(true)
  })
  it('letting go rolls to a stop, and friends wait', () => {
    const sim = new Sim(trackOf('farm'))
    run(sim, 1.2, { go: true, hop: false })
    run(sim, 9, { go: false, hop: false })
    expect(sim.her.vx).toBe(0)
    expect(sim.friends.every((f) => Math.abs(f.x - sim.her.x) < 700 && f.vx < 80)).toBe(true)
  })
  it('one press hops, and a second turns a somersault that always lands the right way up', () => {
    const sim = new Sim(trackOf('farm'))
    run(sim, 1, { go: true, hop: false })
    sim.step({ go: true, hop: true })
    expect(sim.her.grounded).toBe(false)
    run(sim, 0.1, { go: true, hop: false })
    sim.step({ go: true, hop: true })
    expect(sim.her.flip).not.toBeNull()
    run(sim, 1, { go: true, hop: false })
    expect(sim.her.grounded).toBe(true)
    expect(sim.her.flip).toBeNull()
    expect(sim.events.map((e) => e.kind)).toContain('flipped')
  })
  it('mud slows her a little and never stops her', () => {
    const sim = new Sim(trackOf('farm'))
    let slowest = Infinity
    while (sim.her.x < 9000) {
      sim.step({ go: true, hop: false })
      if (sim.her.wet) slowest = Math.min(slowest, sim.her.vx)
    }
    expect(slowest).toBeGreaterThan(260)
    expect(sim.dirt).toBeGreaterThan(0)
    expect(ground(sim.track, sim.her.x)).toBeCloseTo(sim.her.y, 0)
  })
  it('her horn wakes Hare', () => {
    const sim = new Sim(trackOf('farm'))
    const hare = sim.friends[0]
    if (!hare) throw new Error('no hare')
    while (!(hare.asleep && sim.her.x > hare.x - 300)) sim.step({ go: true, hop: false })
    sim.toot(0)
    expect(hare.asleep).toBe(false)
  })
})
