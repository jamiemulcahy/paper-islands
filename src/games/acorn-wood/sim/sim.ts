/** How Hazel moves and what the wood does back. No drawing, no clock, no chance: the same buttons always give the same walk. */
import { topAt, type GiftKind, type Path, type Piece, type Thing } from './trail.ts'

export const STEP = 1 / 120

/** Units are about a hundredth of Hazel's height; seconds. */
export const FEEL = {
  run: 410,
  speedUp: 2600,
  slowDown: 3400,
  /** In the air. */
  steer: 1900,
  drag: 500,
  jump: 890,
  gravity: 1720,
  /** Letting go early makes a smaller jump, but never a tiny one. */
  cutShort: 1.55,
  fall: 820,
  glideFall: 135,
  glideRun: 440,
  slide: 610,
  /** Still jumps this long after running off an edge. */
  late: 0.16,
  /** Remembers a press this long before landing. */
  early: 0.2,
  /** Ledges she simply steps up. */
  stepUp: 50,
  /** In the air, catching an edge this far above her feet pulls her onto it. */
  catchEdge: 78,
  /** Edges are this much wider than they look. */
  kindEdge: 26,
  half: 26,
  tall: 112,
} as const

export interface Buttons {
  dir: number
  jump: boolean
}

export type Mode = 'free' | 'carried' | 'ride' | 'fly' | 'plant'

export type EventKind =
  | 'step' | 'jump' | 'glide' | 'land' | 'acorn' | 'golden' | 'snail' | 'bump' | 'pile' | 'splash' | 'back' | 'hop'
  | 'critter' | 'gift' | 'thanks' | 'open' | 'help' | 'ride' | 'fly' | 'plant' | 'grow' | 'grown' | 'conker' | 'creak' | 'slide' | 'raft' | 'chase'

export interface WoodEvent {
  kind: EventKind
  x: number
  y: number
  /** Which thing, or how hard. */
  n: number
}

/** What a thing is up to. What the numbers mean depends on its kind. */
export interface ThingState {
  /** 0 to begin with. Acorns: 1 taken. Friends: 1 helped. */
  s: number
  /** Seconds in this state. */
  t: number
  x: number
  y: number
  vx: number
}

export interface Conker {
  x: number
  y: number
  vy: number
  to: number
  from: number
  roll: number
  alive: boolean
}

export interface Offset {
  dx: number
  dy: number
  /** Seconds since she was last on it, or on it for. */
  t: number
  s: number
}

/** Seconds for a fall: a splash, a float back, and down. */
export const RESCUE = 1.55
const SINK = 0.28
/** Falls at one place before the wood helps. */
export const HELP_AFTER = 3
/** And after this many she's carried on to the far side. Nowhere can keep her. */
export const OVER_AFTER = 6
const STUN = 0.42
const IMMUNE = 1.5

/** The planting: seconds from arriving. */
export const PLANT = { stop: 0.7, drop: 1.3, pat: 2.1, sprout: 2.9, grow: [2.9, 3.9, 5.0], grown: 6.3, done: 8.2 } as const

export class Sim {
  x: number
  y: number
  vx = 0
  vy = 0
  px: number
  py: number
  facing: 1 | -1 = 1
  mode: Mode = 'free'
  time = 0
  /** Seconds in this mode. */
  modeTime = 0
  grounded = true
  gliding = false
  sliding = false
  stun = 0
  immune = 0
  /** Which piece she's standing on, or -1. */
  on = -1
  carrying: GiftKind | null = null
  /** Kept in her cheeks for planting. In the meadow the hare has it until the end. */
  jumps = 0
  /** Seconds since she last pressed anything. */
  idle = 0
  /** Seconds spent pushing against something. */
  pushing = 0
  events: WoodEvent[] = []
  readonly state: ThingState[]
  readonly offsets: Offset[]
  readonly shown: boolean[]
  readonly falls: number[]
  readonly conkers: Conker[] = []
  /** Which of the three golden acorns have been found on this walk. */
  readonly found = new Set<number>()
  done = false

  private wasJump = false
  private buffer = 0
  private coyote = 0
  private rising = false
  private stride = 0
  private safe = { piece: 0, at: 0 }
  private fell = { x: 0, y: 0 }
  private near: Piece[] = []
  private nearAt = NaN
  private riding = -1
  /** The raft she's on, or has just jumped up from: it carries her along either way. */
  private aboard = -1

