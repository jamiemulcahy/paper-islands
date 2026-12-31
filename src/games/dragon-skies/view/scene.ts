/** Draws the flight. One canvas: ready-made bitmaps for everything but the ground, which is a few long strips of paper cut afresh each frame. */
import { disc, random, scallop } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, light, paint, type Art } from '../../../art/sheets.ts'
import { Atlas, letGo, makeCanvas } from '../../../core/bitmaps.ts'
import { clamp, type Point } from '../../../core/index.ts'
import { bodyArt, flameArt, fluffArt, legArt, steamArt, wingArt, type Coat, type Mood } from '../art/dragon.ts'
import { besides, FAR, farArt, MIDDLE, middleArt, PLACES, skyArt, type Place } from '../art/places.ts'
import {
  balloonArt, barsArt, bloomArt, cloudArt, cornArt, crookArt, FRIEND, friendArt, gemArt, gladCloudArt, hoopArt, iceArt, lanternArt, mallowArt, nestArt, paneArt, paneAt, pipArt, popcornArt, rainbowArt,
  rocketArt, shardArt, stickArt, towerArt, type Friend,
} from '../art/toys.ts'
import { ground, TONES, type Flight } from '../sim/flight.ts'
import { FOOT, MOUTH, type FlightEvent, type Held, type Sim } from '../sim/sim.ts'
import { PAD_NAMES, padArt, padLayout, type PadLayout, type PadName } from './pads.ts'

/** The view is always about this big, whatever its shape. */
const AREA = 1290 * 968
const NARROWEST = 940

export interface Size {
  w: number
  h: number
  density: number
}
interface View {
  density: number
  /** Canvas pixels for each unit. */
  scale: number
  w: number
  h: number
}
function fitView({ w, h, density }: Size): View {
  const scale = Math.min(Math.sqrt((w * h) / AREA), w / NARROWEST) * density
  return { density, scale, w: (w * density) / scale, h: (h * density) / scale }
}

interface Speck {
  sprite: string
  x: number
  y: number
  vx: number
  vy: number
  turn: number
  spin: number
  life: number
  age: number
  size: number
  weight: number
}
/** The most sparks and popcorn in the air at once. */
const SPECKS = 70
/** How far apart the points of the ground are. */
const STEP_X = 40
const FRIENDS: readonly Friend[] = ['mouse', 'penguin', 'owl']
const MOODS = ['fly', 'blow', 'happy'] as const satisfies readonly Mood[]
/** Anyone standing on the ground is drawn this big. */
const FRIEND_SIZE = 1.25
/** The great halo is painted small and shown large: it's only a soft pool. */
const BEAM = 3
const DEGREE = Math.PI / 180

interface Standing {
  sprite: string
  x: number
  dy: number
  size: number
}
interface Laid {
  turn?: number
  sx?: number
  sy?: number
  alpha?: number
}

