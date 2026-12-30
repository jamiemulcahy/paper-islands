/** What a track is made of: a line of hills, and things along it. Units are about a millimetre on her iPad. */

export const TRACK_IDS = ['farm', 'beach', 'cakes', 'moon'] as const
export type TrackId = (typeof TRACK_IDS)[number]

export type Critter = 'hen' | 'cow' | 'pig' | 'crab' | 'seal' | 'mouse' | 'bee' | 'moonling' | 'moonpup'

export type Thing =
  /** Mud, sea or chocolate across the road. It slows her a little and gets everywhere. */
  | { kind: 'puddle'; x: number; long: number }
  /** Something soft that bursts when it's driven through. */
  | { kind: 'block'; x: number }
  /** Something bouncy. */
  | { kind: 'spring'; x: number; pops: number }
  /** A pinwheel: its breeze gives her a push. */
  | { kind: 'pinwheel'; x: number }
  /** Something to pop in the air, this far above the road. */
  | { kind: 'pop'; x: number; up: number }
  | { kind: 'ramp'; x: number; long: number; high: number; pops: number }
  | { kind: 'critter'; x: number; who: Critter }
  /** Nothing to see: the best place to hop, with things to pop on the way over. */
  | { kind: 'hop'; x: number; pops: number }
  /** A curtain of sponges that wipes her car clean. */
  | { kind: 'wash'; x: number }

export type ThingOf<K extends Thing['kind']> = Extract<Thing, { kind: K }>

export interface Track {
  id: TrackId
  /** Height of the road every STEP_X units. Down is positive. */
  heights: readonly number[]
  things: readonly Thing[]
  start: number
  finish: number
  /** Where Hare stops for a nap. */
  nap: number
  gravity: number
  hop: number
}

/** Her speed on the flat with the pad held, in units a second, and with a push. */
export const TOP = 500
export const PUSHED = 700
/** How fast a car leaves a spring, or a ramp this high. Where things fall slowly, it takes less. */
const light = (gravity: number) => Math.sqrt(Math.min(1, gravity / 1300))
export const springUp = (gravity: number) => 1050 * light(gravity)
export const rampUp = (gravity: number, high: number) => (560 + high * 2) * light(gravity)
/** The middle of a car is this far above its wheels. */
export const MIDDLE = 62

/** Between two known heights. */
export const STEP_X = 20
/** A block is about this tall and this wide. */
export const BLOCK = { high: 84, half: 52 } as const
/** Where the road goes on past the finish, for parking. */
const RUN_OUT = 2600

export function ground(track: Track, x: number): number {
  const { heights } = track
  const at = Math.min(heights.length - 1.001, Math.max(0, x / STEP_X))
  const i = Math.floor(at)
  const [a, b] = [heights[i] ?? 0, heights[i + 1] ?? 0]
  return a + (b - a) * (at - i)
}

/** Down is positive, as a gradient. */
export const slope = (track: Track, x: number) => (ground(track, x + 26) - ground(track, x - 26)) / 52

/** Something at a distance along a stretch of road. */
export type Placed = { [K in Thing['kind']]: Omit<ThingOf<K>, 'x'> & { at: number } }[Thing['kind']]

/** Lays a track from left to right, a stretch at a time. Every stretch begins and ends level, so any can follow any. */
export class Road {
  private heights: number[] = [0]
  private things: Thing[] = []
  private y = 0
  private x = 0

  /** `rise` is how far up it goes. */
  go(long: number, rise = 0, things: readonly Placed[] = []): this {
    return this.shape(long, (t) => -rise * (0.5 - Math.cos(t * Math.PI) / 2), things)
  }

  /** Rolling bumps, ending where they began. */
  bumps(count: number, high: number, wide: number, things: readonly Placed[] = []): this {
    return this.shape(count * wide, (t) => -high * (0.5 - Math.cos(t * count * Math.PI * 2) / 2), things)
  }

  private shape(length: number, height: (t: number) => number, things: readonly Placed[]): this {
    const steps = Math.round(length / STEP_X)
    for (const { at, ...thing } of things) this.things.push({ ...thing, x: this.x + at } as Thing)
    for (let i = 1; i <= steps; i++) this.heights.push(this.y + height(i / steps))
    this.y += height(1)
    this.x += steps * STEP_X
    return this
  }

  get length(): number {
    return this.x
  }

  done(id: TrackId, how: { nap: number; gravity?: number; hop?: number }): Track {
    const finish = this.x
    this.go(RUN_OUT)
    const { gravity = 1750, hop = 730 } = how
    const pops = this.things.flatMap((t) => {
      if (t.kind === 'spring') return arc(t.x, 0, springUp(gravity), TOP, gravity, t.pops)
      if (t.kind === 'ramp') return arc(t.x + t.long, t.high, rampUp(gravity, t.high), PUSHED - 30, gravity, t.pops)
      if (t.kind === 'hop') return arc(t.x, 0, hop, TOP, gravity, t.pops)
      return []
    })
    return { id, heights: this.heights, things: [...this.things, ...pops].sort((a, b) => a.x - b.x), start: 700, finish, nap: how.nap, gravity, hop }
  }
}

/** Things to pop, strung along the curve a car really flies. */
function arc(x: number, from: number, up: number, speed: number, gravity: number, count: number): Thing[] {
  const long = (up + Math.sqrt(up * up + 2 * gravity * from)) / gravity
  return Array.from({ length: count }, (_, i) => {
    const t = (long * (i + 1)) / (count + 1)
    return { kind: 'pop', x: Math.round(x + speed * t), up: Math.round(from + MIDDLE + 16 + up * t - (gravity * t * t) / 2) }
  })
}

/** A row of them just above the road, to drive through. */
export const row = (at: number, count: number, gap = 120, up = 78): Placed[] => Array.from({ length: count }, (_, i) => ({ kind: 'pop', at: at + i * gap, up }))
