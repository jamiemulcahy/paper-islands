/** The race, with nothing drawn: her car, three friends, and what happens on the road. The same presses always give the same race. */
import { BLOCK, ground, MIDDLE, PUSHED, rampUp, springUp, TOP, type ThingOf, type Track } from './track.ts'

export const STEP = 1 / 120
const FASTEST = 800
/** How far short of a landing a press still counts as a hop. */
const EARLY = 0.16
const LATE = 0.12
/** The last stretch, where friends stop waiting about and it's a real race. */
export const LAST = 3600

export interface Held {
  go: boolean
  hop: boolean
}

export type EventKind =
  | 'go' | 'putt' | 'hop' | 'flip' | 'flipped' | 'land' | 'splash' | 'burst' | 'boing' | 'pinwheel' | 'pop'
  | 'critter' | 'wash' | 'toot' | 'nap' | 'wake' | 'finish' | 'arrive' | 'cheer'
/** `n` is the thing's number, or how hard, or which car: 0 is hers, 1 to 3 her friends'. */
export interface RaceEvent {
  kind: EventKind
  x: number
  y: number
  n: number
}

export interface Car {
  x: number
  y: number
  /** Where it was a step ago, for drawing in between. */
  px: number
  py: number
  vx: number
  vy: number
  grounded: boolean
  /** Lean of the whole car, in radians. */
  lean: number
  /** How far through a somersault, 0 to 1. Null when the right way up. */
  flip: number | null
  flipTime: number
  /** Seconds of push left. */
  push: number
  wet: boolean
}

export type FriendName = 'hare' | 'tortoise' | 'duck'
export interface Friend extends Car {
  name: FriendName
  asleep: boolean
  /** Hare has had his nap. */
  rested: boolean
  over: boolean
}

/** Where each likes to be, ahead of her or behind, and where they line up and park. */
const WAYS: Record<FriendName, { by: number; sway: number; start: number; park: number }> = {
  hare: { by: 330, sway: 130, start: 440, park: 1330 },
  tortoise: { by: -230, sway: 90, start: 225, park: 590 },
  duck: { by: 110, sway: 210, start: -225, park: 1090 },
}
export const FRIENDS: readonly FriendName[] = ['hare', 'tortoise', 'duck']
const PARK = 840

