/** The flight, with nothing drawn: a dragon, what she passes, and what a puff of flame does to it. The same presses always give the same flight. */
import { CEILING, ground, TONES, type Flight, type Thing } from './flight.ts'

export const STEP = 1 / 120
export const CRUISE = 430
const DASH = 690
/** Her middle, when she's standing. */
export const FOOT = 62
/** Seconds without a press before she settles down to wait. */
const PATIENCE = 3.5
/** The shortest puff, in seconds: even the quickest tap is a proper one. */
const PUFF = 0.34
/** How far in front of her middle her mouth is, and how high. */
export const MOUTH = { x: 92, up: 22 } as const
/** How far a full flame reaches from there. */
export const REACH = 330
export const LOOP = 0.95
/** Panes in the great lantern. */
export const PANES = 12
const PANE = 0.17
/** How long the great lantern waits for her, before Toast sneezes. */
export const PATIENT = 9
/** Where she stands to light it. */
export const STANDS = 400

export interface Held {
  wing: boolean
  flame: boolean
}
export type EventKind = 'go' | 'flap' | 'land' | 'gem' | 'puff' | 'fizzle' | 'light' | 'toast' | 'corn' | 'melt' | 'lift' | 'rocket' | 'dry' | 'fluff' | 'wet' | 'hoop' | 'pane' | 'sneeze' | 'glow' | 'hop'
export interface FlightEvent {
  kind: EventKind
  x: number
  y: number
  /** Which thing, which pane, or for a gem its tone. */
  n: number
}

/** A friend's balloon, once it's up. */
export interface Lift {
  thing: number
  x: number
  px: number
  up: number
  pup: number
}
/** Where each floats, from where she is. */
const BESIDE = [[600, 350], [-290, 310], [800, 250]] as const
/** And at the end, from the great lantern: either side, where nothing hides them. */
const GATHERED = [[320, 250], [-560, 290], [-190, 560]] as const

/** ready: sitting by Pip. home: the great lantern is in sight and she flies herself. fill: gems go in. wait: it wants lighting. lit: glowing. */
export type Mode = 'ready' | 'fly' | 'home' | 'fill' | 'wait' | 'lit'

/** The gems she caught, shared out over the panes. With none at all, it's all plain honey. */
export function panesOf(caught: readonly number[]): number[] {
  const all = caught.reduce((sum, n) => sum + n, 0)
  if (!all) return Array.from({ length: PANES }, () => 0)
  const share = Array.from({ length: TONES }, (_, tone) => ({ tone, exact: ((caught[tone] ?? 0) * PANES) / all, count: 0 }))
  for (const each of share) each.count = Math.floor(each.exact)
  const left = PANES - share.reduce((sum, each) => sum + each.count, 0)
  for (const each of [...share].sort((a, b) => b.exact - b.count - (a.exact - a.count)).slice(0, left)) each.count++
  // Dealt out in turn, so the colours are mixed.
  const panes: number[] = []
  while (panes.length < PANES) for (const each of share) if (each.count-- > 0) panes.push(each.tone)
  return panes
}

export class Sim {
  mode: Mode = 'ready'
  time = 0
  /** Seconds since she last pressed anything. */
  idle = 0
  x: number
  y: number
  px: number
  py: number
  vx = 0
  vy = 0
  grounded = true
  /** 0 to 1: how much flame there is. */
  breath = 0
  /** Seconds of steam instead of flame, after a rain cloud. */
  wet = 0
  /** Seconds of wearing a bit of cloud. */
  fluff = 0
  /** How far through a loop, or null. */
  loop: number | null = null
  /** Seconds since this mode began. */
  since = 0
  readonly caught: number[] = Array.from({ length: TONES }, () => 0)
  /** When each thing was caught, lit or gone through: -1 if it hasn't been. */
  readonly touched: number[]
  readonly lifts: Lift[] = []
  panes: number[] = []
  /** How many are in so far. */
  filled = 0
  events: FlightEvent[] = []
  /** Gems gone by in a row. After a few, they're easier to catch: never shown. */
  private missed = 0
  private holding: Held = { wing: false, flame: false }
  private flapped = 0
  /** What's left of a puff begun with a tap. */
  private puffing = 0
  private hopping = 0

  constructor(readonly flight: Flight) {
    this.x = this.px = flight.start
    this.y = this.py = ground(flight, flight.start) - FOOT
    this.touched = flight.things.map(() => -1)
  }