  constructor(
    readonly path: Path,
    from = path.start.x,
  ) {
    this.state = path.things.map((t) => ({ s: 0, t: 0, x: t.x, y: t.y, vx: 0 }))
    this.offsets = path.pieces.map(() => ({ dx: 0, dy: 0, t: 0, s: 0 }))
    this.shown = path.pieces.map((p) => p.help === undefined)
    this.falls = path.waters.map(() => 0)
    this.x = from
    this.y = path.start.y
    const spot = this.settleAt(from)
    this.x = spot.x
    this.y = spot.y
    this.px = this.x
    this.py = this.y
    if (this.x > path.start.x + 50) this.skipTo(this.x)
  }

  /** The nearest good place to stand at or before `x`. */
  private settleAt(x: number): { x: number; y: number } {
    let best: Piece | undefined
    for (const p of this.path.pieces) {
      if (!p.safe || p.help !== undefined || p.x0 > x || p.x1 - p.x0 < 300) continue
      if (!best || p.x1 >= Math.min(best.x1, x)) best = p
    }
    best ??= this.path.pieces[0]
    if (!best) return { x, y: 0 }
    const at = Math.min(best.x1 - 80, Math.max(best.x0 + 80, x))
    this.safe = { piece: best.id, at: at - best.x0 }
    this.on = best.id
    return { x: at, y: topAt(best, at) }
  }

  /** Coming back to a half-finished walk: friends behind her are already helped. */
  private skipTo(x: number): void {
    this.path.things.forEach((t, i) => {
      const state = this.state[i]
      if (!state || t.x > x - 60) return
      if (t.kind === 'friend') {
        state.s = 1
        if (t.door !== undefined) this.shown[t.door] = false
      } else if (t.kind === 'gift') {
        state.s = 1
        const waiting = this.path.things.some((f) => f.kind === 'friend' && f.wants === t.what && f.x > x - 60)
        if (waiting) this.carrying = t.what
      } else if (t.kind === 'flight') state.s = 1
    })
  }

  private say(kind: EventKind, x = this.x, y = this.y, n = 0): void {
    this.events.push({ kind, x, y, n })
  }

  /** Where the top of a piece is now, given that it may have moved. */
  top(piece: Piece, x: number): number {
    const o = this.offsets[piece.id]
    return topAt(piece, x - (o?.dx ?? 0)) + (o?.dy ?? 0)
  }

  /** The ground under `x`, never mind platforms. For things that roll or run along it. */
  ground(x: number, near = Infinity): number | null {
    let best: number | null = null
    for (const p of this.path.pieces) {
      if (x < p.x0 || x > p.x1 || p.motion || p.help !== undefined || p.look === 'door' || !this.shown[p.id]) continue
      const y = topAt(p, x)
      if (y < near - 130) continue
      if (best === null || y < best) best = y
    }
    return best
  }

  /** Height of the raft she's on or has just jumped from. */
  deck(): number | null {
    const p = this.mode === 'free' ? this.path.pieces[this.aboard] : undefined
    return p ? this.top(p, p.x0 + 20) : null
  }

  /** Where she'd come down if she fell from here, or null over water. */
  landing(): number | null {
    let best: number | null = null
    for (const p of this.near) {
      const dx = this.offsets[p.id]?.dx ?? 0
      if (!this.there(p) || this.x < p.x0 + dx || this.x > p.x1 + dx) continue
      const y = this.top(p, this.x)
      if (y > this.y - 4 && (best === null || y < best)) best = y
    }
    return best
  }

  private look(): void {
    if (Math.abs(this.x - this.nearAt) < 200) return
    this.nearAt = this.x
    this.near = this.path.pieces.filter((p) => p.x1 + (p.motion?.kind === 'raft' ? 9000 : 400) > this.x - 600 && p.x0 - 400 < this.x + 600)
  }

  private there(p: Piece): boolean {
    if (!this.shown[p.id]) return false
    const o = this.offsets[p.id]
    return !(p.motion?.kind === 'wobble' && o && o.s === 2)
  }

  step(buttons: Buttons): void {
    this.px = this.x
    this.py = this.y
    this.time += STEP
    this.modeTime += STEP
    this.idle = buttons.dir || buttons.jump ? 0 : this.idle + STEP
    this.look()
    this.movePieces()
    if (this.mode === 'free') this.free(buttons)
    else if (this.mode === 'carried') this.carried()
    else if (this.mode === 'ride') this.ride()
    else if (this.mode === 'fly') this.fly(buttons)
    else this.plant()
    this.wasJump = buttons.jump
    this.moveThings()
  }

  private to(mode: Mode): void {
    this.mode = mode
    this.modeTime = 0
    this.gliding = false
    this.sliding = false
    this.pushing = 0
    this.near = []
    this.nearAt = NaN
  }

