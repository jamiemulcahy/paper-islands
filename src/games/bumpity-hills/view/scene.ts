/** Draws the race. One canvas: ready-made bitmaps for everything but the road, which is a few long strips of paper cut afresh each frame. */
import { disc, random, scallop } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, light, line, paint, type Art } from '../../../art/sheets.ts'
import { Atlas, letGo, makeCanvas } from '../../../core/bitmaps.ts'
import { clamp, type Point } from '../../../core/index.ts'
import { carArt, carShape, RIVAL_CAR, splatArt, wheelArt, type AnyCar, type CarKind } from '../art/cars.ts'
import { SCARF } from '../art/drivers.ts'
import { besides, FAR, farArt, MIDDLE, middleArt, PLACES, skyArt, type Place } from '../art/places.ts'
import { archArt, bitArt, blockArt, critterArt, flagArt, pinwheelPost, pinwheelTop, pipArt, popArt, rampArt, springArt, washArt } from '../art/props.ts'
import type { Car, Held, RaceEvent, Sim } from '../sim/sim.ts'
import { ground, STEP_X, type Thing, type Track } from '../sim/track.ts'
import { padArt, padLayout, type PadLayout, type PadName } from './pads.ts'

/** The view is always about this big, whatever its shape. */
const AREA = 1290 * 968
const NARROWEST = 900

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
/** The most straws and splashes in the air at once. */
const SPECKS = 60

/** How far down the road each car drives: hers is nearest. */
const LANES = [10, -38, -14, -26] as const
/** Friends, furthest first. */
const FROM_BACK = [1, 3, 2] as const
/** Edges of the road, up and down from the line she drives on. */
const ROAD = { top: -56, bottom: 38 } as const
/** Where things stand on the verge behind it. */
const VERGE = -70

interface Standing {
  sprite: string
  x: number
  dy: number
  size: number
}

