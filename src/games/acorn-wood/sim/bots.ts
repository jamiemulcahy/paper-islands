/** Players made of code, for proving that every path can be walked. Not part of the game. */
import { random } from '../../../art/cut.ts'
import { FEEL, STEP, type Buttons, type Sim } from './sim.ts'

export type Bot = (sim: Sim) => Buttons

/** Is there something to stand on at `x`, not far below her feet? */
function footing(sim: Sim, x: number, deep = 260): number | null {
  let best: number | null = null
  for (const p of sim.path.pieces) {
    const o = sim.offsets[p.id]
    if (!o || !sim.shown[p.id] || (p.motion?.kind === 'wobble' && o.s === 2)) continue
    if (x < p.x0 + o.dx - 10 || x > p.x1 + o.dx + 10) continue
    const y = sim.top(p, x)
    if (y < sim.y - FEEL.stepUp || y > sim.y + deep) continue
    if (best === null || y < best) best = y
  }
  return best
}

/** Knows only two things: go right, and jump when something is in the way or the ground runs out. */
export function beginner({ slow = 0, holds = true }: { slow?: number; holds?: boolean } = {}): Bot {
  let hold = 0
  let wait = 0
  return (sim) => {
    if (sim.mode === 'fly') return { dir: 1, jump: Math.floor(sim.time * 1.6) % 2 === 0 }
    wait = Math.max(0, wait - STEP)
    hold = Math.max(0, hold - STEP)
    if (sim.grounded && !hold && !wait) {
      const speed = Math.max(Math.abs(sim.vx), 200)
      const gapSoon = footing(sim, sim.x + speed * 0.16) === null
      const blocked = sim.pushing > 0.05
      const ahead = (x: number, y: number, reach: number) => x > sim.x && x - sim.x < reach && Math.abs(y - sim.y) < 120
      const conker = sim.conkers.some((c) => c.alive && ahead(c.x, c.y, 190))
      const badger = sim.path.things.some((t, i) => {
        const s = sim.state[i]
        return (t.kind === 'badger' && s !== undefined && ahead(s.x, s.y, 230)) || (t.kind === 'snag' && ahead(t.x, t.y, 200))
      })
      if (gapSoon || blocked || conker || badger) {
        hold = holds ? 0.9 : 0.1
        wait = slow + hold
      }
    }
    return { dir: 1, jump: hold > 0 }
  }
}

/** Presses whatever, whenever, but mostly tries to go right. */
export function fumbler(seed: number): Bot {
  const next = random(seed)
  let until = 0
  let now: Buttons = { dir: 1, jump: false }
  return (sim) => {
    if (sim.time > until) {
      until = sim.time + 0.12 + next() * 0.7
      const r = next()
      now = { dir: r < 0.68 ? 1 : r < 0.86 ? 0 : -1, jump: next() < 0.42 }
    }
    return now
  }
}

export interface Walk {
  finished: boolean
  seconds: number
  falls: number
  bumps: number
  /** The longest she was ever out of play after a fall. */
  longestReturn: number
  acorns: number
  golden: number[]
  /** Where she was when it ended. */
  x: number
  y: number
}

export function walk(sim: Sim, bot: Bot, limit = 400): Walk {
  const result: Walk = { finished: false, seconds: 0, falls: 0, bumps: 0, longestReturn: 0, acorns: 0, golden: [], x: 0, y: 0 }
  let fellAt = -1
  const from = sim.time
  while (sim.time - from < limit && sim.mode !== 'plant') {
    sim.step(bot(sim))
    for (const e of sim.events) {
      if (e.kind === 'splash') {
        result.falls++
        fellAt = sim.time
      } else if (e.kind === 'back') result.longestReturn = Math.max(result.longestReturn, sim.time - fellAt)
      else if (e.kind === 'bump') result.bumps++
      else if (e.kind === 'acorn') result.acorns++
    }
    sim.events.length = 0
  }
  result.finished = sim.mode === 'plant'
  result.seconds = sim.time - from
  result.golden = [...sim.found].sort()
  result.x = Math.round(sim.x)
  result.y = Math.round(sim.y)
  return result
}