  private free({ dir, jump }: Buttons): void {
    const piece = this.on >= 0 ? this.path.pieces[this.on] : undefined
    this.stun = Math.max(0, this.stun - STEP)
    this.immune = Math.max(0, this.immune - STEP)
    const able = this.stun <= 0
    const want = able ? dir : 0
    if (want) this.facing = want > 0 ? 1 : -1

    // Along.
    this.sliding = this.grounded && piece?.slick === true
    let target = want * (this.gliding ? FEEL.glideRun : this.aboard >= 0 ? 260 : FEEL.run)
    let rate: number = this.grounded ? (want && Math.sign(want) === Math.sign(this.vx || want) ? FEEL.speedUp : FEEL.slowDown) : want ? FEEL.steer : FEEL.drag
    if (this.sliding) {
      target = FEEL.slide + want * 90
      rate = 1500
      this.facing = 1
    } else if (!this.grounded && want > 0 && this.vx > target) rate = 160 // Keeps the speed of a slide through a jump.
    // Rising leaves hold her a while, so there's time to be lifted.
    if (this.gliding && this.updraft()) target = want * 190
    const wind = this.wind()
    if (wind) target += this.grounded ? wind * 0.62 : wind
    if (!able) rate = 700
    this.vx = toward(this.vx, target, rate * STEP)

    // Up.
    // Held against something in the way counts too: little thumbs forget to let go.
    if (jump && (!this.wasJump || this.pushing > 0.3)) this.buffer = FEEL.early
    else this.buffer = Math.max(0, this.buffer - STEP)
    if (this.grounded) this.coyote = FEEL.late
    else this.coyote = Math.max(0, this.coyote - STEP)
    if (able && this.buffer > 0 && this.coyote > 0) {
      this.vy = -FEEL.jump
      this.leave()
      this.rising = true
      this.buffer = 0
      this.coyote = 0
      this.jumps++
      this.say('jump')
    }

    const slopeSpeed = this.grounded && piece ? (this.top(piece, this.x + 6) - this.top(piece, this.x - 6)) / 12 : 0
    let x = this.x + this.vx * STEP
    x = Math.max(80, x)
    x = this.rails(this.walls(x))

    if (this.grounded) {
      const drop = FEEL.stepUp + Math.abs(this.vx) * STEP * 1.5
      const under = this.support(x, this.y - FEEL.stepUp, this.y + drop)
      if (under) {
        this.y = this.top(under, clampTo(under, x, this.offsets[under.id]?.dx ?? 0))
        this.on = under.id
        this.vy = 0
      } else {
        // Off an edge. Off a ramp she flies on up.
        this.vy = Math.max(-760, Math.min(0, slopeSpeed * this.vx))
        this.leave()
      }
    }
    this.x = x
    if (!this.grounded) this.air(jump)
    if (this.mode !== 'free') return

    // Footsteps.
    if (this.grounded && !this.sliding && Math.abs(this.vx) > 60) {
      this.stride += Math.abs(this.vx) * STEP
      if (this.stride > 92) {
        this.stride = 0
        this.say('step')
      }
    }
    if (this.grounded) {
      const now = this.path.pieces[this.on]
      if (now?.safe) {
        const at = this.x - now.x0
        const long = now.x1 - now.x0
        const edge = Math.min(90, long / 2)
        // On a slide, far enough back for a good run-up.
        const far = Math.min(now.slick ? 560 : 90, long / 2)
        this.safe = { piece: now.id, at: Math.min(long - far, Math.max(edge, at)) }
      } else if (now?.motion?.kind === 'raft') this.safe = { piece: now.id, at: (now.x1 - now.x0) / 2 }
    }
    this.fallen()
    this.touch()
    if (this.mode === 'free' && this.x >= this.path.finish.x && this.grounded) {
      this.to('plant')
      this.vx = 0
      this.carrying = null
      this.say('plant')
    }
  }

  private leave(): void {
    this.grounded = false
    this.on = -1
    this.gliding = false
  }