export class Scene {
  view: View
  pads: PadLayout
  /** Milliseconds spent drawing the last frame. */
  cost = 0
  /** A pad to draw her eye to. */
  glow: PadName | null = null
  readonly camera = { x: 0, y: 0, ahead: 0 }
  private readonly ctx: CanvasRenderingContext2D
  private readonly c: Place
  private atlas = new Atlas()
  private sky = makeCanvas(1, 1)[0]
  private far = makeCanvas(1, 1)[0]
  private middle = makeCanvas(1, 1)[0]
  private readonly back: Standing[] = []
  private readonly front: Standing[] = []
  private specks: Speck[] = []
  private scarf: Point[] = Array.from({ length: 6 }, () => ({ x: 0, y: 0 }))
  private squash = [0, 0, 0, 0]
  /** Seconds since each car last tooted. */
  private tooted = [9, 9, 9, 9]
  /** When each creature was last delighted. */
  private readonly glad = new Map<number, number>()
  private clock = 0
  private started = false

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly track: Track,
    private readonly mine: { car: CarKind; paint: string },
    private readonly still: boolean,
    size: Size,
  ) {
    // Opaque: the browser needn't blend it with what's behind.
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('no canvas')
    this.ctx = ctx
    this.c = PLACES[track.id]
    this.view = fitView(size)
    this.pads = padLayout(size.w, size.h)
    this.plant()
    this.build()
  }

  /** Decides what stands where beside the road. The same every time, so she gets to know the way. */
  private plant(): void {
    const { track } = this
    const next = random(track.finish)
    const { back, front } = besides(track.id)
    const busy = (x: number) => track.things.some((t) => (t.kind === 'critter' || t.kind === 'pinwheel' || t.kind === 'wash') && Math.abs(t.x - x) < 210) || [track.start + 250, track.finish].some((at) => Math.abs(at - x) < 330)
    const end = track.finish + 2500
    let last = -1
    for (let x = 60; x < end; x += 230 + next() * 260) {
      let i = Math.floor(next() * back.length)
      if (i === last) i = (i + 1) % back.length
      last = i
      if (!busy(x)) this.back.push({ sprite: `back${i}`, x, dy: VERGE - 6 - next() * 26, size: 0.92 + next() * 0.28 })
    }
    for (let x = 20; x < end; x += 90 + next() * 170) this.front.push({ sprite: `front${Math.floor(next() * front.length)}`, x, dy: ROAD.bottom + 32 + next() * 95, size: 0.9 + next() * 0.4 })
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
    const { view, track, canvas } = this
    // Setting the size also gives the canvas a clean start if it was lost.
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
    this.sky = band(this.sky, skyArt(track.id, view.w, view.h), view.w, view.h, view.scale * 0.6, 0)
    this.far = band(this.far, farArt(track.id), FAR.width, FAR.height, view.scale * 0.7, FAR.height)
    this.middle = band(this.middle, middleArt(track.id), MIDDLE.width, MIDDLE.height, view.scale * 0.8, MIDDLE.height)
    this.sprites()
  }

  private sprites(): void {
    const { scale, density } = this.view
    const { id, things } = this.track
    this.atlas.dispose()
    this.atlas = new Atlas()
    const add = (name: string, make: () => Art) => {
      if (!this.atlas.has(name)) this.atlas.add(name, make(), scale)
    }
    const { car, paint: colour } = this.mine
    for (const face of ['drive', 'happy'] as const) {
      add(`car0-${face}`, () => carArt(car, colour, 'kitten', face))
      ;(['hare', 'tortoise', 'duck'] as const).forEach((who, i) => add(`car${i + 1}-${face}`, () => carArt(RIVAL_CAR[who], palette.snow, who, face)))
    }
    add('car1-asleep', () => carArt('carrot', palette.snow, 'hare', 'asleep'))
    this.kinds.forEach((kind, i) => add(`wheel${i}`, () => wheelArt(kind)))
    add('splat', () => splatArt(this.c.splat))
    add('under', () => [flat('M-104 0Q-104 -13 0 -14Q104 -13 104 0Q104 13 0 14Q-104 13 -104 0Z', shade.shadow, 0.2)])
    const { back, front } = besides(id)
    back.forEach((art, i) => add(`back${i}`, () => art))
    front.forEach((art, i) => add(`front${i}`, () => art))
    add('block', () => blockArt(id))
    add('spring', () => springArt(id))
    for (let i = 0; i < 4; i++) {
      add(`pop${i}`, () => popArt(id, i))
      add(`bit${i}`, () => bitArt(id, i))
    }
    add('pinpost', pinwheelPost)
    add('pinwheel', pinwheelTop)
    add('wash', washArt)
    add('arch0', () => archArt(false))
    add('arch1', () => archArt(true))
    add('flag', flagArt)
    add('pip0', () => pipArt(false))
    add('pip1', () => pipArt(true))
    for (const t of things) {
      if (t.kind === 'ramp') add(`ramp${t.high}`, () => rampArt(id, t.long, t.high))
      if (t.kind === 'critter') for (const up of [false, true]) add(`${t.who}${Number(up)}`, () => critterArt(t.who, up))
    }
    add('puff', () => [flat(scallop(0, 0, 14, 12, 6, 3), palette.snow, 0.75)])
    add('drop', () => [flat('M0 -13Q11 2 7 9Q0 16 -7 9Q-11 2 0 -13Z', this.c.puddle), flat('M-3 1Q-4 7 0 9Q-5 9 -5 4Z', this.c.puddleLight)])
    add('bubble', () => [flat(disc(0, 0, 13, 3, 0.02), mix('haze', 'snow', 0.6), 0.6), line(disc(0, 0, 12, 3, 0.02), palette.snow, 3)])
    add('spark', () => [flat('M0 -14Q2 -2 14 0Q2 2 0 14Q-2 2 -14 0Q-2 -2 0 -14Z', mix('honey', 'snow', 0.4))])
    add('toot', () => [line('M0 -16Q12 0 0 16M14 -26Q32 0 14 26', palette.snow, 6)])
    add('zed', () => [line('M-9 -10L9 -10L-9 10L9 10', palette.snow, 5)])
    add('scrap', () => [flat('M-20 -8Q0 -16 20 -6L18 8Q0 0 -18 6Z', palette.berry)])
    add('glow', () => [light(0, 0, 150, 1.4)])
    for (const name of ['go', 'hop'] as const) {
      this.atlas.add(`pad-${name}`, padArt(name, false), (this.pads.r / 100) * density)
      this.atlas.add(`pad-${name}-on`, padArt(name, true), (this.pads.r / 100) * density)
    }
    this.atlas.add('pad-glow', [flat(disc(0, 0, 124, 3, 0.01), palette.honey, 0.8)], (this.pads.r / 100) * density)
    this.atlas.bake()
  }

  private get kinds(): readonly AnyCar[] {
    return [this.mine.car, 'carrot', 'log', 'bathtub']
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
    const { spread = 60, up = 160, across = 0, size = 1, weight = 500, life = 0.7 } = how
    const r = Math.random
    for (let i = 0; i < count; i++) {
      if (this.specks.length >= SPECKS) this.specks.shift()
      this.specks.push({
        sprite: sprite === 'bit' ? `bit${Math.floor(r() * 4)}` : sprite,
        x: x + (r() - 0.5) * spread, y: y - r() * spread * 0.4, vx: across + (r() - 0.5) * spread * 4, vy: -up * (0.5 + r() * 0.8),
        turn: sprite === 'toot' || sprite === 'zed' ? 0 : r() * 6, spin: sprite === 'toot' || sprite === 'zed' ? 0 : (r() - 0.5) * 8,
        life: life * (0.7 + r() * 0.6), age: 0, size: size * (0.7 + r() * 0.6), weight,
      })
    }
  }

  react({ kind, x, y, n }: RaceEvent, sim: Sim): void {
    const across = sim.her.vx
    const at = y + (LANES[0] ?? 0)
    switch (kind) {
      case 'go': this.puff('puff', 8, x - 110, at - 14, { across: -160, up: 60, spread: 50, size: 1.3 }); break
      case 'putt': if (sim.her.push > 0 || Math.random() < 0.35) this.puff('puff', 1, x - 112, at - 22, { across: across * 0.3, up: 50, spread: 14, size: 0.8, weight: -60, life: 0.5 }); break
      case 'hop':
        this.squash[0] = -0.16
        this.puff('puff', 4, x, at, { spread: 90, up: 50, across: across * 0.3, life: 0.4 })
        break
      case 'land':
        this.squash[0] = Math.min(0.3, 0.08 + n / 4200)
        if (n > 300) this.puff('puff', 6, x, at, { spread: 130, up: 60, across: across * 0.4, life: 0.45 })
        break
      case 'flipped': this.puff('spark', 9, x, y - 60, { spread: 130, up: 160, across: across * 0.7, size: 1.2, weight: 160 }); break
      case 'boing': this.squash[0] = -0.24; this.puff('puff', 5, x, at, { spread: 90, up: 70, life: 0.4 }); break
      case 'splash': this.puff('drop', n ? 16 : 4, x + 50, at, { spread: n ? 110 : 80, up: n ? 420 : 240, across: across * 0.55, size: 1.25, weight: 1100, life: 0.8 }); break
      case 'burst': this.puff('bit', 24, x, y - 34, { spread: 110, up: 420, across: across * 0.7, size: 1.35, weight: 900, life: 1.1 }); break
      case 'pinwheel': this.puff('spark', 8, x, y - 90, { spread: 100, up: 120, across: across * 0.6, weight: 80 }); break
      case 'pop': this.puff('spark', 6, x, y, { spread: 40, up: 110, across: across * 0.2, size: 0.9, life: 0.5, weight: 120 }); break
      case 'critter': this.glad.set(n, this.clock); break
      case 'wash': this.puff('bubble', 20, x, y - 60, { spread: 150, up: 180, across: across * 0.6, size: 1.3, weight: -40, life: 1.3 }); break
      case 'toot': {
        const lane = LANES[n] ?? 0
        this.tooted[n] = 0
        this.puff('toot', 1, x + 128, y - 74 + lane, { spread: 0, up: 0, across: across + 60, weight: 0, size: 1.2, life: 0.4 })
        break
      }
      case 'wake': this.tooted[1] = 0; this.squash[1] = -0.24; break
      case 'finish': this.puff('scrap', 9, x, y - 60, { spread: 90, up: 260, across: across * 0.6, weight: 420, life: 1.5 }); break
    }
  }

  /** What's under a finger, in CSS pixels: a car (0 is hers) or a creature. */
  touch(x: number, y: number, sim: Sim): { car: number } | { critter: number } | null {
    const k = this.view.density / this.view.scale
    const [px, py] = [this.camera.x + x * k, this.camera.y + y * k]
    const cars = [sim.her, ...sim.friends]
    for (const i of [0, 2, 3, 1]) {
      const c = cars[i]
      if (c && Math.abs(c.x - px) < 115 && py < c.y + 34 && py > c.y - 175) return { car: i }
    }
    const { things } = this.track
    for (let i = 0; i < things.length; i++) {
      const t = things[i]
      if (t?.kind !== 'critter' || Math.abs(t.x - px) > 100) continue
      const foot = ground(this.track, t.x) + VERGE
      if (py < foot + 30 && py > foot - 190) return { critter: i }
    }
    return null
  }

  cheer(critter: number): void {
    this.glad.set(critter, this.clock)
  }

  // --- The camera -----------------------------------------------------------------------------------------------

  private follow(sim: Sim, x: number, y: number, dt: number): void {
    const { w, h } = this.view
    const { camera, track } = this
    const ease = (rate: number) => (this.started ? 1 - Math.exp(-rate * dt) : 1)
    const over = sim.mode === 'finish'
    const wantAhead = over ? 0 : w * 0.17 + sim.her.vx * 0.06
    camera.ahead += (wantAhead - camera.ahead) * ease(1.6)
    const wantX = over ? track.finish + 960 - w / 2 : x + camera.ahead - w / 2
    // At the line it glides on to where everyone parks, no faster than she was going.
    camera.x += over ? clamp((wantX - camera.x) * ease(2.2), -900 * dt, 900 * dt) : (wantX - camera.x) * ease(9)
    // The road, a little ahead. Jumps don't rock the picture until she's nearly out of the top of it.
    const road = (ground(track, x) + ground(track, x + 260) + ground(track, x + 520)) / 3
    let wantY = road - h * 0.66
    const top = y - 200
    if (top < wantY + h * 0.06) wantY = top - h * 0.06
    camera.y += (wantY - camera.y) * ease(5)
    this.started = true
  }

  // --- Drawing --------------------------------------------------------------------------------------------------

  private put(name: string, x: number, y: number, how: { turn?: number; sx?: number; sy?: number; alpha?: number } = {}): void {
    const { turn = 0, sx = 1, sy = 1, alpha = 1 } = how
    const sprite = this.atlas.get(name)
    if (!sprite || alpha <= 0) return
    const { ctx, canvas } = this
    const { scale } = this.view
    const [px, py] = [(x - this.camera.x) * scale, (y - this.camera.y) * scale]
    const reach = Math.max(sprite.w, sprite.h, -sprite.ox, -sprite.oy) * Math.max(1, Math.abs(sx), Math.abs(sy))
    if (px < -reach || px > canvas.width + reach || py < -reach || py > canvas.height + reach) return
    if (turn) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      ctx.setTransform(c * sx, s * sx, -s * sy, c * sy, px, py)
    } else ctx.setTransform(sx, 0, 0, sy, px, py)
    ctx.globalAlpha = alpha
    ctx.drawImage(sprite.page, sprite.sx, sprite.sy, sprite.w, sprite.h, sprite.ox, sprite.oy, sprite.w, sprite.h)
    ctx.globalAlpha = 1
  }

  /** One frame. `between` is how far the clock is from the last step to the next, 0 to 1. */
  draw(sim: Sim, between: number, dt: number, held: Held, padsShown: number): void {
    const began = performance.now()
    this.clock += dt
    const { ctx, view, camera, canvas, c } = this
    const at = (car: Car): Point => ({ x: car.px + (car.x - car.px) * between, y: car.py + (car.y - car.py) * between })
    const her = at(sim.her)
    this.follow(sim, her.x, her.y, dt)
    // Whole pixels, so nothing shimmers.
    const exact = { x: camera.x, y: camera.y }
    camera.x = Math.round(camera.x * view.scale) / view.scale
    camera.y = Math.round(camera.y * view.scale) / view.scale
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.drawImage(this.sky, 0, 0, canvas.width, canvas.height)
    this.distance()

    const [left, right] = [camera.x - 330, camera.x + view.w + 330]
    const seen = <T extends { x: number }>(list: readonly T[]) => list.filter((one) => one.x > left && one.x < right)
    this.strip(-134, null, shade.shadow, 0.09)
    this.strip(-128, null, c.vergeLight)
    this.strip(-104, null, c.verge)
    for (const s of seen(this.back)) this.put(s.sprite, s.x, ground(this.track, s.x) + s.dy, { sx: s.size, sy: s.size })
    this.beside(sim, left, right)
    this.strip(ROAD.top - 5, ROAD.bottom, shade.shadow, 0.12)
    this.strip(ROAD.top, ROAD.bottom, c.edge)
    this.strip(ROAD.top + 7, ROAD.bottom - 7, c.road)
    this.dashes()
    this.onRoad(sim, left, right)

    const cars = [sim.her, ...sim.friends]
    for (const n of FROM_BACK) {
      const friend = cars[n]
      if (friend) this.car(sim, friend, at(friend), n, dt)
    }
    this.track.things.forEach((t, i) => {
      if (t.kind === 'block' && t.x > left && t.x < right && (sim.touched[i] ?? -1) < 0) this.put('block', t.x, ground(this.track, t.x) + 14)
    })
    if (sim.mode !== 'finish') this.ribbon()
    this.pops(sim, left, right)
    this.car(sim, sim.her, her, 0, dt)
    for (const t of this.track.things) if (t.kind === 'wash' && t.x > left && t.x < right) this.put('wash', t.x, ground(this.track, t.x) + ROAD.bottom - 4)

    this.strip(ROAD.bottom - 5, null, shade.shadow, 0.13)
    this.strip(ROAD.bottom, null, c.bank)
    this.strip(ROAD.bottom + 168, null, shade.shadow, 0.08)
    this.strip(ROAD.bottom + 174, null, c.deep)
    for (const s of seen(this.front)) this.put(s.sprite, s.x, ground(this.track, s.x) + s.dy, { sx: s.size, sy: s.size })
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
    const [a, b] = this.still ? [0.1, 0.1] : [0.1, 0.28]
    band(this.far, FAR, a, view.h * 0.6 - clamp(camera.y * 0.05, -60, 60), c.underFar)
    band(this.middle, MIDDLE, b, view.h * 0.68 - clamp(camera.y * 0.12, -110, 90), c.underMiddle)
  }

  /** Canvas units become the road's own. */
  private inRoad(): CanvasRenderingContext2D {
    const { ctx, camera } = this
    const { scale } = this.view
    ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale)
    return ctx
  }

  /** A strip of paper that follows the road, from `top` to `bottom` below it, or right off the picture. */
  private strip(top: number, bottom: number | null, colour: string, alpha = 1): void {
    const ctx = this.inRoad()
    const { camera, track, view } = this
    const [from, to] = [Math.floor(camera.x / STEP_X) - 1, Math.ceil((camera.x + view.w) / STEP_X) + 1]
    ctx.globalAlpha = alpha
    ctx.fillStyle = colour
    ctx.beginPath()
    for (let i = from; i <= to; i++) ctx.lineTo(i * STEP_X, ground(track, i * STEP_X) + top)
    if (bottom === null) {
      ctx.lineTo(to * STEP_X, camera.y + view.h + 40)
      ctx.lineTo(from * STEP_X, camera.y + view.h + 40)
    } else for (let i = to; i >= from; i--) ctx.lineTo(i * STEP_X, ground(track, i * STEP_X) + bottom)
    ctx.closePath()
    ctx.fill()
    ctx.globalAlpha = 1
  }

  private dashes(): void {
    const ctx = this.inRoad()
    const { camera, track, view } = this
    ctx.strokeStyle = this.c.dash
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let k = Math.floor(camera.x / 170) - 1; k * 170 < camera.x + view.w + 170; k++) {
      ctx.moveTo(k * 170, ground(track, k * 170) - 10)
      ctx.lineTo(k * 170 + 34, ground(track, k * 170 + 34) - 10)
      ctx.lineTo(k * 170 + 68, ground(track, k * 170 + 68) - 10)
    }
    ctx.stroke()
  }

  /** Creatures, pinwheels, Pip and the two arches: everything behind the road that moves a little. */
  private beside(sim: Sim, left: number, right: number): void {
    const { track, clock } = this
    const foot = (x: number) => ground(track, x) + VERGE
    track.things.forEach((t, i) => {
      if (t.x < left || t.x > right) return
      if (t.kind === 'critter') {
        const since = clock - (this.glad.get(i) ?? -9)
        const up = since < 1.5
        const hop = up ? Math.abs(Math.sin(since * 6.3)) * 30 * (1 - since / 1.5) : 0
        this.put(`${t.who}${Number(up)}`, t.x, foot(t.x) + 14 - hop)
      } else if (t.kind === 'pinwheel') {
        const since = sim.time - (sim.touched[i] ?? -1)
        const quick = (sim.touched[i] ?? -1) >= 0 ? 15 * Math.exp(-since * 0.7) : 0
        this.put('pinpost', t.x, foot(t.x) + 16)
        this.put('pinwheel', t.x, foot(t.x) - 134, { turn: this.still && !quick ? 0.3 : clock * 0.7 + (quick ? 15 * (1 - Math.exp(-since * 0.7)) / 0.7 : 0), sx: 1.3, sy: 1.3 })
      }
    })
    const [start, finish] = [track.start + 250, track.finish]
    this.put('arch0', start, foot(start) + 20)
    this.put('arch1', finish, foot(finish) + 20)
    // Pip drops the flag as soon as she's off, and is there at the end to wave her in.
    const gone = sim.mode === 'ready' ? 0 : clamp(sim.time - this.wentAt(sim), 0, 1)
    const wave = this.still ? 0 : Math.sin(clock * 2.2) * 0.07
    const place = (x: number, happy: boolean, turn: number, hop: number) => {
      this.put('flag', x + 38, foot(x) - 42 - hop, { turn })
      this.put(`pip${Number(happy)}`, x, foot(x) + 10 - hop)
    }
    place(start - 105, gone > 0, wave + Math.min(1, gone * 4) * 1.5, gone > 0 && gone < 0.5 ? Math.sin(gone * 6.28) * 30 : 0)
    const over = sim.mode === 'finish'
    place(finish + 250, over, over ? Math.sin(clock * 6) * 0.5 : wave, over && sim.over < 2 ? Math.abs(Math.sin(sim.over * 5)) * 26 : 0)
  }

  private went = -1
  private wentAt(sim: Sim): number {
    if (this.went < 0) this.went = sim.time
    return this.went
  }

  private onRoad(sim: Sim, left: number, right: number): void {
    const { track, clock } = this
    track.things.forEach((t, i) => {
      if (t.x > right || t.x + ('long' in t ? t.long : 0) < left) return
      if (t.kind === 'puddle') this.puddle(t)
      else if (t.kind === 'ramp') this.put(`ramp${t.high}`, t.x, ground(track, t.x) + 2)
      else if (t.kind === 'spring') {
        const since = (sim.touched[i] ?? -1) < 0 ? 9 : sim.time - (sim.touched[i] ?? 0)
        const wobble = since < 1 ? Math.sin(since * 22) * 0.34 * (1 - since) : this.still ? 0 : Math.sin(clock * 2 + t.x) * 0.02
        this.put('spring', t.x, ground(track, t.x) + 18, { sx: 1 + wobble * 0.4, sy: 1 - wobble })
      }
    })
  }

  private puddle({ x, long }: Extract<Thing, { kind: 'puddle' }>): void {
    const ctx = this.inRoad()
    const y = ground(this.track, x + 20)
    const pool = (inset: number, colour: string) => {
      const [x0, x1, top, bottom] = [x + inset, x + long - inset, y + ROAD.top + 12 + inset * 0.5, y + ROAD.bottom - 12 - inset * 0.5]
      const middle = (top + bottom) / 2
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.moveTo(x0, middle)
      ctx.bezierCurveTo(x0 + 4, top + 6, x0 + 60, top + 5, x0 + 110, top)
      ctx.bezierCurveTo(x0 + long * 0.4, top + 9, x1 - long * 0.3, top - 5, x1 - 70, top + 4)
      ctx.bezierCurveTo(x1 - 10, top + 9, x1 + 6, middle - 10, x1, middle + 6)
      ctx.bezierCurveTo(x1 - 12, bottom, x1 - 60, bottom - 6, x1 - 110, bottom)
      ctx.bezierCurveTo(x1 - long * 0.4, bottom - 9, x0 + long * 0.3, bottom + 5, x0 + 60, bottom - 3)
      ctx.bezierCurveTo(x0 + 14, bottom - 6, x0 - 6, middle + 14, x0, middle)
      ctx.fill()
    }
    pool(0, this.c.puddleLight)
    pool(9, this.c.puddle)
    ctx.strokeStyle = this.c.puddleLight
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let k = 0; k < Math.floor(long / 130); k++) {
      const at = x + 60 + k * 130
      ctx.moveTo(at, y - 26 + (k % 3) * 18)
      ctx.quadraticCurveTo(at + 18, y - 34 + (k % 3) * 18, at + 38, y - 26 + (k % 3) * 18)
    }
    ctx.stroke()
  }

  private pops(sim: Sim, left: number, right: number): void {
    const { track, clock } = this
    track.things.forEach((t, i) => {
      if (t.kind !== 'pop' || t.x < left || t.x > right || (sim.touched[i] ?? -1) >= 0) return
      const sway = this.still ? 0 : Math.sin(clock * 1.7 + t.x * 0.02)
      this.put(`pop${i % 4}`, t.x, ground(track, t.x) - t.up + sway * 5, { turn: sway * 0.1 })
    })
  }

  /** Across the finish, for whoever gets there. */
  private ribbon(): void {
    const { finish } = this.track
    const y = ground(this.track, finish)
    const ctx = this.inRoad()
    ctx.lineCap = 'round'
    ctx.lineWidth = 9
    ctx.strokeStyle = palette.snow
    ctx.beginPath()
    ctx.moveTo(finish - 26, y - 56)
    ctx.lineTo(finish - 26, y - 150)
    ctx.moveTo(finish + 26, y + 30)
    ctx.lineTo(finish + 26, y - 76)
    ctx.stroke()
    ctx.lineWidth = 20
    ctx.strokeStyle = palette.berry
    ctx.beginPath()
    ctx.moveTo(finish - 24, y - 134)
    ctx.quadraticCurveTo(finish - 6, y - 90, finish + 25, y - 60)
    ctx.stroke()
  }

  // --- Cars -----------------------------------------------------------------------------------------------------

  private car(sim: Sim, car: Car, { x, y }: Point, n: number, dt: number): void {
    const lane = LANES[n] ?? 0
    const { track, clock } = this
    const kind = this.kinds[n] ?? 'roadster'
    const { wheels, r, seat } = carShape(kind)
    const size = n ? 0.95 : 1
    const friend = n ? sim.friends[n - 1] : undefined
    this.tooted[n] = (this.tooted[n] ?? 9) + dt
    this.squash[n] = (this.squash[n] ?? 0) * Math.exp(-dt * 9)
    const cheering = sim.cheering
    const party = cheering >= 0 ? Math.abs(Math.sin((cheering + n * 0.13) * 6)) * 32 * clamp(1.9 - cheering, 0, 1) : 0
    const rumble = car.grounded && car.vx > 60 && !this.still ? Math.sin(x * 0.09 + n) * 1.5 : 0
    const purr = sim.mode === 'ready' && !this.still ? Math.sin(clock * 21 + n * 2) * 0.9 : 0
    const road = ground(track, x) + lane
    const high = sim.surface(x) + lane - (y + lane) + party
    const flat = clamp(1 - high / 700, 0.35, 1)
    this.put('under', x, (high > 4 && sim.surface(x) === ground(track, x) ? road : sim.surface(x) + lane) + 3, { sx: flat, sy: flat, turn: Math.atan((ground(track, x + 40) - ground(track, x - 40)) / 80) })
    // Over backwards, slow at the start and the end.
    const turned = car.flip === null ? 0 : -Math.PI * 2 * (0.5 - Math.cos(car.flip * Math.PI) / 2)
    const turn = car.lean + turned
    const squash = this.squash[n] ?? 0
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const middle = { x: x + Math.sin(car.lean) * 50, y: y + lane - party - Math.cos(car.lean) * 50 }
    /** From a place on the drawing, whose wheels are on 0,0, to a place in the picture, turned about its middle. */
    const on = (dx: number, dy: number): Point => ({ x: middle.x + (dx * cos - (dy + 50) * sin) * size, y: middle.y + (dx * sin + (dy + 50) * cos) * size })
    const how = { turn, sx: size * (1 + squash * 0.4), sy: size * (1 - squash) }
    if (n === 0) this.scarfOf(on(seat[0] + SCARF.x, seat[1] * (1 - squash) + SCARF.y), car, dt)
    const asleep = friend?.asleep === true
    const happy = cheering >= 0 || sim.mode === 'finish' || car.flip !== null || (this.tooted[n] ?? 9) < 0.9 || (n === 0 && !car.grounded && car.vy > -900)
    const body = on(0, rumble + purr)
    this.put(`car${n}-${asleep ? 'asleep' : happy ? 'happy' : 'drive'}`, body.x, body.y, how)
    if (n === 0 && sim.dirt > 0) this.put('splat', body.x, body.y, { ...how, sx: how.sx * (kind === 'teacup' ? 0.7 : 0.9), alpha: Math.min(1, 0.35 + sim.dirt) })
    for (const wx of wheels) {
      const hub = on(wx, -r)
      this.put(`wheel${n}`, hub.x, hub.y, { turn: x / r + turned, sx: size, sy: size })
    }
    if (asleep) {
      for (let k = 0; k < 3; k++) {
        const u = this.still ? (k + 1) / 4 : (clock * 0.35 + k / 3) % 1
        this.put('zed', x + 24 + u * 70, y + lane - 150 - u * 110, { sx: 0.6 + u * 0.8, sy: 0.6 + u * 0.8, alpha: Math.min(1, u * 5, (1 - u) * 3) })
      }
    }
  }

  /** Her scarf: joints that each follow a little later than the one before. Standing still, it lies along the back of the car. */
  private scarfOf(at: Point, car: Car, dt: number): void {
    const first = this.scarf[0]
    if (!first) return
    if (Math.abs(first.x - at.x) > 400) this.scarf.forEach((joint) => Object.assign(joint, at))
    Object.assign(first, at)
    const away = clamp(car.vx / 420, 0, 1)
    for (let i = 1; i < this.scarf.length; i++) {
      const [before, joint] = [this.scarf[i - 1], this.scarf[i]]
      if (!before || !joint) continue
      const wave = this.still ? 0 : Math.sin(this.clock * 13 - i * 1.1) * 5 * away
      const want = { x: before.x - 14 * away - 10, y: before.y + 5 * (1 - away) + wave - clamp(car.vy / 160, -5, 5) * 0.8 }
      const rate = 1 - Math.exp(-dt * 34)
      joint.x += car.vx * dt
      joint.x += (want.x - joint.x) * rate
      joint.y += (want.y - joint.y) * rate
    }
    const ctx = this.inRoad()
    ctx.lineCap = ctx.lineJoin = 'round'
    const run = (from: number, to: number, dx: number, dy: number) => {
      ctx.beginPath()
      for (let i = from; i <= to; i++) {
        const joint = this.scarf[i]
        if (joint) ctx.lineTo(joint.x + dx, joint.y + dy)
      }
      ctx.stroke()
    }
    ctx.lineWidth = 17
    ctx.globalAlpha = 0.16
    ctx.strokeStyle = shade.shadow
    run(0, 5, 2.5, 4)
    ctx.globalAlpha = 1
    ctx.strokeStyle = SCARF.colour
    run(0, 5, 0, 0)
    ctx.strokeStyle = SCARF.stripe
    ctx.lineCap = 'butt'
    run(3, 4, 0, 0)
  }

  /** Straw, splashes, sparks and puffs. */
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
    for (const name of ['go', 'hop'] as const) {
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