  get done(): boolean {
    return this.mode === 'lit' && this.since > 3.4
  }
  /** Her middle above the ground. */
  get up(): number {
    return ground(this.flight, this.x) - this.y
  }
  /** Up to the pads being any use. */
  get steering(): boolean {
    return this.mode === 'ready' || this.mode === 'fly'
  }
  /** How near a gem has to be. */
  get grasp(): number {
    return 92 + 12 * Math.min(6, Math.max(0, this.missed - 3))
  }

  private say(kind: EventKind, x = this.x, y = this.y, n = 0): void {
    this.events.push({ kind, x, y, n })
  }
  private enter(mode: Mode): void {
    this.mode = mode
    this.since = 0
  }

  step(held: Held): void {
    this.time += STEP
    this.since += STEP
    this.px = this.x
    this.py = this.y
    const pressed = { wing: held.wing && !this.holding.wing, flame: held.flame && !this.holding.flame }
    this.holding = { ...held }
    this.idle = held.wing || held.flame ? 0 : this.idle + STEP
    this.wet = Math.max(0, this.wet - STEP)
    this.fluff = Math.max(0, this.fluff - STEP)
    this.breathe(held.flame && this.mode !== 'home' && this.mode !== 'fill' && this.mode !== 'lit', pressed.flame)
    if (this.mode === 'ready' && (held.wing || held.flame)) {
      this.enter('fly')
      this.say('go')
      this.vy = -330
      this.grounded = false
    }
    if (this.mode === 'fly') this.fly(held)
    else if (this.mode !== 'ready') this.atHome(pressed)
    this.pass()
    this.carry()
  }

  private breathe(on: boolean, fresh: boolean): void {
    if (fresh && on) {
      this.puffing = PUFF
      this.say(this.wet > 0 ? 'fizzle' : 'puff', this.x + MOUTH.x, this.y - MOUTH.up)
    }
    this.puffing = Math.max(0, this.puffing - STEP)
    const full = (on || this.puffing > 0) && !this.wet
    this.breath += ((full ? 1 : 0) - this.breath) * (1 - Math.exp(-STEP * (full ? 14 : 9)))
    if (this.breath < 0.01) this.breath = 0
  }

  private fly(held: Held): void {
    if (this.loop !== null) {
      this.loop += STEP / LOOP
      if (this.loop >= 1) this.loop = null
    }
    const going = this.idle < PATIENCE
    const want = this.loop !== null ? DASH : going ? CRUISE : 0
    this.vx += (want - this.vx) * (1 - Math.exp(-STEP * (going ? 2.6 : 1.8)))
    if (!going && this.vx < 6) this.vx = 0
    this.x += this.vx * STEP
    this.steer(held.wing)
    if (this.x > this.flight.finish - 1150) this.enter('home')
  }

  /** Up while the wing is held, softly down when it isn't. */
  private steer(wing: boolean): void {
    const level = this.loop !== null
    // Slower towards the top, and eased back from past it, so there's no edge to hit.
    const room = Math.min(1, Math.max(-0.5, (CEILING - this.up) / 130))
    const want = level ? 0 : wing ? -430 * room : 290
    this.vy += (want - this.vy) * (1 - Math.exp(-STEP * (wing ? 6 : 4.2)))
    this.y += this.vy * STEP
    if (wing && !this.grounded && this.time - this.flapped > 0.36) {
      this.flapped = this.time
      this.say('flap')
    }
    const floor = ground(this.flight, this.x) - FOOT
    if (this.y >= floor) {
      if (!this.grounded) this.say('land', this.x, floor + FOOT, this.vy)
      this.y = floor
      this.vy = 0
      this.grounded = true
    } else if (this.grounded && !wing) this.y = floor
    else this.grounded = false
  }

  private atHome(pressed: Held): void {
    const { flight } = this
    const stand = flight.finish - STANDS
    this.loop = null
    // Slowing as she comes in, and down on to her feet.
    this.vx = Math.min(CRUISE, Math.max(0, (stand - this.x) * 1.7))
    this.x += this.vx * STEP
    const floor = ground(flight, this.x) - FOOT
    this.hopping = Math.max(0, this.hopping - STEP / 0.45)
    if (this.mode === 'home') {
      const glide = floor - Math.max(0, stand - 60 - this.x) * 0.3
      this.y += (glide - this.y) * (1 - Math.exp(-STEP * 3.4))
      this.vy = (this.y - this.py) / STEP
      const down = floor - this.y < 3
      if (down && !this.grounded) this.say('land', this.x, floor + FOOT, 200)
      this.grounded = down
      if (stand - this.x < 14 && down) {
        this.vx = 0
        this.panes = panesOf(this.caught)
        this.enter('fill')
      }
      return
    }
    this.vx = this.vy = 0
    this.y = floor - Math.sin(this.hopping * Math.PI) * 46
    this.grounded = this.hopping === 0
    if (this.mode === 'fill') {
      const due = Math.min(PANES, Math.floor((this.since - 0.35) / PANE))
      while (this.filled < due) this.say('pane', flight.finish, 0, this.filled++)
      if (this.filled === PANES && this.since > 0.7 + PANE * PANES) this.enter('wait')
    } else if (this.mode === 'wait') {
      if (pressed.wing && !this.hopping) {
        this.hopping = 1
        this.say('hop')
      }
      if (this.since > PATIENT && !this.breath) {
        this.say('sneeze', this.x + MOUTH.x, this.y - MOUTH.up)
        this.breath = 1
        this.wet = 0
        this.glow()
      } else if (this.breath > 0.6) this.glow()
    } else if (this.since > 1 && this.since < 1 + STEP * 1.5) this.hopping = 1
  }
  private glow(): void {
    this.enter('lit')
    this.say('glow', this.flight.finish, 0)
  }