  private air(jump: boolean): void {
    if (!jump) this.rising = false
    const wasGliding = this.gliding
    // On rising leaves the leaf stays open on the way up, for as long as she holds on.
    const leaves = jump && this.updraft()
    this.gliding = jump && this.stun <= 0 && (this.vy > 0 || (wasGliding && leaves))
    const lift = this.gliding && leaves
    if (lift) this.vy = toward(this.vy, -330, 2600 * STEP)
    else if (this.gliding) {
      if (this.vy > FEEL.glideFall) this.vy = toward(this.vy, FEEL.glideFall, 5200 * STEP)
      else this.vy += FEEL.gravity * 0.5 * STEP
    } else this.vy = Math.min(FEEL.fall, this.vy + FEEL.gravity * (this.vy < 0 && !this.rising ? FEEL.cutShort : 1) * STEP)
    if (this.gliding && !wasGliding) this.say('glide')
    const next = this.y + this.vy * STEP
    if (this.vy >= 0) {
      // Solid ground can also rise up to meet her from the side: a hill, or a small step.
      const under = this.support(this.x, this.y - 6, next) ?? this.support(this.x, this.y - FEEL.stepUp - 12, next, true)
      if (under) {
        const hard = this.vy
        this.y = this.top(under, clampTo(under, this.x, this.offsets[under.id]?.dx ?? 0))
        this.vy = 0
        this.grounded = true
        this.gliding = false
        this.on = under.id
        this.say('land', this.x, this.y, hard)
        const o = this.offsets[under.id]
        if (o && under.look === 'pad') o.t = 0
        return
      }
    } else {
      for (const p of this.near) {
        if (!this.there(p) || p.oneWay || !p.thick || this.x < p.x0 || this.x > p.x1) continue
        const bottom = this.top(p, this.x) + p.thick
        if (this.y - FEEL.tall >= bottom - 8 && next - FEEL.tall < bottom) {
          this.vy = 0
          return
        }
      }
    }
    this.y = next
  }

  /** The highest thing to stand on between two heights. */
  private support(x: number, from: number, to: number, solidOnly = false): Piece | null {
    let best: Piece | null = null
    let height = Infinity
    for (const p of this.near) {
      if (!this.there(p) || (solidOnly && p.oneWay)) continue
      const dx = this.offsets[p.id]?.dx ?? 0
      if (x < p.x0 + dx - FEEL.kindEdge || x > p.x1 + dx + FEEL.kindEdge) continue
      const y = this.top(p, clampTo(p, x, dx))
      if (y >= from && y <= to && y < height) {
        best = p
        height = y
      }
    }
    return best
  }

  private walls(x: number): number {
    const dir = Math.sign(x - this.x)
    let blocked = false
    if (dir) {
      const front = x + dir * FEEL.half
      for (const p of this.near) {
        if (p.oneWay || !this.there(p) || front < p.x0 || front > p.x1) continue
        // Already inside: let her walk out.
        if (this.x + dir * FEEL.half > p.x0 && this.x + dir * FEEL.half < p.x1) continue
        const top = this.top(p, front)
        const rise = this.y - top
        if (rise <= FEEL.stepUp) continue
        if (p.thick && this.y - FEEL.tall > top + p.thick) continue
        if (!this.grounded && rise <= FEEL.catchEdge && this.vy > -300 && p.look !== 'door') {
          this.y = top
          this.vy = 0
          this.grounded = true
          this.gliding = false
          this.on = p.id
          this.say('land', x, top, 100)
          return dir > 0 ? Math.max(x, p.x0) : Math.min(x, p.x1)
        }
        blocked = true
        x = dir > 0 ? p.x0 - FEEL.half : p.x1 + FEEL.half
        this.vx = 0
      }
    }
    this.pushing = blocked && this.grounded ? this.pushing + STEP : 0
    return x
  }

  /** A raft on the move keeps her aboard, unless she takes off on her leaf. */
  private rails(x: number): number {
    const p = this.path.pieces[this.aboard]
    const o = this.offsets[this.aboard]
    if (!p || !o || this.gliding || p.motion?.kind !== 'raft' || p.motion.to - p.x1 - o.dx < 30) return x
    return Math.min(p.x1 + o.dx - 24, Math.max(p.x0 + o.dx + 24, x))
  }

  private wind(): number {
    let push = 0
    this.path.things.forEach((t, i) => {
      if (t.kind !== 'gust' || !this.state[i]?.s) return
      if (this.x > t.x && this.x < t.x + t.width && this.y < t.y + 20 && this.y > t.y - t.height) push += t.push
    })
    return push
  }

  private updraft(): boolean {
    for (const t of this.path.things) {
      if (t.kind === 'updraft' && this.x > t.x - 20 && this.x < t.x + t.width + 20 && this.y < t.y + 40 && this.y > t.y - t.height) return true
    }
    return false
  }

  private fallen(): void {
    const { waters } = this.path
    for (let i = 0; i < waters.length; i++) {
      const w = waters[i]
      // Leaves lie thick under the boughs too.
      const wide = w?.look === 'leaves' ? 700 : 30
      if (!w || this.x < w.x0 - wide || this.x > w.x1 + wide || this.y < w.y) continue
      if (this.grounded) continue
      const falls = (this.falls[i] = (this.falls[i] ?? 0) + 1)
      if (falls === HELP_AFTER) {
        this.path.pieces.forEach((p) => {
          if (p.help === i) this.shown[p.id] = true
        })
        this.say('help', this.x, w.y, i)
      }
      if (falls >= OVER_AFTER) {
        const far = this.path.pieces.find((p) => p.safe && p.help === undefined && p.x0 >= w.x1 - 20 && p.x0 < w.x1 + 40 && p.x1 - p.x0 > 150)
        if (far) this.safe = { piece: far.id, at: 90 }
      }
      this.say('splash', this.x, w.y, w.look === 'leaves' ? 1 : 0)
      this.fell = { x: this.x, y: w.y }
      this.vx = 0
      this.vy = 0
      this.to('carried')
      return
    }
    if (this.y > this.path.bottom + 200) {
      this.say('splash', this.x, this.y, 2)
      this.fell = { x: this.x, y: this.y }
      this.to('carried')
    }
  }