export class Scene {
  view: View
  pads: PadLayout
  /** Milliseconds spent drawing the last frame. */
  cost = 0
  /** A pad to draw her eye to. */
  glow: PadName | null = null
  readonly camera = { x: 0, y: 0 }
  private readonly ctx: CanvasRenderingContext2D
  private readonly c: Place
  private readonly who: Friend
  private atlas = new Atlas()
  private sky = makeCanvas(1, 1)[0]
  private far = makeCanvas(1, 1)[0]
  private middle = makeCanvas(1, 1)[0]
  private readonly rim: Standing[] = []
  private readonly back: Standing[] = []
  private readonly front: Standing[] = []
  /** Which lantern, balloon or rocket each thing is, so neighbours differ. */
  private readonly turnOf: number[] = []
  private specks: Speck[] = []
  /** When each thing was last touched with a finger. */
  private readonly nudged = new Map<number, number>()
  /** Rain clouds she has warmed. One she only flew through gets no rainbow. */
  private readonly warmed = new Set<number>()
  private clock = 0
  private beat = 0
  private lean = 0
  private spread = 0
  private squash = 0
  private stride = 0
  /** Seconds left of looking delighted. */
  private joy = 0
  private started = false

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly flight: Flight,
    private readonly coat: Coat,
    private readonly still: boolean,
    size: Size,
  ) {
    // Opaque: the browser needn't blend it with what's behind.
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('no canvas')
    this.ctx = ctx
    this.c = PLACES[flight.id]
    this.who = FRIEND[flight.id]
    this.view = fitView(size)
    this.pads = padLayout(size.w, size.h)
    this.plant()
    this.build()
  }

  /** Decides what grows where. The same every time, so she gets to know the way. */
  private plant(): void {
    const { flight } = this
    const next = random(flight.finish)
    const { back, front } = besides(flight.id)
    const counts = new Map<string, number>()
    for (const t of flight.things) {
      const n = counts.get(t.kind) ?? 0
      counts.set(t.kind, n + 1)
      this.turnOf.push(n)
    }
    const standing = flight.things.filter((t) => t.kind !== 'gem' && t.kind !== 'cloud' && t.kind !== 'hoop' && t.up < 170)
    const busy = (x: number) => standing.some((t) => Math.abs(t.x - x) < 200) || Math.abs(flight.start - x) < 330 || Math.abs(flight.finish - x) < 420
    const end = flight.finish + 1600
    let last = -1
    for (let x = -700; x < end; x += 260 + next() * 330) {
      let i = Math.floor(next() * back.length)
      if (i === last) i = (i + 1) % back.length
      last = i
      if (!busy(x)) this.back.push({ sprite: `back${i}`, x, dy: -16 - next() * 14, size: 0.9 + next() * 0.3 })
    }
    for (let x = -700; x < end; x += 120 + next() * 210) this.front.push({ sprite: `front${Math.floor(next() * front.length)}`, x, dy: 96 + next() * 70, size: 0.95 + next() * 0.45 })
    // Up in the stars the ground is cloud, so its edge is puffy.
    if (flight.id === 'stars') for (let x = -700; x < end; x += 120 + next() * 60) this.rim.push({ sprite: 'rim', x, dy: -8 - next() * 10, size: 0.8 + next() * 0.4 })
  }

  resize(size: Size): void {
    this.view = fitView(size)
    this.pads = padLayout(size.w, size.h)
    this.started = false
    this.canvas.width = 0
    this.build(size)
  }

  /** Draws every bitmap afresh: at the start, on turning the iPad, and after being away, when it may have thrown them out. */
  build(size?: Size): void {
    const { view, flight, canvas } = this
    canvas.width = Math.round(size ? size.w * size.density : view.w * view.scale)
    canvas.height = Math.round(size ? size.h * size.density : view.h * view.scale)
    const band = (old: HTMLCanvasElement, art: Art, w: number, h: number, scale: number, foot: number) => {
      letGo(old)
      const [next, ctx] = makeCanvas(w * scale, h * scale)
      ctx.setTransform(next.width / w, 0, 0, next.height / h, 0, foot * scale)
      paint(ctx, art)
      return next
    }
    // The distance is hazy, so it's kept smaller than it's shown.
    this.sky = band(this.sky, skyArt(flight.id, view.w, view.h), view.w, view.h, view.scale * 0.6, 0)
    this.far = band(this.far, farArt(flight.id), FAR.width, FAR.height, view.scale * 0.7, FAR.height)
    this.middle = band(this.middle, middleArt(flight.id), MIDDLE.width, MIDDLE.height, view.scale * 0.8, MIDDLE.height)
    this.sprites()
  }

  private sprites(): void {
    const { scale, density } = this.view
    const { id, things } = this.flight
    this.atlas.dispose()
    this.atlas = new Atlas()
    const add = (name: string, make: () => Art, size = scale) => {
      if (!this.atlas.has(name)) this.atlas.add(name, make(), size)
    }
    const { coat, who } = this
    for (const mood of MOODS) add(`body-${mood}`, () => bodyArt(coat, mood))
    add('leg', () => legArt(coat))
    add('wing', () => wingArt(coat, false))
    add('wing-far', () => wingArt(coat, true))
    for (let i = 0; i < 3; i++) add(`flame${i}`, () => flameArt(i))
    add('steam', steamArt)
    add('fluff', fluffArt)
    add('under', () => [flat('M-104 0Q-104 -13 0 -14Q104 -13 104 0Q104 13 0 14Q-104 13 -104 0Z', shade.shadow, 0.18)])
    const { back, front } = besides(id)
    back.forEach((art, i) => add(`back${i}`, () => art))
    front.forEach((art, i) => add(`front${i}`, () => art))
    if (this.rim.length) add('rim', () => [flat(scallop(0, 0, 110, 40, 8, 5), this.c.edge)])
    for (let i = 0; i < TONES; i++) {
      add(`gem${i}`, () => gemArt(i))
      for (const on of [false, true]) add(`pane${i}-${Number(on)}`, () => paneArt(i, on))
    }
    const has = new Set(things.map((t) => t.kind))
    for (let i = 0; i < 3; i++) {
      add(`lantern${i}-1`, () => lanternArt(i, true))
      if (has.has('lantern')) add(`lantern${i}-0`, () => lanternArt(i, false))
      if (has.has('rocket')) {
        add(`rocket${i}`, () => rocketArt(i))
        add(`bloom${i}`, () => bloomArt(i))
      }
    }
    if (has.has('lantern')) add('crook', crookArt)
    for (const up of [false, true]) {
      if (has.has('mallow')) {
        add(`friend${Number(up)}`, () => friendArt(who, up), scale * FRIEND_SIZE)
        add(`mallow${Number(up)}`, () => mallowArt(up))
      }
      if (has.has('corn')) add(`corn${Number(up)}`, () => cornArt(up))
      for (let i = 0; i < 3 && has.has('balloon'); i++) add(`balloon${i}-${Number(up)}`, () => balloonArt(i, FRIENDS[i] ?? who, up))
      add(`pip${Number(up)}`, () => pipArt(up))
      if (has.has('hoop')) add(`hoop${Number(up)}`, () => hoopArt(up))
      if (has.has('cloud')) add(`cloud${Number(up)}`, () => cloudArt(up))
    }
    if (has.has('mallow')) add('stick', stickArt)
    if (has.has('ice')) add('ice', iceArt)
    if (has.has('cloud')) {
      add('cloud-glad', gladCloudArt)
      add('rainbow', rainbowArt)
    }
    for (let i = 0; i < 3; i++) {
      if (has.has('corn')) add(`pop${i}`, () => popcornArt(i))
      if (has.has('ice')) add(`shard${i}`, () => shardArt(i))
    }
    add('nest', nestArt)
    add('tower', towerArt)
    add('bars', barsArt)
    // Paler than lamplight, which goes grey over a blue sky.
    add('beam', () => [{ ...light(0, 0, 520, 1.5), fill: mix('honey', 'snow', 0.4) }], scale / BEAM)
    add('puff', () => [flat(scallop(0, 0, 14, 12, 6, 3), palette.snow, 0.75)])
    add('drop', () => [flat('M0 -13Q11 2 7 9Q0 16 -7 9Q-11 2 0 -13Z', mix('haze', 'dusk', 0.3))])
    add('spark', () => [flat('M0 -14Q2 -2 14 0Q2 2 0 14Q-2 2 -14 0Q-2 -2 0 -14Z', mix('honey', 'snow', 0.4))])
    const pad = (this.pads.r / 100) * density
    for (const name of PAD_NAMES) {
      this.atlas.add(`pad-${name}`, padArt(name, false), pad)
      this.atlas.add(`pad-${name}-on`, padArt(name, true), pad)
    }
    this.atlas.add('pad-glow', [flat(disc(0, 0, 124, 3, 0.01), palette.honey, 0.8)], pad)
    this.atlas.bake()
  }

  /** Bytes of bitmap held, all told. */
  get memory(): number {
    return [this.canvas, this.sky, this.far, this.middle].reduce((sum, c) => sum + c.width * c.height * 4, 0) + this.atlas.size
  }

  dispose(): void {
    this.atlas.dispose()
    for (const canvas of [this.sky, this.far, this.middle, this.canvas]) letGo(canvas)
  }

  // --- What happens ---------------------------------------------------------------------------------------------

  private puff(sprite: string, count: number, x: number, y: number, how: { spread?: number; up?: number; across?: number; size?: number; weight?: number; life?: number } = {}): void {
    const { spread = 60, up = 160, across = 0, size = 1, weight = 400, life = 0.7 } = how
    const r = Math.random
    const several = sprite === 'pop' || sprite === 'shard'
    for (let i = 0; i < count; i++) {
      if (this.specks.length >= SPECKS) this.specks.shift()
      this.specks.push({
        sprite: several ? `${sprite}${i % 3}` : sprite,
        x: x + (r() - 0.5) * spread, y: y + (r() - 0.5) * spread * 0.6, vx: across + (r() - 0.5) * spread * 4, vy: -up * (0.5 + r() * 0.8),
        turn: sprite === 'steam' ? 0 : r() * 6, spin: sprite === 'steam' ? 0 : (r() - 0.5) * 8, life: life * (0.7 + r() * 0.6), age: 0, size: size * (0.7 + r() * 0.6), weight,
      })
    }
  }

  react({ kind, x, y, n }: FlightEvent, sim: Sim): void {
    const across = sim.vx
    const cheer = (seconds: number) => (this.joy = Math.max(this.joy, seconds))
    switch (kind) {
      case 'go': this.squash = -0.2; this.puff('puff', 9, x - 30, y + FOOT, { across: -60, up: 60, spread: 90, size: 1.3 }); break
      case 'land': this.squash = 0.2; this.puff('puff', 5, x, y, { spread: 100, up: 50, across: across * 0.4, life: 0.45 }); break
      case 'hop': this.squash = -0.16; break
      case 'gem': this.puff('spark', 4, x, y, { spread: 40, up: 90, across: across * 0.5, size: 0.8, life: 0.45, weight: 100 }); break
      case 'fizzle': this.puff('steam', 4, x + 20, y, { spread: 26, up: 90, across: across + 90, weight: -120, life: 0.9 }); break
      case 'light': this.puff('spark', 6, x, y, { spread: 70, up: 120, weight: 90 }); break
      case 'toast': this.puff('spark', 5, x - 80, y, { spread: 50, up: 130, weight: 120 }); cheer(1); break
      case 'corn': this.puff('pop', 22, x, y, { spread: 110, up: 480, across: across * 0.35, size: 1.4, weight: 900, life: 1.2 }); cheer(1.1); break
      case 'melt': this.puff('shard', 12, x, y, { spread: 110, up: 260, size: 1.2, weight: 800, life: 0.8 }); this.puff('drop', 8, x, y, { spread: 90, up: 200, weight: 900 }); break
      case 'lift': cheer(1.4); this.puff('puff', 8, x, y + 60, { spread: 130, up: 90 }); break
      case 'rocket': this.puff('puff', 8, x, y + 70, { spread: 60, up: 40, size: 1.2 }); break
      case 'dry': this.warmed.add(n); this.puff('steam', 6, x, y, { spread: 160, up: 100, size: 1.3, weight: -60, life: 1 }); cheer(1); break
      case 'fluff': this.puff('puff', 16, x, y, { spread: 160, up: 120, across: across * 0.4, size: 1.7, weight: 60, life: 0.9 }); break
      case 'wet': this.puff('drop', 14, x, y + 20, { spread: 130, up: 200, across: across * 0.5, size: 1.1, weight: 900, life: 0.8 }); break
      case 'hoop': this.puff('spark', 14, x, y, { spread: 180, up: 160, across: across * 0.4, size: 1.2, weight: 60, life: 0.9 }); cheer(1.5); break
      case 'sneeze': this.squash = 0.26; break
      case 'glow': cheer(9); break
      case 'flap': case 'puff': case 'pane': break
    }
  }

  /** A finger on something in the picture, in CSS pixels: it gives a wobble. Says what it was: a thing's number, or 'toast'. */
  touch(x: number, y: number, sim: Sim): number | 'toast' | null {
    const k = this.view.density / this.view.scale
    const [px, py] = [this.camera.x + x * k, this.camera.y + y * k]
    if (Math.abs(sim.x - px) < 130 && Math.abs(sim.y - 20 - py) < 110) {
      this.squash = -0.2
      this.joy = Math.max(this.joy, 0.8)
      return 'toast'
    }
    const { things } = this.flight
    for (let i = 0; i < things.length; i++) {
      const t = things[i]
      if (!t || Math.abs(t.x - px) > 100) continue
      const done = (sim.touched[i] ?? -1) >= 0
      if (t.kind === 'gem' && done) continue
      if (Math.abs(ground(this.flight, t.x) - t.up - py) > 110) continue
      this.nudged.set(i, this.clock)
      this.puff('spark', 4, px, py, { spread: 40, up: 90, size: 0.8, life: 0.5, weight: 100 })
      return i
    }
    return null
  }
  private wobble(i: number): number {
    const since = this.clock - (this.nudged.get(i) ?? -9)
    return since < 1 ? Math.sin(since * 20) * 0.22 * (1 - since) : 0
  }

  // --- The camera -----------------------------------------------------------------------------------------------

  private follow(sim: Sim, x: number, y: number, dt: number): void {
    const { w, h } = this.view
    const { camera, flight } = this
    const ease = (rate: number) => (this.started ? 1 - Math.exp(-rate * dt) : 1)
    const home = !sim.steering
    // Home, she and the great lantern share the middle of the picture, clear of the two choices below.
    const wantX = home ? Math.min(flight.finish - 150 - w / 2, x + 480 - w * 0.5) : x - w * (0.3 - (sim.loop !== null ? 0.04 : 0))
    const land = (ground(flight, x) + ground(flight, x + 300) + ground(flight, x + 600)) / 3
    const high = Math.max(0, ground(flight, x) - y - 440)
    const wantY = land - h * (home ? 0.665 : 0.755) - high * 0.8
    camera.x += (wantX - camera.x) * ease(home ? 3 : 7)
    camera.y += (wantY - camera.y) * ease(home ? 1.6 : 3.4)
    this.started = true
  }

  // --- Drawing --------------------------------------------------------------------------------------------------

  private put(name: string, x: number, y: number, { turn = 0, sx = 1, sy = 1, alpha = 1 }: Laid = {}): void {
    const sprite = this.atlas.get(name)
    if (!sprite || alpha <= 0.01) return
    const { ctx, canvas } = this
    const { scale } = this.view
    const [px, py] = [(x - this.camera.x) * scale, (y - this.camera.y) * scale]
    const reach = Math.max(sprite.w, sprite.h, -sprite.ox, -sprite.oy) * Math.max(1, Math.abs(sx), Math.abs(sy))
    if (px < -reach || px > canvas.width + reach || py < -reach || py > canvas.height + reach) return
    if (turn) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      ctx.setTransform(c * sx, s * sx, -s * sy, c * sy, px, py)
    } else ctx.setTransform(sx, 0, 0, sy, px, py)
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.drawImage(sprite.page, sprite.sx, sprite.sy, sprite.w, sprite.h, sprite.ox, sprite.oy, sprite.w, sprite.h)
    ctx.globalAlpha = 1
  }

  /** One frame. `between` is how far the clock is from the last step to the next, 0 to 1. */
  draw(sim: Sim, between: number, dt: number, held: Held, padsShown: number): void {
    const began = performance.now()
    this.clock += dt
    this.joy = Math.max(0, this.joy - dt)
    const { ctx, view, camera, canvas, c, flight } = this
    const her: Point = { x: sim.px + (sim.x - sim.px) * between, y: sim.py + (sim.y - sim.py) * between }
    this.follow(sim, her.x, her.y, dt)
    // Whole pixels, so nothing shimmers.
    const exact = { x: camera.x, y: camera.y }
    camera.x = Math.round(camera.x * view.scale) / view.scale
    camera.y = Math.round(camera.y * view.scale) / view.scale
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.drawImage(this.sky, 0, 0, canvas.width, canvas.height)
    this.distance()

    const [left, right] = [camera.x - 260, camera.x + view.w + 260]
    const row = (list: readonly Standing[]) => {
      for (const s of list) if (s.x > left && s.x < right) this.put(s.sprite, s.x, ground(flight, s.x) + s.dy, { sx: s.size, sy: s.size })
    }
    this.behind(sim, left, right)
    row(this.rim)
    this.strip(-22, shade.shadow, 0.08)
    this.strip(-16, c.edge)
    this.strip(2, c.land)
    row(this.back)
    this.ends(sim)
    this.along(sim, left, right)
    this.gems(sim, her, left, right)
    this.toast(sim, her, held, dt)
    this.infront(sim, left, right)
    this.strip(66, shade.shadow, 0.1)
    this.strip(72, c.near)
    this.strip(170, shade.shadow, 0.08)
    this.strip(176, c.deep)
    row(this.front)
    this.air(dt)
    this.drawPads(held, padsShown)
    camera.x = exact.x
    camera.y = exact.y
    this.cost = performance.now() - began
  }

  private distance(): void {
    const { ctx, view, camera, canvas, c } = this
    const { scale } = view
    const [W, H] = [canvas.width, canvas.height]
    const band = (image: HTMLCanvasElement, size: { width: number; height: number }, slow: number, foot: number, under: string) => {
      const [w, h] = [Math.round(size.width * scale), Math.round(size.height * scale)]
      const y = Math.round(foot * scale - h)
      const k = image.width / w
      for (let x = -Math.round((((camera.x * slow * scale) % w) + w) % w); x < W; x += w) {
        // Only the part on screen is copied.
        const from = Math.max(0, -x)
        const wide = Math.min(w - from, W - Math.max(0, x))
        if (wide > 0) ctx.drawImage(image, from * k, 0, Math.min(image.width - from * k, wide * k), image.height, Math.max(0, x), y, wide, h)
      }
      if (y + h - 1 < H) {
        ctx.fillStyle = under
        ctx.fillRect(0, y + h - 1, W, H - y - h + 1)
      }
    }
    // With less motion asked for, the two bands move as one, and slowly.
    const [a, b] = this.still ? [0.08, 0.08] : [0.08, 0.24]
    const foot = -camera.y / view.h // Where the ground is, as a part of the picture.
    band(this.far, FAR, a, view.h * (foot * 0.3 + 0.43), c.underFar)
    band(this.middle, MIDDLE, b, view.h * (foot * 0.6 + 0.27), c.underMiddle)
  }

  /** Canvas units become the flight's own. */
  private inWorld(): CanvasRenderingContext2D {
    const { ctx, camera } = this
    const { scale } = this.view
    ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale)
    return ctx
  }

  /** Paper that follows the ground, from `top` below it right off the picture. */
  private strip(top: number, colour: string, alpha = 1): void {
    const ctx = this.inWorld()
    const { camera, flight, view } = this
    const [from, to] = [Math.floor(camera.x / STEP_X) - 1, Math.ceil((camera.x + view.w) / STEP_X) + 1]
    ctx.globalAlpha = alpha
    ctx.fillStyle = colour
    ctx.beginPath()
    // Nearer strips have swells of their own.
    for (let i = from; i <= to; i++) ctx.lineTo(i * STEP_X, ground(flight, i * STEP_X) + top + (top > 40 ? Math.sin(i * 0.17 + top) * 11 : 0))
    ctx.lineTo(to * STEP_X, camera.y + view.h + 40)
    ctx.lineTo(from * STEP_X, camera.y + view.h + 40)
    ctx.closePath()
    ctx.fill()
    ctx.globalAlpha = 1
  }

  /** Up in the sky, further off than she is. */
  private behind(sim: Sim, left: number, right: number): void {
    const { flight, clock } = this
    flight.things.forEach((t, i) => {
      const when = sim.touched[i] ?? -1
      if (t.x < left || t.x > right || when < 0) return
      const age = sim.time - when
      const y = ground(flight, t.x) - t.up
      if (t.kind === 'cloud' && t.rain && age > 0) {
        const grow = this.still ? 1 : clamp(age * 2.4, 0, 1)
        if (this.warmed.has(i)) this.put('rainbow', t.x, y + 20, { sx: grow, sy: grow, alpha: grow })
      } else if (t.kind === 'rocket' && age > 0.85) {
        const open = clamp((age - 0.85) * 2.2, 0, 1)
        const size = (this.still ? 1 : 1 - (1 - open) ** 3) * 1.15
        this.put(`bloom${(this.turnOf[i] ?? 0) % 3}`, t.x, ground(flight, t.x) - 500 + (age - 0.85) * 9, { sx: size, sy: size, alpha: Math.min(open * 2, clamp((6.5 - age) * 0.8, 0, 1)), turn: (this.turnOf[i] ?? 0) * 0.3 })
      }
    })
    sim.lifts.forEach((lift) => {
      const n = (this.turnOf[lift.thing] ?? 0) % 3
      const age = sim.time - (sim.touched[lift.thing] ?? 0)
      const full = this.still ? 1 : clamp(age * 1.5, 0.35, 1)
      this.put(`balloon${n}-1`, lift.x, ground(flight, lift.x) - 14 - lift.up, { sx: (0.7 + full * 0.3) * 0.86, sy: full * 0.86, turn: this.still ? 0 : Math.sin(clock * 0.8 + n * 2) * 0.035 + this.wobble(lift.thing) * 0.4 })
    })
    if (sim.mode === 'lit') {
      // Every lantern for miles goes up.
      for (let i = 0; i < 9; i++) {
        const age = sim.since - 0.5 - ((i * 5) % 9) * 0.22
        if (age <= 0) continue
        const size = 0.52 + (i % 3) * 0.12
        this.put(`lantern${i % 3}-1`, flight.finish - 620 + i * 122 + Math.sin(age * 0.7 + i) * 12, -60 - Math.min(1, age / 9) * (400 + (i % 4) * 90) - ((i * 7) % 5) * 26, { sx: size, sy: size, alpha: clamp(age * 1.6, 0, 1) })
      }
    }
  }
  /** Pip and the nest at one end, the great lantern at the other. */
  private ends(sim: Sim): void {
    const { flight } = this
    const { start, finish } = flight
    if (start > this.camera.x - 500) {
      const off = sim.mode !== 'ready'
      const hop = off && sim.since < 1.2 ? Math.abs(Math.sin(sim.since * 5.2)) * 26 : 0
      this.put(`pip${Number(off)}`, start + 250, ground(flight, start) + 26 - hop, { sx: 1.05, sy: 1.05 })
    }
    if (finish > this.camera.x + this.view.w + 700) return
    const y = ground(flight, finish) + 16
    const lit = sim.mode === 'lit' ? clamp(sim.since * 1.6, 0, 1) : 0
    if (lit) this.put('beam', finish, y - 240, { sx: BEAM * 1.35, sy: BEAM * 1.35, alpha: lit })
    this.put('tower', finish, y)
    for (let i = 0; i < sim.filled; i++) {
      const [px, py] = paneAt(i)
      const tone = sim.panes[i] ?? 0
      const pane = (on: 0 | 1, alpha: number) => this.put(`pane${tone}-${on}`, finish + px, y + py, { alpha })
      if (lit < 1) pane(0, 1)
      pane(1, clamp(sim.mode === 'lit' ? sim.since * 2.4 - i * 0.1 : 0, 0, 1))
    }
    this.put('bars', finish, y)
    // The next few gems, on their way across.
    if (sim.mode !== 'fill') return
    for (let i = sim.filled; i < Math.min(sim.panes.length, sim.filled + 3); i++) {
      const t = clamp((sim.since - 0.35 - (i + 1) * 0.17) / 0.4 + 1, 0, 1)
      if (t <= 0) continue
      const [px, py] = paneAt(i)
      const [x0, y0] = [sim.x + 50, sim.y]
      const size = 0.9 - t * 0.28
      this.put(`gem${sim.panes[i] ?? 0}`, x0 + (finish + px - x0) * t, y0 + (y + py - y0) * t - Math.sin(t * Math.PI) * 130, { sx: size, sy: size, turn: this.still ? 0 : (1 - t) * 3 })
    }
  }

  /** Everything she can light, toast or go through. */
  private along(sim: Sim, left: number, right: number): void {
    const { flight, clock, still } = this
    flight.things.forEach((t, i) => {
      if (t.kind === 'gem' || t.x < left || t.x > right) return
      const when = sim.touched[i] ?? -1
      const age = when < 0 ? -1 : sim.time - when
      const foot = ground(flight, t.x)
      const y = foot - t.up
      const n = this.turnOf[i] ?? 0
      const nudge = this.wobble(i)
      const sway = still ? 0 : Math.sin(clock * 1.3 + t.x * 0.01)
      switch (t.kind) {
        case 'lantern': {
          const lit = Number(age >= 0)
          const kick = age >= 0 && age < 1.4 && !still ? Math.sin(age * 9) * 0.24 * (1 - age / 1.4) : 0
          if (t.adrift) {
            // Lit, it's lighter than air.
            const rise = age < 0 ? 0 : still ? 0 : (age * age * 14) / (1 + age * 0.2)
            this.put(`lantern${n % 3}-${lit}`, t.x + sway * 6, y + sway * 6 - rise, { turn: sway * 0.05 + nudge })
            break
          }
          const ctx = this.inWorld()
          ctx.strokeStyle = shade.woodDark
          ctx.lineWidth = 9
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(t.x + 58, y + 2)
          ctx.lineTo(t.x + 58, foot + 8)
          ctx.stroke()
          this.put('crook', t.x, y)
          this.put(`lantern${n % 3}-${lit}`, t.x, y, { turn: sway * 0.03 + kick + nudge })
          break
        }
        case 'mallow': {
          const glad = age >= 0
          const hop = glad && age < 1.8 ? Math.abs(Math.sin(age * 6)) * 28 * (1 - age / 1.8) : 0
          const base = foot + 12
          this.put(`friend${Number(glad)}`, t.x, base - hop, { turn: nudge * 0.6 })
          if (age < 1.1) {
            this.put('stick', t.x - 44, base - 66 - hop)
            this.put(`mallow${Number(glad)}`, t.x - 73, base - 98 - hop, { sx: 1.1, sy: 1.1 })
          }
          break
        }
        case 'corn': {
          const pop = age >= 0 && age < 0.6 ? Math.sin(age * 16) * 0.16 * (1 - age / 0.6) : 0
          this.put(`corn${Number(age >= 0)}`, t.x, foot + 8, { sx: 1.2 - pop, sy: 1.2 + pop, turn: sway * 0.02 + nudge * 0.5 })
          break
        }
        case 'ice':
          if (age < 0) {
            this.put(`gem${t.tone}`, t.x, y, { sx: 1.5, sy: 1.5 })
            this.put('ice', t.x, y, { turn: nudge * 0.4 })
          } else if (age < 0.5) {
            // Free, and straight to her.
            const k = age / 0.5
            this.put(`gem${t.tone}`, t.x + (sim.x + 40 - t.x) * k * k, y + (sim.y - y) * k * k, { sx: 1.5 - k * 0.8, sy: 1.5 - k * 0.8 })
          }
          break
        case 'balloon':
          if (age < 0) this.put(`balloon${n % 3}-0`, t.x, foot - 4, { turn: nudge * 0.3 })
          break
        case 'rocket':
          if (age < 0) this.put(`rocket${n % 3}`, t.x, foot - 58, { sx: 1.15, sy: 1.15, turn: nudge })
          else if (age < 0.85) {
            const k = age / 0.85
            this.put(`rocket${n % 3}`, t.x, foot - 58 - k * k * 442, { sx: 1.15, sy: 1.15 })
            if (!still) this.puff('spark', 1, t.x, foot - k * k * 442 + 10, { spread: 14, up: -60, size: 0.8, life: 0.4, weight: 60 })
          }
          break
        case 'cloud': {
          const squeeze = age >= 0 && age < 0.7 && !still ? Math.sin(age * 14) * 0.14 * (1 - age / 0.7) : 0
          const sprite = !t.rain ? 'cloud0' : this.warmed.has(i) ? 'cloud-glad' : 'cloud1'
          this.put(sprite, t.x + sway * 5, y, { sx: 1.05 + squeeze, sy: 1.05 - squeeze, turn: nudge * 0.4 })
          break
        }
        case 'hoop':
          this.put('hoop0', t.x, y + sway * 4, { turn: nudge * 0.5, sx: 1.1, sy: 1.1 })
      }
    })
  }
  private infront(sim: Sim, left: number, right: number): void {
    if (sim.mode === 'ready' || sim.x < this.flight.start + 900) this.put('nest', this.flight.start, ground(this.flight, this.flight.start) + 20, { sx: 1.1, sy: 1.1 })
    this.flight.things.forEach((t, i) => {
      if (t.kind !== 'hoop' || t.x < left || t.x > right) return
      const sway = this.still ? 0 : Math.sin(this.clock * 1.3 + t.x * 0.01)
      this.put('hoop1', t.x, ground(this.flight, t.x) - t.up + sway * 4, { turn: this.wobble(i) * 0.5, sx: 1.1, sy: 1.1 })
    })
  }

  private gems(sim: Sim, her: Point, left: number, right: number): void {
    const { flight, clock, still } = this
    flight.things.forEach((t, i) => {
      if (t.kind !== 'gem' || t.x < left || t.x > right) return
      const when = sim.touched[i] ?? -1
      const y = ground(flight, t.x) - t.up
      if (when < 0) {
        const bob = still ? 0 : Math.sin(clock * 1.6 - t.x * 0.008)
        this.put(`gem${t.tone}`, t.x, y + bob * 6, { turn: bob * 0.07 + this.wobble(i) })
        return
      }
      const k = (sim.time - when) / 0.22
      if (k < 1) this.put(`gem${t.tone}`, t.x + (her.x + 24 - t.x) * k, y + (her.y - y) * k, { sx: 1 - k * 0.7, sy: 1 - k * 0.7, alpha: 1.4 - k })
    })
  }

  // --- Toast ----------------------------------------------------------------------------------------------------

  private toast(sim: Sim, her: Point, held: Held, dt: number): void {
    const { flight, still } = this
    const ease = (rate: number) => 1 - Math.exp(-rate * dt)
    this.squash *= Math.exp(-dt * 8)
    const floor = ground(flight, her.x)
    const up = floor - her.y - FOOT
    const flying = !sim.grounded
    this.spread += ((flying ? 1 : 0) - this.spread) * ease(9)
    const climbing = flying && (sim.vy < -40 || held.wing)
    this.beat += dt * (climbing ? 15 : flying ? 4 : 2)
    const want = flying ? clamp(sim.vy / 1100, -0.34, 0.24) : Math.atan((ground(flight, her.x + 40) - ground(flight, her.x - 40)) / 80)
    this.lean += (want - this.lean) * ease(7)
    this.stride += sim.vx * dt * 0.034

    // Over backwards, slow at the start and the end.
    const round = sim.loop === null ? 0 : (0.5 - Math.cos(sim.loop * Math.PI) / 2) * Math.PI * 2
    const [x, y] = [her.x + Math.sin(round) * 96, her.y - (1 - Math.cos(round)) * 96 + (flying && !still && !round ? Math.sin(this.clock * 2.4) * 4 : 0)]
    const running = sim.grounded && sim.vx > 30
    const bounce = running ? -Math.abs(Math.sin(this.stride)) * 9 : 0
    const breathe = sim.vx < 5 && !still ? Math.sin(this.clock * 2) * 0.014 : 0
    const turn = this.lean - round
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const [wide, tall] = [1 + this.squash * 0.8, 1 - this.squash + breathe]
    const part = (name: string, dx: number, dy: number, how: Laid = {}) => {
      const [ax, ay] = [dx * wide, dy * tall + bounce + (sim.grounded ? (1 - tall) * FOOT : 0)]
      this.put(name, x + ax * cos - ay * sin, y + ax * sin + ay * cos, { ...how, turn: turn + (how.turn ?? 0), sx: (how.sx ?? 1) * wide, sy: (how.sy ?? 1) * tall })
    }
    const small = clamp(1 - up / 760, 0.3, 1)
    this.put('under', her.x, floor + 8, { sx: small, sy: small, alpha: small })

    const { spread } = this
    // Paper wings: they swing down past flat, and back up.
    const flap = still ? (climbing ? 0.6 : 0.9) : climbing ? 0.28 + 0.74 * Math.cos(this.beat) : 0.86 + 0.1 * Math.cos(this.beat)
    const folded = { size: 0.74, turn: -24 }
    const wing = (name: string, dx: number, dy: number, lean: number) => {
      const size = folded.size + (1 - folded.size) * spread
      part(name, dx, dy, { sx: size, sy: size * (1 + (flap - 1) * spread), turn: (folded.turn * (1 - spread) + lean * spread) * DEGREE })
    }
    const leg = (dx: number, phase: number) => {
      const swing = running ? Math.sin(this.stride + phase) : 0
      const lift = running ? Math.max(0, Math.cos(this.stride + phase)) * -9 : 0
      part('leg', dx - spread * 18, 35 + lift * (1 - spread), { turn: swing * 0.62 * (1 - spread) + spread * 1.05 })
    }
    wing('wing-far', 4, -24, 14)
    leg(18, Math.PI)
    const mood = sim.breath > 0.15 || (held.flame && sim.steering) ? 'blow' : this.joy > 0 ? 'happy' : 'fly'
    part(`body-${mood}`, 0, 0)
    leg(-14, 0)
    if (sim.fluff > 0) {
      const size = 1.15 * clamp(sim.fluff * 3, 0, 1)
      part('fluff', 46, -88, { sx: size, sy: size })
    }
    wing('wing', -14, -16, -12)
    if (sim.breath > 0.04) {
      const i = still ? 0 : Math.floor(this.clock * 9) % 3
      const wave = still ? 0 : Math.sin(this.clock * 13) * 0.07
      part(`flame${i}`, MOUTH.x + 6, -MOUTH.up, { sx: sim.breath * (1.08 + wave), sy: 0.35 + sim.breath * (0.72 - wave), alpha: clamp(sim.breath * 2.5, 0, 1), turn: wave * 0.3 })
    }
    if (sim.wet > 0 && !still && Math.random() < dt * 14) this.puff('drop', 1, x - 20, y + 30, { spread: 90, up: 20, across: sim.vx * 0.5, size: 0.8, weight: 800, life: 0.5 })
    if (sim.wet > 0 && held.flame && Math.random() < dt * 9) this.puff('steam', 1, x + 110, y - 24, { spread: 12, up: 70, across: sim.vx + 70, weight: -120, life: 0.8 })
  }

  /** Sparks, popcorn, drops and puffs. */
  private air(dt: number): void {
    let kept = 0
    for (const s of this.specks) {
      s.age += dt
      if (s.age > s.life) continue
      s.vy += s.weight * dt
      s.vx *= Math.exp(-dt * 1.4)
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.turn += s.spin * dt
      this.put(s.sprite, s.x, s.y, { turn: s.turn, sx: s.size, sy: s.size, alpha: Math.min(1, (1 - s.age / s.life) * 2.5) })
      this.specks[kept++] = s
    }
    this.specks.length = kept
  }

  private drawPads(held: Held, shown: number): void {
    if (shown <= 0.01) return
    const { ctx } = this
    const { density } = this.view
    for (const name of PAD_NAMES) {
      const spot = this.pads[name]
      const place = (key: string, size: number) => {
        const sprite = this.atlas.get(key)
        if (!sprite) return
        ctx.setTransform(size, 0, 0, size, spot.x * density, spot.y * density)
        ctx.drawImage(sprite.page, sprite.sx, sprite.sy, sprite.w, sprite.h, sprite.ox, sprite.oy, sprite.w, sprite.h)
      }
      ctx.globalAlpha = shown
      if (this.glow === name) place('pad-glow', this.still ? 1 : 1 + 0.05 * Math.sin(this.clock * 3.2))
      place(held[name] ? `pad-${name}-on` : `pad-${name}`, held[name] ? 0.95 : 1)
    }
    ctx.globalAlpha = 1
  }
}