  /** Everything near enough to matter. */
  private pass(): void {
    const { things } = this.flight
    const { x, up, grasp } = this
    for (let i = 0; i < things.length; i++) {
      const t = things[i]
      if (!t || (this.touched[i] ?? -1) >= 0) continue
      const ahead = t.x - x
      if (ahead < -260) continue
      if (ahead > 700) break
      if (t.kind === 'gem') {
        if (Math.hypot(ahead - 20, t.up - up) < grasp) this.take(i, t.tone, t)
        else if (ahead < -200 && ahead > -200 - this.vx * STEP * 1.01) this.missed++
      } else if (t.kind === 'hoop') {
        if (Math.abs(ahead) < 30 && Math.abs(t.up - up) < 125 && this.mode === 'fly') {
          this.touch(i, 'hoop', t)
          this.loop = 0
        }
      } else if (t.kind === 'cloud' && Math.abs(ahead) < 105 && Math.abs(t.up - up) < 95) {
        this.touch(i, t.rain ? 'wet' : 'fluff', t)
        if (t.rain) {
          this.wet = 1.7
          this.breath = 0
        } else this.fluff = 5
      } else if (this.breath > 0.35 && this.scorches(t)) this.warm(i, t)
    }
  }
  private touch(i: number, kind: EventKind, t: Thing): void {
    this.touched[i] = this.time
    this.say(kind, t.x, ground(this.flight, t.x) - t.up, i)
  }
  private take(i: number, tone: number, t: Thing): void {
    this.touched[i] = this.time
    this.caught[tone] = (this.caught[tone] ?? 0) + 1
    this.missed = 0
    this.say('gem', t.x, ground(this.flight, t.x) - t.up, tone)
  }

  /** The flame spreads as it goes, and is far more generous than it looks. */
  private scorches(t: Thing): boolean {
    const ahead = t.x - this.x - MOUTH.x
    if (ahead < -70 || ahead > REACH * this.breath) return false
    return Math.abs(t.up - this.up - MOUTH.up) < 150 + Math.max(0, ahead) * 0.3
  }
  private warm(i: number, t: Thing): void {
    switch (t.kind) {
      case 'lantern': return this.touch(i, 'light', t)
      case 'mallow': return this.touch(i, 'toast', t)
      case 'corn': return this.touch(i, 'corn', t)
      case 'rocket': return this.touch(i, 'rocket', t)
      case 'cloud': return t.rain ? this.touch(i, 'dry', t) : undefined
      case 'ice':
        this.touch(i, 'melt', t)
        this.caught[t.tone] = (this.caught[t.tone] ?? 0) + 3
        return
      case 'balloon':
        this.touch(i, 'lift', t)
        this.lifts.push({ thing: i, x: t.x, px: t.x, up: 0, pup: 0 })
        return
      case 'gem': case 'hoop': return
    }
  }

  /** Balloons catch her up and keep her company the rest of the way. */
  private carry(): void {
    this.lifts.forEach((lift, i) => {
      const flying = this.mode === 'fly'
      const [dx, up] = (flying ? BESIDE : GATHERED)[i % 3] ?? [0, 300]
      lift.px = lift.x
      lift.pup = lift.up
      // Aimed a little ahead of her, so they aren't left trailing.
      const to = flying ? this.x + dx + this.vx * 0.55 : this.flight.finish + dx
      const age = this.time - (this.touched[lift.thing] ?? 0)
      const pull = 1 - Math.exp(-STEP * Math.min(1.5, age * 0.6))
      lift.x += (to - lift.x) * pull
      lift.up += (up + Math.sin(this.time * 0.9 + i * 2) * 14 - lift.up) * (1 - Math.exp(-STEP * 0.9))
    })
  }
}