  /** Where she's being taken back to. A raft may have moved on. */
  private home(): { x: number; y: number } {
    const p = this.path.pieces[this.safe.piece]
    if (!p) return this.path.start
    const x = p.x0 + (this.offsets[p.id]?.dx ?? 0) + this.safe.at
    return { x, y: this.top(p, x) }
  }

  private carried(): void {
    const t = this.modeTime
    const home = this.home()
    if (t < SINK) {
      this.x = this.fell.x
      this.y = this.fell.y + 46 * Math.sin((t / SINK) * Math.PI * 0.5)
      return
    }
    const u = Math.min(1, (t - SINK) / (RESCUE - SINK))
    const e = u * u * (3 - 2 * u)
    const over = Math.min(this.fell.y, home.y) - 150
    const [a, b] = [this.fell.y + 46, home.y]
    this.x = this.fell.x + (home.x - this.fell.x) * e
    // Up, over and down.
    this.y = (1 - e) * (1 - e) * a + 2 * (1 - e) * e * (over * 2 - (a + b) / 2) + e * e * b
    this.facing = 1
    if (u < 1) return
    this.x = home.x
    this.y = home.y
    this.grounded = true
    this.on = this.safe.piece
    this.vx = 0
    this.vy = 0
    this.wasJump = true
    this.to('free')
    this.say('back')
  }

  private ride(): void {
    const t = this.path.things[this.riding]
    if (t?.kind !== 'friend' || !t.flight) return this.to('free')
    const total = 5.2
    const u = Math.min(1, this.modeTime / total)
    const e = u * u * (3 - 2 * u) * 0.5 + u * 0.5
    const at = along(t.flight, e)
    this.vx = (at.x - this.x) / STEP
    this.x = at.x
    this.y = at.y
    this.facing = 1
    this.pickUp()
    const state = this.state[this.riding]
    if (state) {
      state.x = at.x
      state.y = at.y
    }
    if (u < 1) return
    if (state) state.s = 2
    this.vx = 200
    this.vy = 0
    this.leave()
    this.to('free')
  }

  private fly({ jump }: Buttons): void {
    const t = this.path.things[this.riding]
    if (t?.kind !== 'flight') return this.to('free')
    const start = Math.min(1, this.modeTime / 0.8)
    this.vx = toward(this.vx, 560 * start + 60, 900 * STEP)
    // Near the end the leaf comes down by itself.
    const left = t.to - this.x
    if (left < 700) {
      const aim = t.landY - 60 - Math.max(0, left - 60) * 0.35
      this.vy = toward(this.vy, Math.max(-260, Math.min(320, (aim - this.y) * 2)), 1400 * STEP)
    } else {
      this.vy = toward(this.vy, jump ? -330 : 250, (jump ? 1500 : 900) * STEP)
      const [high, low] = [t.y - 620, t.y + 330]
      if (this.y < high + 120 && this.vy < 0) this.vy *= 1 - 5 * STEP
      if (this.y < high) this.vy = Math.max(this.vy, 0)
      if (this.y > low - 120 && this.vy > 0) this.vy *= 1 - 7 * STEP
      if (this.y > low) this.vy = Math.min(this.vy, 0)
    }
    this.x += this.vx * STEP
    this.y += this.vy * STEP
    this.facing = 1
    this.stun = Math.max(0, this.stun - STEP)
    this.immune = Math.max(0, this.immune - STEP)
    this.pickUp()
    this.obstacles()
    if (this.mode !== 'fly') return
    if (left <= 0) {
      const state = this.state[this.riding]
      if (state) state.s = 2
      this.leave()
      this.to('free')
      this.vx = 380
    }
  }

  private plant(): void {
    const t = this.modeTime
    const { finish } = this.path
    if (t < PLANT.stop) {
      this.x += (finish.x - this.x) * 0.02
      this.facing = 1
    }
    const passed = (at: number) => t >= at && t - STEP < at
    if (passed(PLANT.drop)) this.say('land', finish.x + 90, finish.y, 60)
    PLANT.grow.forEach((at, i) => passed(at) && this.say('grow', finish.x + 100, finish.y, i))
    if (passed(PLANT.grown)) this.say('grown', finish.x + 100, finish.y)
    if (t >= PLANT.done) this.done = true
  }

