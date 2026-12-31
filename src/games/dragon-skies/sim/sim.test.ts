import { describe, expect, it } from 'vitest'
import { FLIGHT_IDS, ground, HIGHEST, LOWEST, TONES, type FlightId } from './flight.ts'
import { flightOf } from './flights.ts'
import { FOOT, PANES, panesOf, PATIENT, Sim, STEP, type Held } from './sim.ts'

type Flyer = (sim: Sim) => Held
/** Thumb on the wing pad, never off it. */
const holder: Flyer = () => ({ wing: true, flame: false })
/** Only ever holds the flame pad. */
const puffer: Flyer = () => ({ wing: false, flame: true })
/** Presses whatever, whenever. */
const flapper: Flyer = (sim) => ({ wing: sim.time % 1.1 < 0.5, flame: sim.time % 2.3 < 0.4 })
/** Looks at the next gem and goes for it, and puffs all the way. */
const keen: Flyer = (sim) => {
  const next = sim.flight.things.find((t, i) => (t.kind === 'gem' || t.kind === 'hoop') && t.x > sim.x + 40 && (sim.touched[i] ?? -1) < 0)
  return { wing: next !== undefined && sim.up + sim.vy * -0.12 < next.up, flame: sim.time % 0.9 < 0.6 }
}
/** Flies for two seconds, then has a look round for six. */
const dawdler: Flyer = (sim) => ({ wing: sim.time % 8 < 2, flame: false })

function fly(id: FlightId, flyer: Flyer, each?: (sim: Sim) => void) {
  const sim = new Sim(flightOf(id))
  while (!sim.done && sim.time < 900) {
    sim.step(flyer(sim))
    each?.(sim)
  }
  return sim
}
const caught = (sim: Sim) => sim.caught.reduce((sum, n) => sum + n, 0)
const lit = (sim: Sim) => {
  const all = sim.flight.things.flatMap((t, i) => (t.kind === 'gem' || t.kind === 'hoop' || t.kind === 'cloud' ? [] : [sim.touched[i] ?? -1]))
  return all.filter((when) => when >= 0).length / all.length
}

describe.each(FLIGHT_IDS)('the %s flight', (id) => {
  it('is laid out in order, with every gem where she can get to it', () => {
    const { things, start, finish } = flightOf(id)
    things.forEach((t, i) => {
      expect(t.x).toBeGreaterThanOrEqual(things[i - 1]?.x ?? start + 900)
      expect(t.x).toBeLessThan(finish - 1200)
      if (t.kind === 'gem') {
        expect(t.up).toBeGreaterThanOrEqual(LOWEST)
        expect(t.up).toBeLessThanOrEqual(HIGHEST)
      }
    })
    for (const x of [start, finish]) expect(Math.abs(ground({ start, finish }, x))).toBeLessThan(0.01)
    // Every colour is there for the choosing.
    expect(new Set(things.flatMap((t) => (t.kind === 'gem' ? [t.tone] : []))).size).toBe(TONES)
  })

  it('ends in a couple of minutes, whatever she presses', () => {
    for (const flyer of [holder, puffer, flapper, keen]) {
      const sim = fly(id, flyer)
      expect(sim.done).toBe(true)
      expect(sim.time).toBeGreaterThan(85)
      expect(sim.time).toBeLessThan(185)
      expect(sim.panes).toHaveLength(PANES)
      expect(sim.filled).toBe(PANES)
    }
    expect(fly(id, dawdler).done).toBe(true)
  })

  it('rewards looking where she’s going', () => {
    const [good, random] = [fly(id, keen), fly(id, flapper)]
    const gems = flightOf(id).things.filter((t) => t.kind === 'gem').length
    expect(caught(good) / gems).toBeGreaterThan(0.6)
    expect(caught(good)).toBeGreaterThan(caught(random) * 1.3)
    expect(caught(random)).toBeGreaterThan(8)
    expect(lit(good)).toBeGreaterThan(0.7)
  })

  it('keeps her above the ground and below the top of the picture', () => {
    for (const flyer of [holder, keen, dawdler]) {
      fly(id, flyer, (sim) => {
        if (!(sim.up >= FOOT - 0.5) || !(sim.up < 680) || !(sim.vx >= 0) || !(sim.vx < 720)) throw new Error(`lost her at ${sim.x} ${sim.up} ${sim.vx}`)
      })
    }
  })
})

describe('flying', () => {
  const run = (sim: Sim, seconds: number, held: Partial<Held> = {}) => {
    for (let t = 0; t < seconds; t += STEP) sim.step({ wing: false, flame: false, ...held })
  }
  it('nothing happens until she presses', () => {
    const sim = new Sim(flightOf('valley'))
    run(sim, 6)
    expect([sim.mode, sim.x]).toEqual(['ready', sim.flight.start])
    run(sim, 1, { wing: true })
    expect(sim.mode).toBe('fly')
    expect(sim.up).toBeGreaterThan(FOOT + 100)
  })
  it('letting go brings her softly down, on to her feet and to a stop, and a press sets her off again', () => {
    const sim = new Sim(flightOf('valley'))
    run(sim, 2, { wing: true })
    run(sim, 9)
    expect([sim.grounded, sim.vx]).toEqual([true, 0])
    run(sim, 1, { flame: true })
    expect(sim.vx).toBeGreaterThan(200)
  })
  it('a rain cloud means steam for a moment, then flame again', () => {
    const sim = new Sim(flightOf('valley'))
    run(sim, 1, { wing: true })
    sim.wet = 1.7
    run(sim, 1, { wing: true, flame: true })
    expect(sim.breath).toBe(0)
    run(sim, 1.2, { wing: true, flame: true })
    expect(sim.breath).toBeGreaterThan(0.8)
  })
  it('a friend with a balloon comes along for the rest of the way', () => {
    fly('valley', keen, (sim) => {
      const [first] = sim.lifts
      if (first && sim.time - (sim.touched[first.thing] ?? 0) > 6 && Math.abs(first.x - sim.x) > 900) throw new Error('left behind')
    })
    expect(fly('valley', keen).lifts.length).toBeGreaterThan(0)
  })
  it('the great lantern waits for a puff, and Toast sneezes if none comes', () => {
    const arrive = () => {
      const sim = new Sim(flightOf('valley'))
      while (sim.mode !== 'wait') sim.step({ wing: sim.mode === 'ready' || sim.mode === 'fly', flame: false })
      sim.events.length = 0
      return sim
    }
    const asked = arrive()
    asked.step({ wing: false, flame: true }) // The quickest tap there is.
    run(asked, 0.4)
    expect(asked.mode).toBe('lit')
    const waited = arrive()
    run(waited, PATIENT - 0.5)
    expect(waited.mode).toBe('wait')
    run(waited, 1)
    expect(waited.mode).toBe('lit')
    expect(waited.events.map((e) => e.kind)).toContain('sneeze')
  })
})

describe('the great lantern', () => {
  it('shows the colours she caught, in proportion, and is always full', () => {
    expect(panesOf([0, 0, 0, 0, 0])).toEqual(Array.from({ length: PANES }, () => 0))
    expect(panesOf([0, 3, 0, 0, 0])).toEqual(Array.from({ length: PANES }, () => 1))
    const mixed = panesOf([20, 10, 0, 7, 3])
    expect(mixed).toHaveLength(PANES)
    expect(mixed.filter((tone) => tone === 0)).toHaveLength(6)
    expect(mixed).not.toContain(2)
    for (let n = 1; n < 60; n++) expect(panesOf([n, 7, (n * 5) % 11, 3, n % 4])).toHaveLength(PANES)
  })
})
