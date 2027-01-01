import { clamp } from '../core/geometry.ts'
import { prefersReducedMotion } from '../core/motion.ts'

/** How hard the boat is drawn to where it's going. */
const BRISK = 5.4
const GENTLE = 2.6
/** Islands a second. Quick enough to get anywhere, slow enough to see what goes by. */
const TOP_SPEED = 3.4
const STEP = 1 / 120

/**
 * Where the ring of islands should come to rest after a swipe. `from` is where it was when she touched it, and
 * `speed` how fast it was going when she let go, in islands a second. Any real swipe moves on by at least one.
 */
export function restAfter(from: number, turn: number, speed: number): number {
  const carried = Math.round(turn + clamp(speed * 0.3, -4, 4))
  const moved = turn - from
  return carried === from && Math.abs(moved) > 0.07 ? from + Math.sign(moved) : carried
}

/**
 * How far round the bay the boat has sailed, counted in islands. It is drawn to `goal` like something on a soft
 * spring, so it can change its mind halfway without a jolt. It knows nothing of the screen: whatever moves, watches.
 */
export class Voyage {
  turn: number
  goal: number
  /** Which way it's going, or 0 when it's at rest. */
  heading: -1 | 0 | 1 = 0
  /** How fast things are going by, smoothed: what the boat leans with. */
  drive = 0
  private speed = 0
  private pull = BRISK
  private held = false
  private frame = 0
  private last = 0
  private before: number
  private readonly watchers = new Set<() => void>()
  private readonly listeners = new Set<() => void>()

  constructor(start: number) {
    this.turn = this.goal = this.before = start
  }

  /** Called on every frame that anything moves. */
  watch = (moved: () => void) => {
    this.watchers.add(moved)
    return () => void this.watchers.delete(moved)
  }
  /** Called when `goal` or `heading` changes, which is not often. */
  subscribe = (changed: () => void) => {
    this.listeners.add(changed)
    return () => void this.listeners.delete(changed)
  }
  getGoal = () => this.goal
  getHeading = () => this.heading

  sailTo(goal: number, { gentle = false, speed = this.speed } = {}): void {
    this.held = false
    this.pull = gentle ? GENTLE : BRISK
    this.goal = goal
    if (prefersReducedMotion()) {
      this.turn = goal
      this.speed = 0
    } else this.speed = clamp(speed, -TOP_SPEED, TOP_SPEED)
    this.head(goal - this.turn)
    this.listeners.forEach((changed) => changed())
    this.run()
  }

  /** It follows her finger. */
  drag(turn: number): void {
    const by = turn - this.turn
    this.held = true
    this.turn = turn
    this.speed = 0
    if (Math.abs(by) > 0.004 && this.head(by)) this.listeners.forEach((changed) => changed())
    this.run()
  }

  /** Moves on by `seconds`. True once it has arrived. */
  advance(seconds: number): boolean {
    for (let left = Math.min(0.05, seconds); left > 1e-6 && !this.held; left -= STEP) {
      const dt = Math.min(STEP, left)
      this.speed += (this.pull * this.pull * (this.goal - this.turn) - 2 * this.pull * this.speed) * dt
      this.speed = clamp(this.speed, -TOP_SPEED, TOP_SPEED)
      this.turn += this.speed * dt
    }
    if (this.held || Math.abs(this.goal - this.turn) > 0.002 || Math.abs(this.speed) > 0.02) return false
    this.turn = this.goal
    this.speed = 0
    return true
  }

  stop(): void {
    window.cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private head(by: number): boolean {
    const was = this.heading
    this.heading = by > 0.002 ? 1 : by < -0.002 ? -1 : 0
    return was !== this.heading
  }

  private run(): void {
    this.watchers.forEach((moved) => moved())
    if (this.frame) return
    this.last = performance.now()
    this.before = this.turn
    const tick = (now: number) => {
      const seconds = Math.max(0.001, (now - this.last) / 1000)
      this.last = now
      const arrived = this.advance(seconds)
      this.drive += ((this.turn - this.before) / seconds - this.drive) * Math.min(1, seconds * 9)
      this.before = this.turn
      if (arrived && this.head(0)) this.listeners.forEach((changed) => changed())
      const done = arrived && Math.abs(this.drive) < 0.03
      if (done) this.drive = 0
      this.watchers.forEach((moved) => moved())
      this.frame = done ? 0 : window.requestAnimationFrame(tick)
    }
    this.frame = window.requestAnimationFrame(tick)
  }
}