  /** Bumped: back a little and up a little. A second, never progress. */
  private bump(from: number, x: number, y: number): void {
    if (this.immune > 0 || this.stun > 0) return
    this.stun = STUN
    this.immune = STUN + IMMUNE
    if (this.mode === 'fly') {
      this.vx = 120
      this.vy = this.y < y ? -300 : 260
    } else {
      this.vx = (this.x < from ? -1 : 1) * 330
      this.vy = -330
      this.leave()
    }
    this.say('bump', x, y)
  }

  private pickUp(): void {
    const middle = this.y - 56
    this.path.things.forEach((t, i) => {
      const state = this.state[i]
      if (!state || state.s) return
      if (t.kind !== 'acorn' && t.kind !== 'golden' && t.kind !== 'gift') return
      const reach = t.kind === 'acorn' ? 74 : 84
      if (Math.abs(t.x - this.x) > reach || Math.abs(t.y - middle) > reach + 14) return
      if (t.kind === 'gift') {
        if (this.carrying) return
        this.carrying = t.what
        this.say('gift', t.x, t.y, i)
      } else if (t.kind === 'golden') {
        this.found.add(t.n)
        this.say('golden', t.x, t.y, t.n)
      } else this.say('acorn', t.x, t.y, i)
      state.s = 1
      state.t = 0
    })
  }

  private obstacles(): void {
    const middle = this.y - 50
    for (const c of this.conkers) {
      if (!c.alive || Math.abs(c.x - this.x) > 58 || Math.abs(c.y - 34 - middle) > 86) continue
      if (this.mode === 'free' && !this.grounded && this.vy > 60 && this.y < c.y - 22) {
        this.vy = -620
        this.rising = true
        c.alive = false
        this.say('conker', c.x, c.y - 30)
      } else this.bump(c.x, c.x, c.y - 30)
    }
    this.path.things.forEach((t, i) => {
      const state = this.state[i]
      if (t.kind === 'snag' && state && Math.abs(t.x - this.x) < 52 && this.y > t.y - 78 && this.y - 100 < t.y) this.bump(t.x, t.x, t.y - 40)
      if (t.kind === 'cone' && state && Math.abs(t.x - this.x) < 74 && Math.abs(state.y - middle) < 96) this.bump(t.x, t.x, state.y)
      if (t.kind !== 'badger' || !state) return
      if (Math.abs(state.x - this.x) > 108 || this.y < state.y - 118 || this.y > state.y + 40) return
      if (!this.grounded && this.vy > 60 && this.y < state.y - 46) {
        this.vy = -640
        this.rising = true
        state.s = 1
        state.t = 0
        this.immune = Math.max(this.immune, 0.5)
        this.say('snail', state.x, state.y - 90, 1)
      } else if (state.s === 0) this.bump(state.x, (state.x + this.x) / 2, state.y - 60)
    })
  }

  private touch(): void {
    this.pickUp()
    this.obstacles()
    this.path.things.forEach((t, i) => {
      const state = this.state[i]
      if (!state || this.mode !== 'free') return
      const dx = this.x - t.x
      switch (t.kind) {
        case 'snail':
          if (Math.abs(dx) < 84 && this.vy > 60 && !this.grounded && this.y > t.y - 92 && this.y < t.y - 20) {
            this.y = t.y - 88
            // Holding on makes a mighty bounce.
            this.vy = this.wasJump ? -1240 : -980
            this.rising = true
            this.gliding = false
            state.s = 1
            state.t = 0
            this.say('snail', t.x, t.y - 80)
          }
          break
        case 'pile':
          if (Math.abs(dx) < (t.big ? 120 : 70) && this.y > t.y - 90 && Math.abs(this.vx) + Math.abs(this.vy) > 120 && state.t > 0.35) {
            state.t = 0
            state.s++
            this.say('pile', this.x, t.y, t.big ? 1 : 0)
          }
          break
        case 'critter': {
          const close = Math.abs(dx) < 170 && Math.abs(this.y - t.y) < 170
          if (close && !state.s) {
            state.s = 1
            state.t = 0
            this.say('critter', t.x, t.y, i)
          } else if (!close && state.s && state.t > 2 && Math.abs(dx) > 320) {
            state.s = 0
            state.t = 0
          }
          break
        }
        case 'friend':
          this.meet(t, i, state, dx)
          break
        case 'flight':
          if (!state.s && Math.abs(dx) < 70 && Math.abs(this.y - t.y) < 120) {
            state.s = 1
            this.riding = i
            this.leave()
            this.to('fly')
            this.say('fly')
          }
          break
        case 'hare':
          if (!state.s && dx > -330) {
            state.s = 1
            state.t = 0
            this.say('chase', state.x, state.y)
          }
          break
      }
    })
  }