const car = (x: number, y: number): Car => ({ x, y, px: x, py: y, vx: 0, vy: 0, grounded: true, lean: 0, flip: null, flipTime: 1, push: 0, wet: false })
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export class Sim {
  time = 0
  mode: 'ready' | 'race' | 'finish' = 'ready'
  /** Seconds since she crossed the line. */
  over = 0
  done = false
  readonly her: Car
  readonly friends: Friend[]
  readonly events: RaceEvent[] = []
  /** When each thing was last touched, or -1. */
  readonly touched: number[]
  /** Who crossed the line, in order. 0 is her. */
  readonly order: number[] = []
  /** How grubby her car is, 0 to 1. */
  dirt = 0
  /** Seconds since she last pressed anything. */
  idle = 0
  hops = 0
  flips = 0
  private held: Held = { go: false, hop: false }
  private early = 0
  private late = 0
  private putt = 0
  private cheered = 0
  private readonly ramps: ThingOf<'ramp'>[]
  private readonly puddles: ThingOf<'puddle'>[]

  constructor(
    readonly track: Track,
    /** 0 to 3: how briskly friends drive the last stretch. */
    readonly pace = 0,
  ) {
    this.ramps = track.things.filter((t) => t.kind === 'ramp')
    this.puddles = track.things.filter((t) => t.kind === 'puddle')
    this.touched = track.things.map(() => -1)
    this.her = car(track.start, ground(track, track.start))
    this.friends = FRIENDS.map((name) => {
      const x = track.start + WAYS[name].start
      return { ...car(x, ground(track, x)), name, asleep: false, rested: false, over: false }
    })
  }

  /** The top of the road, ramps and all. */
  surface(x: number): number {
    const y = ground(this.track, x)
    for (const r of this.ramps) if (x >= r.x && x < r.x + r.long) return y - r.high * Math.pow((x - r.x) / r.long, 1.35)
    return y
  }

  private tilt = (x: number) => Math.atan((this.surface(x + 34) - this.surface(x - 34)) / 68)
  puddleAt = (x: number) => this.puddles.find((p) => x > p.x && x < p.x + p.long)

  /** Seconds until this car comes down. */
  landing(c: Car): number {
    let [x, y, vy, t] = [c.x, c.y, c.vy, 0]
    for (; t < 4; t += 1 / 30) {
      vy += this.track.gravity / 30
      x += c.vx / 30
      y += vy / 30
      if (y >= this.surface(x)) break
    }
    return t
  }

  private say(kind: EventKind, x: number, y: number, n = 0): void {
    this.events.push({ kind, x, y, n })
  }

  /** Toots a horn: hers is 0. A sleeping friend wakes. */
  toot(n: number): void {
    const who = n ? this.friends[n - 1] : this.her
    if (!who) return
    this.say('toot', who.x, who.y, n)
    this.friends.forEach((f) => {
      if (f.asleep && Math.abs(f.x - who.x) < 700) this.wake(f)
    })
  }

  private wake(f: Friend): void {
    f.asleep = false
    this.say('wake', f.x, f.y, 1)
  }

  step(held: Held): void {
    const dt = STEP
    this.time += dt
    const pressed = held.hop && !this.held.hop
    const starting = this.mode === 'ready' && (held.go || held.hop)
    this.held = { ...held }
    this.idle = held.go || held.hop ? 0 : this.idle + dt
    if (starting) {
      this.mode = 'race'
      this.say('go', this.her.x, this.her.y)
    }
    if (this.mode !== 'ready') {
      this.drive(held, pressed && !starting, dt)
      if (this.mode === 'race') this.meet()
      this.friends.forEach((f, i) => this.friend(f, i + 1, dt))
    }
    if (this.mode === 'finish') this.finishing(dt)
  }

  // --- Her car --------------------------------------------------------------------------------------------------

  private drive(held: Held, pressed: boolean, dt: number): void {
    const { her } = this
    // Holding hop keeps her going too, so one thumb is enough.
    const going = held.go || held.hop
    if (this.mode === 'finish') this.park(her, this.track.finish + PARK, dt)
    else {
      her.push = Math.max(0, her.push - dt)
      const puddle = her.grounded && this.puddleAt(her.x) !== undefined
      const top = puddle ? TOP * 0.62 : her.push > 0 ? PUSHED : TOP
      if (going || her.push > 0) {
        if (her.vx < top) her.vx = Math.min(top, her.vx + (her.push > 0 ? 900 : 480) * dt)
        else if (her.grounded) her.vx = Math.max(top, her.vx - (puddle ? 700 : 150) * dt)
      } else if (her.grounded) her.vx = Math.max(0, her.vx - (puddle ? 420 : 210) * dt)
      if (her.grounded && her.vx > 0) {
        her.vx += Math.sin(this.tilt(her.x)) * 560 * dt
        // However steep the hill, the pad always gets her up it.
        her.vx = clamp(her.vx, going ? Math.min(300, her.vx + 480 * dt) : 0, FASTEST)
      }
      this.early = pressed ? EARLY : Math.max(0, this.early - dt)
      this.late = her.grounded ? LATE : Math.max(0, this.late - dt)
      if (this.early > 0 && this.late > 0) {
        this.early = this.late = 0
        her.vy = Math.min(her.grounded ? 0 : her.vy, 0) - this.track.hop
        her.grounded = false
        this.hops++
        this.say('hop', her.x, her.y)
      } else if (pressed && !her.grounded && her.flip === null) {
        const left = this.landing(her)
        if (left > 0.3) {
          this.early = 0
          this.tumble(her, left)
          this.flips++
          this.say('flip', her.x, her.y)
        }
      }
    }
    const wet = her.wet
    this.move(her, 0, dt)
    if (her.wet && (!wet || Math.floor(this.time * 7) !== Math.floor((this.time - dt) * 7)) && her.vx > 90) {
      this.say('splash', her.x, her.y, wet ? 0 : 1)
      if (this.track.id === 'beach') this.dirt = 0
      else if (!wet) this.dirt = Math.min(1, this.dirt + 0.34)
    }
    if (her.grounded) {
      this.putt += her.vx * dt
      if (this.putt > 150) {
        this.putt = 0
        this.say('putt', her.x, her.y)
      }
    }
  }

  /** Over she goes, timed to be the right way up before she lands. */
  private tumble(c: Car, left: number): void {
    c.flip = 0
    c.flipTime = clamp(left * 0.86, 0.28, 0.95)
  }

  /** Moves any car along the road and through the air. */
  private move(c: Car, n: number, dt: number): void {
    c.px = c.x
    c.py = c.y
    const from = this.surface(c.x)
    c.x += c.vx * dt
    const road = this.surface(c.x)
    if (c.grounded) {
      const along = (road - from) / dt
      // Going over a brow or off a ramp faster than she could fall, she flies. A gentle brow holds her down.
      const drop = along - c.vy
      if (road - c.y > 26 || (drop > this.track.gravity * 2.4 * dt && c.vy < -150)) {
        c.grounded = false
        const ramp = this.ramps.find((r) => c.x >= r.x + r.long && c.x - c.vx * dt < r.x + r.long)
        if (ramp && c.vx > 150) {
          c.vy = -rampUp(this.track.gravity, ramp.high)
          c.push = Math.max(c.push, 0.9)
          if (n === 0) this.say('boing', c.x, c.y, 1)
        }
        c.y += c.vy * dt
      } else {
        c.vy = along
        c.y = road
      }
    } else {
      c.vy += this.track.gravity * dt
      c.y += c.vy * dt
      if (c.y >= road) {
        const hard = c.vy
        c.y = road
        c.grounded = true
        c.vy = 0
        if (n === 0) {
          this.say('land', c.x, c.y, hard)
          if (c.flip !== null) {
            // A somersault always ends well, and lands with a little zoom.
            c.push = Math.max(c.push, 0.7)
            this.say('flipped', c.x, c.y)
          }
        }
        c.flip = null
      }
    }
    if (c.flip !== null) {
      c.flip += dt / c.flipTime
      if (c.flip >= 1) {
        c.flip = null
        if (n === 0) {
          c.push = Math.max(c.push, 0.7)
          this.say('flipped', c.x, c.y)
        }
      }
    }
    const lean = c.grounded ? this.tilt(c.x) : clamp(Math.atan2(c.vy, 900) * 0.5, -0.4, 0.34)
    c.lean += (lean - c.lean) * (1 - Math.exp(-dt * (c.grounded ? 22 : 5)))
    c.wet = c.grounded && this.puddleAt(c.x) !== undefined
  }

  /** Everything along the road that answers to her. */
  private meet(): void {
    const { her, track } = this
    track.things.forEach((t, i) => {
      const dx = her.x - t.x
      if (dx < -200 || dx > 420 || (this.touched[i] ?? -1) >= 0) return
      const above = ground(track, t.x) - her.y
      const touch = () => (this.touched[i] = this.time)
      switch (t.kind) {
        case 'block':
          if (Math.abs(dx) < BLOCK.half + 60 && above < BLOCK.high - 14) {
            touch()
            her.vx = Math.max(her.vx * 0.66, 200)
            if (track.id === 'beach') this.dirt = Math.min(1, this.dirt + 0.25)
            this.say('burst', t.x, her.y, i)
          }
          break
        case 'pinwheel':
          if (dx > -40) {
            touch()
            her.push = 1.5
            this.say('pinwheel', t.x, her.y, i)
          }
          break
        case 'pop':
          if (Math.abs(dx) < 105 && Math.abs(above + MIDDLE - t.up) < 100) {
            touch()
            this.say('pop', t.x, ground(track, t.x) - t.up, i)
          }
          break
        case 'critter':
          if (dx > -170) {
            touch()
            this.say('critter', t.x, ground(track, t.x), i)
          }
          break
        case 'wash':
          if (dx > -20) {
            touch()
            this.dirt = 0
            this.say('wash', t.x, her.y, i)
          }
          break
      }
    })
    for (const t of track.things) {
      if (t.kind !== 'spring') continue
      const dx = her.x - t.x
      if (Math.abs(dx) < 62 && ground(track, t.x) - her.y < 46 && her.vy > -100) {
        this.touched[track.things.indexOf(t)] = this.time
        this.bounce(her)
        her.vx = Math.max(her.vx, 380)
        this.say('boing', t.x, her.y)
      }
    }
    if (her.x >= track.finish) {
      this.order.push(0)
      this.mode = 'finish'
      this.say('finish', her.x, her.y, this.order.length)
    }
  }

  private bounce(c: Car): void {
    c.vy = -springUp(this.track.gravity)
    c.grounded = false
    c.flip = null
  }

  // --- Her friends ----------------------------------------------------------------------------------------------

  private friend(f: Friend, n: number, dt: number): void {
    const { her, track } = this
    const ways = WAYS[f.name]
    const gap = f.x - her.x
    if (f.over && this.mode === 'finish') {
      this.park(f, track.finish + ways.park, dt)
      this.move(f, n, dt)
      return
    }
    // Always company: near enough to see, quicker if she's flown ahead, waiting if she has stopped for a look.
    let want = clamp(her.vx + (ways.by + Math.sin(this.time * 0.35 + n * 2.1) * ways.sway - gap) * 0.8, 0, gap < -500 ? 900 : 650)
    if (this.mode === 'finish') want = 700
    else if (f.x > track.finish - LAST) want = gap > 520 ? 0 : gap < -620 ? 640 : TOP * (0.84 + this.pace * 0.03)
    if (f.name === 'hare' && !f.rested) {
      // Off he dashes, so sure of himself that he stops for a nap. She drives by on tiptoe, or wakes him with her horn.
      if (f.x > track.nap - 2400 && her.x < track.nap) want = Math.max(want, Math.min(780, 160 + (track.nap - f.x) * 2.4))
      if (f.x >= track.nap - 12) {
        f.rested = f.asleep = true
        this.say('nap', f.x, f.y, 1)
      }
    }
    if (f.asleep) {
      want = 0
      if (her.x > f.x + 620) this.wake(f)
    }
    if (f.grounded) f.vx += clamp(want - f.vx, -900 * dt, (f.asleep ? 0 : 520) * dt)
    if (f.asleep) f.vx = 0
    if (f.grounded && f.vx > 160) {
      for (const [i, t] of track.things.entries()) {
        const ahead = t.x - f.x
        if (ahead < -60 || ahead > 190) continue
        if (t.kind === 'block' && ahead > 90 && (this.touched[i] ?? -1) < 0) {
          f.vy = -track.hop
          f.grounded = false
        } else if (t.kind === 'spring' && Math.abs(ahead) < 40) {
          this.bounce(f)
          this.tumble(f, this.landing(f))
        }
      }
    }
    const flew = !f.grounded
    this.move(f, n, dt)
    // Off a ramp, they like to show off.
    if (!flew && !f.grounded && f.flip === null) {
      const left = this.landing(f)
      if (left > 0.75) this.tumble(f, left)
    }
    if (!f.over && f.x >= track.finish) {
      f.over = true
      this.order.push(n)
      this.say('arrive', f.x, f.y, n)
    }
  }

  /** Rolls up to a place and stops there. */
  private park(c: Car, spot: number, dt: number): void {
    const left = spot - c.x
    if (left < 3) c.vx = 0
    else if (c.grounded) c.vx = Math.min(Math.max(c.vx, 60) + 700 * dt, Math.sqrt(2 * 520 * left), 660)
  }

  private finishing(dt: number): void {
    this.over += dt
    const cars = [this.her, ...this.friends]
    if (this.cheered === 0) {
      if ((cars.every((c) => c.vx === 0 && c.grounded) && this.order.length === cars.length && this.over > 1.6) || this.over > 9) {
        this.cheered = this.over
        this.say('cheer', this.her.x, this.her.y)
      }
    } else if (this.over > this.cheered + 1.9) this.done = true
  }

  /** Seconds since everyone was parked and cheering began, or -1. */
  get cheering(): number {
    return this.cheered ? this.over - this.cheered : -1
  }
}
