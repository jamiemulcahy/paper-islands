/** Draws the wood. One canvas, a few layers of ready-made bitmaps, and Hazel. */
import { disc, scallop, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import * as beings from '../art/creatures.ts'
import { FAR, farArt, MIDDLE, middleArt, skyArt, underFar, underMiddle } from '../art/backdrop.ts'
import { pieceArt } from '../art/ground.ts'
import { LEAF_ART, POSE_NAMES, poseArt, RUN_FRAMES, runArt, TAIL_COLOURS, tailOutline, TAILS } from '../art/hazel.ts'
import { MOODS, type MoodColours } from '../art/moods.ts'
import { flat, light, paint, paper, placed, type Art } from '../../../art/sheets.ts'
import { acorn, apple, bubble, cone, curtain, goldenAcorn, greatLeaf, lantern, looseLeaf, nest, pile, planted, snag } from '../art/wood.ts'
import { PLANT, RESCUE, type Sim, type ThingState, type WoodEvent } from '../sim/sim.ts'
import { topAt, type GiftKind, type Path, type Thing } from '../sim/trail.ts'
import { Atlas, letGo, makeCanvas, TILE, Tiles } from '../../../core/bitmaps.ts'
import { fixedParts, frontArt, moves } from './fixed.ts'
import { padArt, padLayout, type Held, type PadLayout, type PadName, type Spot } from './pads.ts'

/** The view is always about this big, in wood units, whatever its shape. */
const AREA = 1200 * 900
const NARROWEST = 880

export interface View {
  /** CSS pixels. */
  cssW: number
  cssH: number
  /** Canvas pixels for each CSS pixel. */
  density: number
  /** Canvas pixels for each wood unit. */
  scale: number
  /** Wood units across and down. */
  w: number
  h: number
}

export function fitView(cssW: number, cssH: number, density: number): View {
  const css = Math.min(Math.sqrt((cssW * cssH) / AREA), cssW / NARROWEST)
  // A tile is a whole number of pixels, so tiles meet exactly.
  const scale = Math.max(1, Math.round(TILE * css * density)) / TILE
  return { cssW, cssH, density, scale, w: (cssW * density) / scale, h: (cssH * density) / scale }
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
/** The most leaves and drops in the air at once. */
const SPECKS = 60

/** Friends who come to see the acorn planted. The hare, if there is one, brings himself. */
interface Guest {
  sprite: string
  after: string
  dx: number
  flip: boolean
}
const GUESTS: Record<Path['mood'], readonly Guest[]> = {
  meadow: [{ sprite: 'hedgehog0', after: 'hedgehog1', dx: -190, flip: false }, { sprite: 'dormouse0', after: 'dormouse1', dx: -330, flip: false }],
  treetops: [{ sprite: 'pigeon0', after: 'pigeon0', dx: 450, flip: true }, { sprite: 'chick0', after: 'chick1', dx: 300, flip: true }, { sprite: 'owlet0', after: 'owlet1', dx: -190, flip: false }],
  stream: [{ sprite: 'mole0', after: 'mole1', dx: 340, flip: true }, { sprite: 'frog0', after: 'frog1', dx: -190, flip: false }, { sprite: 'duck0', after: 'duck1', dx: 500, flip: true }],
}

const PEOPLE: Record<string, (other: boolean) => Art> = {
  hedgehog: beings.hedgehog, mole: beings.mole, dormouse: beings.dormouse, frog: beings.frog, glowworm: beings.glowworm, owlet: beings.owlet,
  ladybird: beings.ladybird, duck: beings.duck, moth: beings.moth, chick: beings.chick,
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export class Scene {
  view: View
  pads: PadLayout
  /** Milliseconds spent drawing the last frame. */
  cost = 0
  /** A pad to draw her eye to. */
  glow: PadName | null = null
  readonly camera = { x: 0, y: 0, ahead: 0, foot: 0.63 }
  private readonly ctx: CanvasRenderingContext2D
  private atlas = new Atlas()
  private tiles: Tiles
  private sky = makeCanvas(1, 1)[0]
  private far = makeCanvas(1, 1)[0]
  private middle = makeCanvas(1, 1)[0]
  private readonly parts: ReturnType<typeof fixedParts>
  private readonly c: MoodColours
  private specks: Speck[] = []
  private tail: [number, number][] = TAILS.curl.map(([x, y]) => [x, y])
  private squash = 0
  private stride = 0
  private clock = 0
  private started = false
  private lean = 0
  private shut: number[] = []

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly path: Path,
    private readonly still: boolean,
    size: { w: number; h: number; density: number },
  ) {
    // Opaque: the browser needn't blend it with what's behind.
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('no canvas')
    this.ctx = ctx
    this.c = MOODS[path.mood]
    this.parts = fixedParts(path)
    this.view = fitView(size.w, size.h, size.density)
    this.pads = padLayout(size.w, size.h)
    this.tiles = new Tiles(this.parts.fixed, 1)
    this.build()
  }

  resize(size: { w: number; h: number; density: number }): void {
    this.view = fitView(size.w, size.h, size.density)
    this.pads = padLayout(size.w, size.h)
    this.started = false
    this.build()
  }

  /** Draws every bitmap afresh: at the start, on turning the iPad, and after being away, when it may have thrown them out. */
  build(): void {
    const { view, path, canvas } = this
    // Setting the size also gives the canvas a clean start if it was lost.
    canvas.width = Math.round(view.cssW * view.density)
    canvas.height = Math.round(view.cssH * view.density)
    this.tiles.dispose()
    this.tiles = new Tiles(this.parts.fixed, Math.round(TILE * view.scale))
    const band = (old: HTMLCanvasElement, art: Art, w: number, h: number, scale: number, foot: number) => {
      letGo(old)
      const [next, ctx] = makeCanvas(w * scale, h * scale)
      ctx.setTransform(next.width / w, 0, 0, next.height / h, 0, foot * scale)
      paint(ctx, art)
      return next
    }
    // The distance is hazy, so it's kept smaller than it's shown.
    this.sky = band(this.sky, skyArt(path.mood, view.w, view.h), view.w, view.h, view.scale * 0.6, 0)
    this.far = band(this.far, farArt(path.mood), FAR.width, FAR.height, view.scale * 0.75, FAR.height)
    this.middle = band(this.middle, middleArt(path.mood), MIDDLE.width, MIDDLE.height, view.scale * 0.85, MIDDLE.height)
    this.sprites()
  }

  private sprites(): void {
    const { scale, density } = this.view
    const { mood, things, pieces } = this.path
    this.atlas.dispose()
    this.atlas = new Atlas()
    const add = (name: string, make: () => Art) => {
      if (!this.atlas.has(name)) this.atlas.add(name, make(), scale)
    }
    for (const name of POSE_NAMES) add(name, () => poseArt(name))
    for (let i = 0; i < RUN_FRAMES; i++) add(`run${i}`, () => runArt(i))
    add('leaf', () => LEAF_ART)
    add('acorn', () => acorn())
    for (let i = 0; i < 4; i++) {
      add(`loose${i}`, () => looseLeaf(i))
      add(`front${i}`, () => frontArt(i, mood))
    }
    add('puff', () => [flat(scallop(0, 0, 13, 11, 6, 3), palette.snow, 0.75)])
    add('drop', () => [flat('M0 -11Q9 2 6 8Q0 14 -6 8Q-9 2 0 -11Z', this.c.waterLight)])
    add('spark', () => [flat('M0 -13Q2 -2 13 0Q2 2 0 13Q-2 2 -13 0Q-2 -2 0 -13Z', mix('honey', 'snow', 0.4))])
    add('bubble', bubble)
    add('gold', goldenAcorn)
    add('glow', () => [light(0, 0, 200, 1.7)])
    for (let i = 0; i < 3; i++) add(`plant${i}`, () => placed(planted(i), 0, 0, { scale: 1.15 }))
    const gifts: Record<GiftKind, () => Art> = { apple, chick: () => beings.chick(), lantern: () => lantern() }
    const wish: Record<GiftKind, () => Art> = { apple, chick: () => placed(beings.chick(), 0, 28), lantern: () => lantern(false) }
    const person = (who: string) => {
      if (who === 'pigeon') ([0, 1, 2] as const).forEach((i) => add(`pigeon${i}`, () => beings.pigeon(i)))
      const make = PEOPLE[who]
      if (!make) return
      add(`${who}0`, () => make(false))
      add(`${who}1`, () => make(true))
    }
    for (const guest of GUESTS[mood]) person(guest.sprite.slice(0, -1))
    if (this.path.waters.some((w) => w.look === 'leaves')) {
      const [dark, middle, pale] = this.c.close.leaf
      add('canopy', () => [paper(scallop(0, 0, 130, 88, 13, 4), dark, 3), paper(scallop(-26, -18, 88, 50, 11, 6), middle, 2), paper(scallop(-40, -38, 40, 18, 7, 8), pale, 1)])
    }
    things.forEach((t, i) => {
      switch (t.kind) {
        case 'snail': add('snail', beings.snail); break
        case 'pile': add(t.big ? 'pile1' : 'pile0', () => pile(t.big, 4)); break
        case 'conkers': add('conker', beings.conker); break
        case 'badger':
          add('badger0', () => beings.badger(0))
          add('badger1', () => beings.badger(1))
          add('badger2', () => beings.badger(0, true))
          break
        case 'critter': person(t.who); break
        case 'gift': add(`gift-${t.what}`, gifts[t.what]); break
        case 'friend':
          person(t.who)
          if (t.who === 'pigeon') {
            add('nest', nest)
            person('chick')
          }
          add(`thought-${t.wants}`, () => beings.thought(wish[t.wants]()))
          break
        case 'hare': ([0, 1, 2] as const).forEach((k) => add(`hare${k}`, () => beings.hare(k))); break
        case 'flight': add('greatLeaf', greatLeaf); break
        case 'snag': add('snag', () => snag(this.c.close)); break
        case 'cone': add('cone', cone); break
        case 'curtain': add(`curtain${i}`, () => curtain(t.width, t.height, this.c.close, i)); break
      }
    })
    for (const p of pieces) if (moves(p)) add(`piece${p.id}`, () => pieceArt(p, mood))
    for (const name of ['left', 'right', 'jump'] as const) {
      const by = ((name === 'jump' ? this.pads.big : this.pads.r) / 100) * density
      this.atlas.add(`pad-${name}`, padArt(name, false), by)
      this.atlas.add(`pad-${name}-on`, padArt(name, true), by)
    }
    this.atlas.add('pad-glow', [flat(disc(0, 0, 126, 3, 0.01), palette.honey, 0.75)], (this.pads.r / 100) * density)
    this.atlas.bake()
  }

  /** Bytes of bitmap held, all told. */
  get memory(): number {
    const own = [this.canvas, this.sky, this.far, this.middle].reduce((sum, c) => sum + c.width * c.height * 4, 0)
    return own + this.atlas.size + this.tiles.size
  }

  dispose(): void {
    this.tiles.dispose()
    this.atlas.dispose()
    for (const canvas of [this.sky, this.far, this.middle, this.canvas]) letGo(canvas)
  }

  /** Where a place in the wood is on the screen, in CSS pixels. */
  onScreen(x: number, y: number): Spot {
    const k = this.view.scale / this.view.density
    return { x: (x - this.camera.x) * k, y: (y - this.camera.y) * k }
  }

  // --- What happens ---------------------------------------------------------------------------------------------

  private puff(sprite: string, count: number, x: number, y: number, how: { spread?: number; up?: number; across?: number; size?: number; weight?: number; life?: number } = {}): void {
    const { spread = 60, up = 160, across = 0, size = 1, weight = 500, life = 0.7 } = how
    const r = Math.random
    for (let i = 0; i < count; i++) {
      if (this.specks.length >= SPECKS) this.specks.shift()
      this.specks.push({
        sprite: sprite === 'loose' ? `loose${Math.floor(r() * 4)}` : sprite,
        x: x + (r() - 0.5) * spread,
        y: y - r() * spread * 0.3,
        vx: across + (r() - 0.5) * spread * 4,
        vy: -up * (0.5 + r() * 0.8),
        turn: r() * 6,
        spin: (r() - 0.5) * 7,
        life: life * (0.7 + r() * 0.6),
        age: 0,
        size: size * (0.7 + r() * 0.5),
        weight,
      })
    }
  }

  react({ kind, x, y, n }: WoodEvent, sim: Sim): void {
    switch (kind) {
      case 'jump':
        this.squash = -0.16
        this.puff('puff', 3, x, y, { spread: 40, up: 60, size: 0.8, life: 0.35 })
        break
      case 'land':
        this.squash = Math.min(0.26, 0.08 + n / 3600)
        if (n > 300) this.puff('puff', 4, x, y, { spread: 70, up: 50, size: 0.9, life: 0.4 })
        break
      case 'step':
        if (Math.random() < 0.3) this.puff('loose', 1, x, y, { up: 120, across: -sim.vx * 0.2, size: 0.6, life: 0.6 })
        break
      case 'acorn': this.puff('spark', 4, x, y, { up: 90, spread: 44, size: 0.8, life: 0.45, weight: 120 }); break
      case 'golden': this.puff('spark', 14, x, y, { up: 190, spread: 90, size: 1.3, life: 0.95, weight: 160 }); break
      case 'pile': this.puff('loose', n ? 22 : 13, x, y - 20, { up: 430, spread: 130, across: sim.vx * 0.55, life: 1.15, weight: 640 }); break
      case 'splash': this.puff(n === 1 ? 'loose' : 'drop', 12, x, y, { up: 330, spread: 80, life: 0.7, weight: 900 }); break
      case 'bump': this.puff('loose', 5, x, y, { up: 220, life: 0.7 }); break
      case 'conker': this.puff('puff', 5, x, y, { up: 120, life: 0.4 }); break
      case 'thanks': this.puff('spark', 9, x, y - 80, { up: 170, spread: 100, size: 1.1, life: 0.8, weight: 140 }); break
      case 'open': this.puff('loose', 16, x, y - 90, { up: 260, spread: 150, life: 0.9 }); break
      case 'help': this.puff('spark', 7, x, y - 60, { up: 120, spread: 130, life: 0.8, weight: 120 }); break
      case 'snail': this.puff('puff', 4, x, y, { up: 80, spread: 70, life: 0.35 }); break
      case 'grow': this.puff('loose', 8, x, y - 60 - n * 90, { up: 190, spread: 130, life: 1.1, weight: 260 }); break
      case 'grown': this.puff('spark', 14, x, y - 330, { up: 120, spread: 260, size: 1.2, life: 1.3, weight: 90 }); break
    }
  }

  // --- The camera -----------------------------------------------------------------------------------------------

  private follow(sim: Sim, x: number, y: number, dt: number): void {
    const { w, h } = this.view
    const { camera } = this
    const flying = sim.mode === 'fly' || sim.mode === 'ride'
    const planting = sim.mode === 'plant'
    const lead = planting ? 90 : flying ? w * 0.2 : sim.facing * w * 0.1 + clamp(sim.vx, -500, 700) * 0.22
    const ease = (rate: number) => (this.started ? 1 - Math.exp(-rate * dt) : 1)
    // Sliding, she's higher up the picture, so there's more hill to see below her.
    const downhill = sim.sliding || (!sim.grounded && sim.vx > 470)
    camera.foot += ((planting ? 0.6 : flying ? 0.5 : downhill ? 0.4 : h > w ? 0.56 : 0.63) - camera.foot) * ease(2.4)
    const { foot } = camera
    camera.ahead += (lead - camera.ahead) * ease(1.9)
    const wantX = Math.max(0, x + camera.ahead - w / 2)
    camera.x += (wantX - camera.x) * ease(7)
    // Up and down only when she has landed somewhere new, or is nearly out of sight: jumps don't rock the picture.
    // Falling, she's shown where she'll land.
    const below = sim.mode === 'free' && !sim.grounded && sim.vy > 120 ? sim.landing() : null
    const deck = sim.deck()
    const feet = deck !== null && deck - y < h * 0.36 ? deck : below === null ? y : clamp(below, y, y + h * 0.2)
    const off = feet - h * foot - camera.y
    const slack = h * 0.13
    if (!this.started || sim.grounded || below !== null || deck !== null || flying || planting || sim.mode === 'carried') camera.y += off * ease(flying ? 3 : 3.6)
    else if (Math.abs(off) > slack) camera.y += (off - Math.sign(off) * slack) * ease(9)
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
    const { ctx, view, camera, canvas } = this
    const x = sim.px + (sim.x - sim.px) * between
    const y = sim.py + (sim.y - sim.py) * between
    this.follow(sim, x, y, dt)
    // Whole pixels, so nothing shimmers.
    const exact = { x: camera.x, y: camera.y }
    camera.x = Math.round(camera.x * view.scale) / view.scale
    camera.y = Math.round(camera.y * view.scale) / view.scale

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    this.distance()
    this.tiles.draw(ctx, Math.round(camera.x * view.scale), Math.round(camera.y * view.scale), canvas.width, canvas.height, sim.mode === 'free' ? sim.facing : 1, 3)
    this.pieces(sim)
    this.things(sim)
    this.party(sim)
    this.hazel(sim, x, y, dt)
    this.front(x, y, dt)
    this.air(dt)
    this.drawPads(held, padsShown)
    camera.x = exact.x
    camera.y = exact.y
    this.cost = performance.now() - began
  }

  private distance(): void {
    const { ctx, view, camera, canvas } = this
    const { scale } = view
    const [W, H] = [canvas.width, canvas.height]
    ctx.drawImage(this.sky, 0, 0, W, H)
    const band = (image: HTMLCanvasElement, size: { width: number; height: number }, slow: number, foot: number, under: string) => {
      const [w, h] = [size.width * scale, size.height * scale]
      const y = Math.round(foot * scale - h)
      const k = image.width / w
      for (let x = Math.round(-((camera.x * slow * scale) % w)); x < W; x += Math.round(w)) {
        // Only the part on screen is copied.
        const from = Math.max(0, -x)
        const wide = Math.min(Math.round(w) - from, W - Math.max(0, x))
        if (wide > 0) ctx.drawImage(image, from * k, 0, Math.min(image.width - from * k, wide * k), image.height, Math.max(0, x), y, wide, Math.round(h))
      }
      const foothill = y + Math.round(h) - 1
      if (foothill < H) {
        ctx.fillStyle = under
        ctx.fillRect(0, foothill, W, H - foothill)
      }
    }
    // With less motion asked for, the two bands move as one, and slowly.
    const [a, b] = this.still ? [0.16, 0.16] : [0.16, 0.4]
    band(this.far, FAR, a, view.h * 0.76 - clamp(camera.y * 0.06, -90, 90), underFar(this.path.mood))
    band(this.middle, MIDDLE, b, view.h * 0.88 - clamp(camera.y * 0.16, -150, 190), underMiddle(this.path.mood))
  }

  private pieces(sim: Sim): void {
    for (const p of this.path.pieces) {
      const o = sim.offsets[p.id]
      if (!o || !sim.shown[p.id] || !moves(p)) continue
      const wobble = p.motion?.kind === 'wobble' ? o.s : 0
      const shake = wobble === 1 && !this.still ? Math.sin(o.t * 34) * 2.4 : 0
      this.put(`piece${p.id}`, p.x0 + o.dx + shake, (p.tops[0] ?? 0) + o.dy, { alpha: wobble === 2 ? clamp(1.3 - o.t * 1.4, 0, 1) : 1 })
    }
  }

  private things(sim: Sim): void {
    const { things } = this.path
    const t = this.clock
    const [left, right] = [this.camera.x - 420, this.camera.x + this.view.w + 420]
    for (let i = 0; i < things.length; i++) {
      const thing = things[i]
      const s = sim.state[i]
      if (!thing || !s) continue
      const x = s.x
      if ((x < left || x > right) && thing.kind !== 'gust' && thing.kind !== 'updraft') continue
      const sway = this.still ? 0 : Math.sin(t * 1.7 + thing.x * 0.02)
      switch (thing.kind) {
        case 'acorn':
          if (!s.s) this.put('acorn', x, thing.y + sway * 2, { turn: sway * 0.12 })
          else if (s.t < 0.28) this.put('acorn', x + (sim.x - x) * s.t * 3, thing.y - 60 * s.t, { alpha: 1 - s.t / 0.28, sx: 1.2, sy: 1.2 })
          break
        case 'golden':
          if (!s.s) this.put('gold', x, thing.y + sway * 5, { turn: sway * 0.1 })
          else if (s.t < 0.9) this.put('gold', x, thing.y - 130 * Math.sin(Math.min(1, s.t / 0.6) * 1.57), { alpha: clamp((0.9 - s.t) * 3, 0, 1), sx: 1.35, sy: 1.35 })
          break
        case 'snail': {
          const dip = s.s && s.t < 0.5 ? Math.sin(s.t * 13) * (0.5 - s.t) * 0.9 : 0
          this.put('snail', x, thing.y + 3, { sx: 1 + dip * 0.5, sy: 1 - dip })
          break
        }
        case 'pile': {
          // Lower after she's been through, then it settles back.
          const low = s.s ? clamp(1 - s.t / 5, 0, 1) * 0.45 : 0
          this.put(thing.big ? 'pile1' : 'pile0', x, thing.y + 6, { sy: 1 - low, sx: 1 + low * 0.25 })
          break
        }
        case 'badger':
          this.put(s.s ? 'badger2' : Math.floor(t * 4.5) % 2 ? 'badger1' : 'badger0', x, s.y + 3, { sx: s.vx <= 0 ? -1 : 1, sy: s.s && s.t < 0.3 ? 0.8 : 1 })
          break
        case 'critter': {
          const up = s.s ? Math.max(0, Math.sin(Math.min(1, s.t * 2.4) * Math.PI)) * 16 : 0
          this.put(`${thing.who}${s.s ? 1 : 0}`, x, thing.y + 3 - up)
          break
        }
        case 'gift':
          if (!s.s) {
            this.put('glow', x, thing.y, { alpha: 0.75, sx: 0.7, sy: 0.7 })
            this.put(`gift-${thing.what}`, x, thing.y + (thing.what === 'chick' ? 34 : 0) + sway * 4, { turn: thing.what === 'chick' ? 0 : sway * 0.1, sx: 1.25, sy: 1.25 })
          }
          break
        case 'friend': this.friend(sim, thing, s, sway); break
        case 'hare': this.hare(sim, s, thing.to); break
        case 'flight':
          if (sim.mode !== 'fly' && s.s !== 2) this.put('greatLeaf', x, thing.y + 4 + sway * 5, { turn: sway * 0.03 })
          break
        case 'cone': this.put('cone', x, s.y, { turn: sway * 0.05 }); break
        case 'snag': this.put('snag', x, thing.y + 5); break
        case 'gust': this.gust(thing, s.s ? sim.time % 4.4 : -1); break
        case 'updraft':
          if (thing.x + thing.width < left || thing.x > right) break
          for (let k = 0; k < 9; k++) {
            const u = this.still ? k / 9 : (t * 0.22 + k * 0.111) % 1
            this.put(`loose${k % 4}`, x + thing.width * (0.5 + 0.42 * Math.sin(k * 2.4 + u * 5)), thing.y - thing.height * u, { turn: this.still ? k : k + t * 1.6, alpha: Math.min(1, u * 6, (1 - u) * 5), sx: 1.15, sy: 1.15 })
          }
          break
      }
    }
    for (const c of sim.conkers) if (c.alive) this.put('conker', c.x, c.y - 32, { turn: c.roll })
  }

  /** Wind, as long pale strokes and hurrying leaves. */
  private gust(thing: Extract<Thing, { kind: 'gust' }>, beat: number): void {
    const { ctx, view, camera } = this
    if (beat < 0 || thing.x + thing.width < camera.x || thing.x > camera.x + view.w) return
    const t = this.clock
    const strength = clamp(Math.min(beat * 3, (2.2 - beat) * 3), 0, 1)
    const { scale } = view
    const dir = Math.sign(thing.push)
    const at = (u: number) => (dir > 0 ? thing.x + thing.width * u : thing.x + thing.width * (1 - u))
    ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale)
    ctx.strokeStyle = palette.snow
    ctx.lineCap = 'round'
    ctx.lineWidth = 7
    for (let k = 0; k < 6; k++) {
      const u = this.still ? k / 6 : (t * 0.55 + k * 0.37) % 1
      const [x, y] = [at(u), thing.y - thing.height * ((k * 0.17 + 0.08) % 1)]
      ctx.globalAlpha = 0.6 * strength * Math.min(1, u * 5, (1 - u) * 5)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + dir * 80, y - 16, x + dir * 150, y + 2)
      ctx.quadraticCurveTo(x + dir * 190, y + 10, x + dir * 180, y - 14)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    for (let k = 0; k < 4; k++) {
      const u = this.still ? k / 4 : (t * 0.8 + k * 0.27) % 1
      this.put(`loose${k}`, at(u), thing.y - thing.height * (0.2 + k * 0.2) + (this.still ? 0 : Math.sin(t * 5 + k) * 16), { turn: this.still ? k : t * 6 + k, alpha: strength * Math.min(1, u * 5, (1 - u) * 5) })
    }
  }

  private friend(sim: Sim, thing: Extract<Thing, { kind: 'friend' }>, s: ThingState, sway: number): void {
    const hop = s.s && s.t < 1.4 ? Math.abs(Math.sin(s.t * 6.2)) * 20 * (1 - s.t / 1.4) : 0
    const { x, y } = thing
    if (thing.who === 'pigeon') {
      this.put('nest', x - 40, y - 14)
      if (s.s) this.put('chick1', x - 74, y - 24 - hop)
      const flying = sim.mode === 'ride'
      const [px, py] = flying ? [sim.x - 6, sim.y + 78] : s.s === 2 ? [s.x - 230, s.y + 60] : [x + 30, y + 2]
      this.put(flying ? (Math.floor(this.clock * 5) % 2 ? 'pigeon1' : 'pigeon2') : 'pigeon0', px, py - (flying ? 0 : hop))
      if (!s.s) this.put('thought-chick', x + 92, y - 150 + sway * 3, { sx: 1.12, sy: 1.12 })
      return
    }
    this.put(`${thing.who}${s.s ? 1 : 0}`, x, y + 3 - hop, { sx: -1 })
    if (!s.s) this.put(`thought-${thing.wants}`, x + 6, y - 96 + sway * 3, { sx: 1.12, sy: 1.12 })
    else if (thing.wants === 'apple') this.put('gift-apple', x - 78, y - 22, { sx: 0.9, sy: 0.9 })
    else this.put(`gift-${thing.wants}`, x - 104, y - 40, { sx: 1.1, sy: 1.1 })
  }

  private hare(sim: Sim, s: ThingState, to: number): void {
    const moving = Math.abs(s.vx) > 60
    const bound = (s.x / 210) % 1
    const stretched = bound > 0.2 && bound < 0.75
    const home = s.x >= to - 2
    // Sitting, he looks back to see if she's coming.
    const back = !moving && (sim.x < s.x || home)
    const cheer = sim.mode === 'plant' && sim.modeTime > PLANT.grown && sim.modeTime < PLANT.grown + 0.8 ? Math.abs(Math.sin((sim.modeTime - PLANT.grown) * 7.8)) * 26 : 0
    const beckon = back && !home && !this.still ? Math.max(0, Math.sin(this.clock * 5)) * 7 : 0
    const up = (moving ? Math.sin(bound * Math.PI) * 46 : 0) + cheer + beckon
    this.put(moving ? (stretched ? 'hare1' : 'hare0') : 'hare2', s.x, s.y + 3 - up, { sx: back ? -1 : 1 })
    if (sim.mode === 'plant') return
    const [mx, my] = moving ? (stretched ? [118, -72] : [98, -80]) : [66, -96]
    this.put('acorn', s.x + (back ? -mx : mx), s.y - up + my, { sx: 1.15, sy: 1.15, turn: 0.3 })
  }

  /** The planting, and everyone who comes to see it. */
  private party(sim: Sim): void {
    if (sim.mode !== 'plant') return
    const { finish, mood } = this.path
    const m = sim.modeTime
    GUESTS[mood].forEach((guest, i) => {
      const arrive = clamp((m - 0.6 - i * 0.35) / 1.4, 0, 1)
      if (arrive <= 0) return
      const from = guest.dx < 0 ? -700 : 760
      const walk = arrive < 1 ? Math.abs(Math.sin(arrive * 22)) * 14 : 0
      const cheer = m > PLANT.grown && m < PLANT.grown + 1 ? Math.abs(Math.sin((m - PLANT.grown - i * 0.08) * 6.3)) * 24 : 0
      this.put(m > PLANT.grown ? guest.after : guest.sprite, finish.x + from + (guest.dx - from) * (1 - (1 - arrive) * (1 - arrive)), finish.y + 4 - walk - cheer, { sx: guest.flip ? -1 : 1 })
    })
    const x = finish.x + 110
    if (m > PLANT.stop * 0.6 && m < PLANT.pat) {
      const fall = clamp((m - PLANT.drop + 0.28) / 0.28, 0, 1)
      this.put('acorn', finish.x + 46 + (x - finish.x - 46) * fall, finish.y - 42 + 38 * fall * fall, { sx: 1.1, sy: 1.1, alpha: clamp((PLANT.pat - m) / 0.4, 0, 1) })
    }
    const stage = PLANT.grow.reduce((last, at, i) => (m >= at ? i : last), -1)
    if (stage < 0) return
    const since = m - (PLANT.grow[stage] ?? 0)
    const grown = 1 - Math.pow(1 - clamp(since / 0.95, 0, 1), 3)
    if (stage === 2) this.put('glow', x, finish.y - 330, { alpha: grown * 0.8, sx: 2.3, sy: 2.3 })
    if (stage && since < 0.25) this.put(`plant${stage - 1}`, x, finish.y - 4, { alpha: 1 - since / 0.25 })
    const breathe = this.still ? 0 : Math.sin(this.clock * 1.4) * 0.006
    const size = (stage ? 0.42 : 0.1) + (1 - (stage ? 0.42 : 0.1)) * grown
    this.put(`plant${stage}`, x, finish.y - 4, { sx: size * (1 - breathe), sy: size * (1 + breathe), alpha: clamp(since * 6, 0, 1) })
  }

  private pose(sim: Sim): string {
    if (sim.mode === 'plant') {
      const m = sim.modeTime
      return m < PLANT.stop * 0.6 ? 'idle' : m < PLANT.sprout ? 'plant' : m < PLANT.grown ? 'breathe' : 'happy'
    }
    if (sim.mode === 'carried') return 'happy'
    if (sim.stun > 0) return 'bump'
    if (sim.mode === 'ride' || sim.mode === 'fly') return 'ride'
    if (sim.gliding) return 'glide'
    if (!sim.grounded) return sim.vy < -60 ? 'up' : 'down'
    if (sim.sliding) return 'slide'
    // The drawing is chosen by distance run, so her feet never skate.
    if (Math.abs(sim.vx) > 45) return `run${Math.floor(this.stride * RUN_FRAMES) % RUN_FRAMES}`
    if (this.squash > 0.1) return 'land'
    if (sim.time % 4.3 > 4.15) return 'blink'
    return Math.floor(sim.time * 1.1) % 2 ? 'breathe' : 'idle'
  }

  private hazel(sim: Sim, x: number, y: number, dt: number): void {
    const { ctx, view, camera } = this
    const { facing, time } = sim
    if (sim.grounded) this.stride = (this.stride + (Math.abs(sim.vx) * dt) / 196) % 1
    this.squash *= Math.exp(-dt * 11)
    const pose = this.pose(sim)
    const flying = sim.mode === 'fly'

    // Leaning with the slope, the slide or the wind.
    let want = 0
    const under = sim.grounded ? this.path.pieces[sim.on] : undefined
    if (under && !under.motion) want = Math.atan2(topAt(under, x + 24) - topAt(under, x - 24), 48) * (sim.sliding ? 1 : 0.5)
    else if (sim.gliding) want = (this.still ? 0 : Math.sin(time * 2.6) * 0.07) + clamp(sim.vx / 440, -1, 1) * 0.08
    else if (flying) want = clamp(sim.vy / 1500, -0.2, 0.2)
    this.lean += (want - this.lean) * (1 - Math.exp(-dt * 14))
    if (flying) this.put('greatLeaf', x - 8, y + 14, { turn: this.lean })

    // Her tail: joints that each follow a little later than the one before.
    const away = flying || sim.mode === 'ride' || Math.abs(sim.vx) > 90
    const shape = !sim.grounded && sim.mode === 'free' ? (sim.vy < -120 ? TAILS.drop : TAILS.rise) : away ? TAILS.stream : TAILS.curl
    this.tail.forEach((joint, i) => {
      const [tx, ty] = shape[i] ?? [0, 0]
      const wave = this.still ? 0 : shape === TAILS.stream ? Math.sin(time * 13 - i * 0.9) * i * 2.1 : Math.sin(time * 1.9 - i * 0.7) * i * 1.3
      const rate = 1 - Math.exp(-dt * (19 - i * 2.4))
      joint[0] += (tx - joint[0]) * rate
      joint[1] += (ty + wave - joint[1]) * rate
    })
    const { scale } = view
    const [sx, sy] = [facing * (1 + this.squash * 0.6), 1 - this.squash]
    const [cos, sin] = [Math.cos(this.lean) * scale, Math.sin(this.lean) * scale]
    const [px, py] = [(x - camera.x) * scale, (y - camera.y) * scale]
    const lay = (dx: number, dy: number) => ctx.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, px + dx * scale, py + dy * scale)
    const whole = tailOutline(this.tail)
    lay(2.4, 3.6)
    ctx.globalAlpha = 0.16
    smooth(ctx, whole, shade.shadow)
    ctx.globalAlpha = 1
    lay(-1.1, -1.5)
    smooth(ctx, whole, TAIL_COLOURS.edge)
    lay(0, 0)
    smooth(ctx, whole, TAIL_COLOURS.back)
    smooth(ctx, tailOutline(this.tail, 0.55), TAIL_COLOURS.stripe)

    const how = { turn: this.lean, sx, sy }
    this.put(pose, x, y, how)
    if (pose === 'glide') this.put('leaf', x + facing * 14, y - 121, { ...how, turn: this.lean * 1.8 })
    if (sim.carrying) {
      const bob = Math.sin(this.stride * Math.PI * 2) * 3
      if (sim.carrying === 'chick') this.put('gift-chick', x + facing * 2, y - 114 + bob, how)
      else this.put(`gift-${sim.carrying}`, x + facing * 36, y - 52 + bob, how)
    }
    if (sim.mode === 'carried') {
      const m = sim.modeTime
      const size = Math.min(1, m * 7) * clamp((RESCUE - m) / 0.12, 0, 1)
      this.put('bubble', x, y - 58, { sx: size, sy: size })
    }
  }

  /** What stands in front of her: water, grass, and the leaves across secret places. */
  private front(x: number, y: number, dt: number): void {
    const { camera, view } = this
    const [left, right] = [camera.x - 80, camera.x + view.w + 80]
    for (const w of this.path.waters) {
      const [from, to] = [Math.max(w.x0 - 8, left), Math.min(w.x1 + 8, right)]
      if (to <= from || w.y > camera.y + view.h + 60) continue
      if (w.look === 'leaves') {
        for (let k = Math.floor((from - 60) / 170); k * 170 < to + 60; k++) this.put('canopy', k * 170, w.y + 90 + (k & 1) * 26)
        continue
      }
      this.crest(from, to, w.y - 8, 0, this.c.waterLight, 0.9)
      this.crest(from, to, w.y + 4, 2, this.c.water, 0.92)
      this.crest(from, to, w.y + 64, 4, mix(this.c.water, 'night', 0.18), 0.6)
    }
    for (const [name, fx, fy] of this.parts.front) {
      if (fx < left) continue
      if (fx > right) break
      this.put(name, fx, fy)
    }
    this.path.things.forEach((thing, i) => {
      if (thing.kind !== 'curtain' || thing.x + thing.width < left - 100 || thing.x > right + 100) return
      const inside = x > thing.x - 30 && x < thing.x + thing.width + 30 && y > thing.y - 20 && y - 60 < thing.y + thing.height + 40
      const shut = this.shut[i] ?? 1
      this.shut[i] = shut + ((inside ? 0.12 : 1) - shut) * (1 - Math.exp(-dt * 6))
      this.put(`curtain${i}`, thing.x, thing.y, { alpha: this.shut[i] })
    })
  }

  private crest(from: number, to: number, y: number, phase: number, colour: string, alpha: number): void {
    const { ctx, camera, view } = this
    const { scale } = view
    const bottom = camera.y + view.h + 10
    ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale)
    ctx.globalAlpha = alpha
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(from, bottom)
    ctx.lineTo(from, y)
    for (let at = Math.floor(from / 44) * 44; at < to; at += 44) {
      const swell = this.still ? 0 : Math.sin(this.clock * 1.5 + at * 0.05 + phase) * 3
      ctx.quadraticCurveTo(clamp(at + 22, from, to), y - 8 + swell, clamp(at + 44, from, to), y)
    }
    ctx.lineTo(to, bottom)
    ctx.closePath()
    ctx.fill()
    ctx.globalAlpha = 1
  }

  /** Leaves, drops and sparks. */
  private air(dt: number): void {
    let kept = 0
    for (const s of this.specks) {
      s.age += dt
      if (s.age > s.life) continue
      const drag = Math.exp(-dt * (s.sprite.startsWith('loose') ? 2.4 : 1))
      s.vy += s.weight * dt
      s.vx *= drag
      if (s.vy > 0) s.vy *= drag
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
    const one = (name: PadName, spot: Spot, on: boolean) => {
      const place = (key: string, size: number) => {
        const sprite = this.atlas.get(key)
        if (!sprite) return
        ctx.setTransform(size, 0, 0, size, spot.x * density, spot.y * density)
        ctx.drawImage(sprite.page, sprite.sx, sprite.sy, sprite.w, sprite.h, sprite.ox, sprite.oy, sprite.w, sprite.h)
      }
      ctx.globalAlpha = shown
      if (this.glow === name) place('pad-glow', (name === 'jump' ? this.pads.big / this.pads.r : 1) * (this.still ? 1 : 1 + 0.05 * Math.sin(this.clock * 3.2)))
      place(on ? `pad-${name}-on` : `pad-${name}`, on ? 0.95 : 1)
    }
    one('left', this.pads.left, held.dir < 0)
    one('right', this.pads.right, held.dir > 0)
    one('jump', this.pads.jump, held.jump)
    ctx.globalAlpha = 1
  }
}

/** A closed curve through the middles of these points: soft, and cheap enough to draw every frame. */
function smooth(ctx: CanvasRenderingContext2D, points: readonly XY[], colour: string): void {
  const at = (i: number): XY => points[i % points.length] ?? [0, 0]
  const [a, b] = [at(points.length - 1), at(0)]
  ctx.beginPath()
  ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
  for (let i = 0; i < points.length; i++) {
    const [p, q] = [at(i), at(i + 1)]
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
  }
  ctx.closePath()
  ctx.fillStyle = colour
  ctx.fill()
}