  private meet(t: Extract<Thing, { kind: 'friend' }>, i: number, state: ThingState, dx: number): void {
    if (!state.s && Math.abs(dx) < 150 && Math.abs(this.y - t.y) < 150) {
      // Without the thing he needs, a little while together does it: nobody is ever stuck.
      if (this.carrying === t.wants || (t.who !== 'hedgehog' && state.t > 1.6 && this.grounded)) {
        this.carrying = null
        state.s = 1
        state.t = 0
        this.say('thanks', t.x, t.y, i)
      }
    } else if (!state.s) state.t = 0
    if (state.s === 1 && t.door !== undefined && state.t > 0.7 && this.shown[t.door]) {
      this.shown[t.door] = false
      this.say('open', t.x, t.y, i)
    }
    if (state.s === 1 && t.flight && state.t > 0.9 && Math.abs(dx) < 160 && Math.abs(this.y - t.y) < 200) {
      this.riding = i
      this.leave()
      this.to('ride')
      this.say('ride')
    }
  }

  private movePieces(): void {
    for (const p of this.path.pieces) {
      const { motion } = p
      const o = this.offsets[p.id]
      if (!o) continue
      const standing = this.on === p.id && this.mode === 'free'
      if (!motion) {
        if (p.look === 'pad') {
          o.t += STEP
          o.dy = toward(o.dy, standing ? 10 + 12 * Math.exp(-o.t * 5) * Math.cos(o.t * 14) : 0, 120 * STEP)
        }
        continue
      }
      const [wasX, wasY] = [o.dx, o.dy]
      switch (motion.kind) {
        case 'lift': {
          // Hopping about on it doesn't stop it.
          const aboard = standing || (o.dy < -4 && this.mode === 'free' && this.x > p.x0 - 20 && this.x < p.x1 + 20 && this.y < this.top(p, this.x) + 4 && this.y > this.top(p, this.x) - 420)
          o.t = aboard ? 0 : o.t + STEP
          // A soft start, so it feels like a breath of wind.
          if (aboard) o.s = Math.min(1, o.s + STEP * 2.2)
          else if (o.t > 1.1) o.s = Math.max(-1, o.s - STEP * 2.2)
          else o.s = o.dy < -4 ? 0 : o.s
          o.dy = Math.min(0, Math.max(-motion.rise, o.dy - 250 * o.s * STEP))
          if (o.dy === 0 && !standing) o.s = 0
          break
        }
        case 'drift':
          o.t += STEP
          o.dx = motion.reach * Math.sin((o.t / motion.seconds) * Math.PI * 2)
          break
        case 'wobble':
          // s: 0 at rest, 1 sagging, 2 dropped away.
          if (o.s === 0) {
            if (standing) {
              o.s = 1
              o.t = 0
              this.say('creak', p.x0, this.y)
            }
            o.dy = toward(o.dy, 0, 400 * STEP)
          } else if (o.s === 1) {
            o.t += STEP
            o.dy = 10 + o.t * 26
            if (this.firm(p)) {
              o.dy = Math.min(o.dy, 26)
              if (!standing) o.s = 0
            } else if (o.t > 1.15) {
              o.s = 2
              o.t = 0
            }
          } else {
            o.t += STEP
            o.dy = Math.min(900, o.dy + (200 + o.t * 1100) * STEP)
            if (o.t > 1.8) {
              o.s = 0
              o.dy = 0
            }
          }
          break
        case 'raft': {
          // s: 0 moored, 1 off down the stream.
          if (standing && o.s === 0) {
            o.s = 1
            o.t = 0
            this.say('raft')
          }
          const left = motion.to - (p.x1 + o.dx)
          const ashore = !standing && this.mode === 'free' && this.grounded && this.x < p.x0 + o.dx - 60 && this.path.pieces[this.on]?.safe === true
          if (ashore) {
            // She's back on the bank, so it comes back for her.
            o.dx = Math.max(0, o.dx - 900 * STEP)
            if (o.dx === 0) o.s = 0
          } else if (o.s === 1) {
            // It never leaves without her.
            const near = standing || Math.abs(this.x - (p.x0 + o.dx + 150)) < 420
            o.t = near ? o.t + STEP : Math.max(0, o.t - STEP * 2)
            const speed = 345 * Math.min(1, o.t / 1.1) * Math.min(1, Math.max(0.08, left / 200))
            o.dx = Math.min(o.dx + speed * STEP, motion.to - p.x1)
          }
          const middle = p.x0 + o.dx + (p.x1 - p.x0) * 0.62
          const [here, home] = [this.level(middle), this.level(p.x0 + 40)]
          const want = here === null || home === null ? o.dy : here - home
          const was = o.dy
          o.dy = toward(o.dy, want, 620 * STEP)
          if (was < want && o.dy >= want) this.say('splash', middle, (p.tops[0] ?? 0) + o.dy + 20, 3)
          break
        }
      }
      if (motion.kind === 'raft') {
        if (standing) this.aboard = p.id
        else if (this.grounded || this.mode !== 'free') this.aboard = -1
        else if (this.aboard === p.id) this.x += o.dx - wasX
      }
      if (standing) {
        this.x += o.dx - wasX
        this.y += o.dy - wasY
        if (motion.kind === 'wobble' && o.s === 2) this.leave()
      }
    }
  }

  /** Once she's fallen here a few times, the wobbly branches hold. */
  private firm(p: Piece): boolean {
    return this.path.waters.some((w, i) => p.x0 >= w.x0 && p.x1 <= w.x1 && (this.falls[i] ?? 0) >= HELP_AFTER)
  }

  /** Height of the water at `x`. */
  private level(x: number): number | null {
    for (const w of this.path.waters) if (x >= w.x0 && x <= w.x1) return w.y
    return null
  }

  private moveThings(): void {
    const { things } = this.path
    for (let i = 0; i < things.length; i++) {
      const t = things[i]
      const state = this.state[i]
      if (!t || !state) continue
      state.t += STEP
      if (t.kind === 'cone') state.y = t.y + 64 * Math.sin(this.time * 1.5 + t.x)
      else if (t.kind === 'gust') {
        const beat = this.time % 4.4
        state.s = beat < 2.2 ? 1 : 0
      } else if (t.kind === 'badger') {
        // Bounced on, he sits down for a grumble.
        if (state.s === 1 && state.t > 2.2) state.s = 0
        if (state.s === 0 && Math.abs(this.x - state.x) < 1400) {
          state.vx ||= -78
          state.x += state.vx * STEP
          if (state.x < t.from) state.vx = 78
          if (state.x > t.to) state.vx = -78
          state.y = this.ground(state.x, state.y) ?? state.y
        }
      } else if (t.kind === 'conkers') {
        if (this.x > t.x - 1500 && this.x < t.x - 120 && this.mode === 'free') {
          if (state.t > t.every) {
            state.t = 0
            const spare = this.conkers.find((c) => !c.alive)
            const fresh = { x: t.x, y: t.y - 10, vy: 0, to: t.to, from: t.x, roll: 0, alive: true }
            if (spare) Object.assign(spare, fresh)
            else if (this.conkers.length < 8) this.conkers.push(fresh)
          }
        } else state.t = Math.min(state.t, t.every)
      } else if (t.kind === 'hare' && state.s === 1) this.hare(t, state)
    }
    for (const c of this.conkers) {
      if (!c.alive) continue
      c.x -= 215 * STEP
      c.roll -= (215 / 34) * STEP
      const ground = this.ground(c.x, c.y)
      c.vy += 1500 * STEP
      c.y += c.vy * STEP
      if (ground !== null && c.y >= ground) {
        c.vy = c.vy > 260 ? -c.vy * 0.35 : 0
        c.y = ground
      }
      if (c.x < c.to || c.y > this.path.bottom + 200) c.alive = false
    }
  }

  private hare(t: Extract<Thing, { kind: 'hare' }>, state: ThingState): void {
    const lead = state.x - this.x
    // Never far off, never caught.
    const speed = lead < 300 ? Math.max(this.vx + 240, 380) : lead < 520 ? Math.max(this.vx, 120) : 0
    state.vx = toward(state.vx, state.x >= t.to ? 0 : speed, 1500 * STEP)
    state.x = Math.min(t.to, state.x + state.vx * STEP)
    const ground = this.ground(state.x, state.y)
    if (ground !== null) state.y = toward(state.y, ground, 900 * STEP)
  }
}

function toward(value: number, target: number, by: number): number {
  return value < target ? Math.min(target, value + by) : Math.max(target, value - by)
}

function clampTo(p: Piece, x: number, dx: number): number {
  return Math.min(p.x1 + dx, Math.max(p.x0 + dx, x))
}

/** A smooth line through points. */
export function along(points: readonly (readonly [number, number])[], u: number): { x: number; y: number } {
  const at = Math.min(points.length - 1.0001, Math.max(0, u * (points.length - 1)))
  const i = Math.floor(at)
  const t = at - i
  const p = (k: number) => points[Math.min(points.length - 1, Math.max(0, k))] ?? [0, 0]
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
  const spline = (k: 0 | 1) =>
    0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
  return { x: spline(0), y: spline(1) }
}
