/** The shape of a path: ground, platforms, water and everything on it. Pure data, built with a small pen. y points down; heights are given upwards. */

/** How a platform is drawn. How it behaves is in the other fields. */
export type Look = 'earth' | 'roof' | 'branch' | 'bough' | 'log' | 'stone' | 'pad' | 'leaf' | 'raft' | 'plank' | 'door' | 'stump'

export type Motion =
  /** Rises while she stands on it, waits, and sinks back when she's gone. */
  | { kind: 'lift'; rise: number }
  /** Slides gently from side to side. */
  | { kind: 'drift'; reach: number; seconds: number }
  /** Sags under her, then drops away for a moment. */
  | { kind: 'wobble' }
  /** Sets off when she steps on, and carries her along the stream to `to`. */
  | { kind: 'raft'; to: number }

export interface Piece {
  id: number
  x0: number
  x1: number
  /** Height of the top every GRID units from x0. */
  tops: Float32Array
  /** Thickness, or 0 for ground that goes down for ever. */
  thick: number
  /** Can be jumped up through, and has no sides. */
  oneWay: boolean
  look: Look
  motion?: Motion
  /** Leaves so slippery that she slides along. */
  slick: boolean
  /** A good place to be brought back to. */
  safe: boolean
  /** Only there once she has fallen a few times at this water. */
  help?: number
  seed: number
}

export interface Water {
  x0: number
  x1: number
  y: number
  look: 'brook' | 'leaves'
}

export type CritterKind = 'dormouse' | 'frog' | 'glowworm' | 'owlet' | 'ladybird' | 'toad' | 'duck' | 'moth'
export type GiftKind = 'apple' | 'chick' | 'lantern'
export type FriendKind = 'hedgehog' | 'pigeon' | 'mole'

export type Thing =
  | { kind: 'acorn'; x: number; y: number }
  /** Three on each path. `n` says which of the three pictures it fills in. */
  | { kind: 'golden'; x: number; y: number; n: number }
  | { kind: 'snail'; x: number; y: number }
  | { kind: 'pile'; x: number; y: number; big: boolean }
  /** Conkers roll left from here as far as `to`. */
  | { kind: 'conkers'; x: number; y: number; to: number; every: number }
  | { kind: 'badger'; x: number; y: number; from: number; to: number }
  /** A wind that comes and goes. It slows her on the ground and pushes her in the air. */
  | { kind: 'gust'; x: number; y: number; width: number; height: number; push: number }
  /** Rising leaves. Glide into them to float up. */
  | { kind: 'updraft'; x: number; y: number; width: number; height: number }
  | { kind: 'critter'; who: CritterKind; x: number; y: number; note?: number }
  | { kind: 'gift'; what: GiftKind; x: number; y: number }
  | { kind: 'friend'; who: FriendKind; x: number; y: number; wants: GiftKind; door?: number; flight?: readonly (readonly [number, number])[] }
  /** Runs ahead with the acorn from here to the end. She can't lose him. */
  | { kind: 'hare'; x: number; y: number; to: number }
  /** A great leaf to fly on, as far as `to`, then down to `landY`. */
  | { kind: 'flight'; x: number; y: number; to: number; landY: number }
  /** A low bough in the way. Jump it, or be nudged back once. */
  | { kind: 'snag'; x: number; y: number }
  /** A big pine cone bobbing on a thread, in the way of anyone flying. */
  | { kind: 'cone'; x: number; y: number }
  | { kind: 'sign'; x: number; y: number; shows: 'plant' | 'nest' | 'leaf' | 'raft' }
  /** Leaves hanging in front of a secret place. They part when she's behind them. */
  | { kind: 'curtain'; x: number; y: number; width: number; height: number }
  | { kind: 'tree'; x: number; y: number; type: number; scale: number }

export type Mood = 'meadow' | 'treetops' | 'stream'

export interface Path {
  id: string
  mood: Mood
  start: { x: number; y: number }
  /** Where the acorn is planted. */
  finish: { x: number; y: number }
  pieces: readonly Piece[]
  waters: readonly Water[]
  things: readonly Thing[]
  /** Dark places under the ground: [x0, x1, top, bottom]. */
  hollows: readonly (readonly [number, number, number, number])[]
  /** Highest and lowest places the camera should ever show. */
  top: number
  bottom: number
}

export const GRID = 10

export function topAt(piece: Piece, x: number): number {
  const { tops } = piece
  const at = Math.min(tops.length - 1.001, Math.max(0, (x - piece.x0) / GRID))
  const i = Math.floor(at)
  const a = tops[i] ?? 0
  return a + ((tops[i + 1] ?? a) - a) * (at - i)
}

/** Things placed relative to one stretch of ground: dx from its start, heights above its start. */
export interface Stretch {
  /** A platform. `h` is the height of its top. */
  ledge(dx: number, width: number, h: number, look?: Look, more?: Partial<Pick<Piece, 'motion' | 'oneWay' | 'thick' | 'safe' | 'slick'>> & { rise?: number }): Stretch
  acorns(...at: (readonly [dx: number, h: number])[]): Stretch
  /** A row of acorns along an arc. */
  arc(dx: number, h: number, width: number, height: number, count: number): Stretch
  golden(n: number, dx: number, h: number): Stretch
  snail(dx: number, h?: number): Stretch
  pile(dx: number, big?: boolean): Stretch
  conkers(dx: number, back: number, every?: number): Stretch
  badger(dx: number, width: number): Stretch
  snag(dx: number, h?: number): Stretch
  cone(dx: number, h: number): Stretch
  critter(who: CritterKind, dx: number, h?: number, note?: number): Stretch
  gift(what: GiftKind, dx: number, h: number): Stretch
  sign(dx: number, shows: 'plant' | 'nest' | 'leaf' | 'raft', h?: number): Stretch
  gust(dx: number, width: number, h: number, height: number, push: number): Stretch
  updraft(dx: number, width: number, h: number, height: number): Stretch
  curtain(dx: number, width: number, h: number, height: number): Stretch
  tree(dx: number, type: number, scale?: number, h?: number): Stretch
  hollow(dx: number, width: number, top: number, bottom: number): Stretch
  thing(thing: Thing): Stretch
  /** Absolute position of a place in this stretch. */
  spot(dx: number, h: number): { x: number; y: number }
}

type Fill = (s: Stretch) => void

/** Draws a path from left to right. */
export class Trail {
  x = 0
  y = 0
  private pieces: Piece[] = []
  private waters: Water[] = []
  private things: Thing[] = []
  private hollows: [number, number, number, number][] = []
  /** The ground being drawn, as heights every GRID units. */
  private open: { x0: number; tops: number[]; slick: boolean } | null = null
  private groundLook: 'earth' | 'bough'

  constructor(
    readonly id: string,
    readonly mood: Mood,
    look: 'earth' | 'bough' = 'earth',
  ) {
    this.groundLook = look
  }

  /** From here on, solid ground or high boughs. */
  on(look: 'earth' | 'bough'): this {
    this.close()
    this.groundLook = look
    return this
  }

  get lastPiece(): number {
    return this.pieces.length - 1
  }

  /** Walks on for `length`, rising smoothly by `rise`. Lengths are multiples of GRID. */
  go(length: number, rise = 0, fill?: Fill, slick = false): this {
    if (this.open && this.open.slick !== slick) this.close()
    this.open ??= { x0: this.x, tops: [this.y], slick }
    const [x, y] = [this.x, this.y]
    const count = Math.round(length / GRID)
    for (let i = 1; i <= count; i++) {
      const t = i / count
      // Slides are straight; hills are rounded.
      this.open.tops.push(y - rise * (slick ? t : t * t * (3 - 2 * t)))
    }
    this.x += count * GRID
    this.y -= rise
    fill?.(this.stretch(x, y))
    return this
  }

  /** A sudden step up (or down, if negative). */
  step(rise: number): this {
    this.close()
    this.y -= rise
    return this
  }

  /** Something to jump over, with a stream or a bed of leaves below. */
  gap(width: number, { depth = 130, rise = 0, look = 'brook', help = true }: { depth?: number; rise?: number; look?: Water['look']; help?: boolean } = {}, fill?: Fill): this {
    this.close()
    const [x, y] = [this.x, this.y]
    const water = this.water(x, x + width, y + depth, look)
    fill?.(this.stretch(x, y))
    if (help) this.helpIn(water, y)
    this.x += width
    this.y -= rise
    return this
  }

  water(x0: number, x1: number, y: number, look: Water['look']): number {
    return this.waters.push({ x0, x1, y, look }) - 1
  }

  /** A raft ride down a stream that drops by `fall` at the end of each reach. Heights in `fill` are from the bank. */
  ride(width: number, depth: number, long: number, reaches: readonly (readonly [number, number])[], fall: number, fill?: Fill): this {
    this.close()
    const [x, y] = [this.x, this.y]
    reaches.forEach(([a, b], i) => this.water(x + a, x + b, y + depth + i * fall, 'brook'))
    this.add(x + 16, [y + depth - 36, y + depth - 36], long, { look: 'raft', thick: 40, oneWay: true, safe: false, motion: { kind: 'raft', to: x + width - 12 } })
    fill?.(this.stretch(x, y))
    this.x += width
    this.y += (reaches.length - 1) * fall
    return this
  }

  /** Stepping stones for this water, in every space between what's already there. */
  private helpIn(index: number, level: number): void {
    const water = this.waters[index]
    if (!water) return
    const inside = this.pieces
      .filter((p) => p.x1 > water.x0 && p.x0 < water.x1 && p.help === undefined && p.thick > 0)
      .map((p) => [p.x0, p.x1] as const)
      .sort((a, b) => a[0] - b[0])
    let from = water.x0
    const spaces: [number, number][] = []
    for (const [a, b] of inside) {
      if (a - from > 40) spaces.push([from, a])
      from = Math.max(from, b)
    }
    if (water.x1 - from > 40) spaces.push([from, water.x1])
    for (const [a, b] of spaces) {
      const count = Math.max(1, Math.round((b - a) / 260))
      for (let i = 0; i < count; i++) {
        const mid = a + ((b - a) * (i + 0.5)) / count
        const wide = Math.min(130, Math.max(60, Math.round((b - a) / GRID) * GRID))
        this.add(mid - wide / 2, [level + 24, level + 24], wide, { look: water.look === 'leaves' ? 'leaf' : 'stone', thick: 30, oneWay: true, safe: true, help: index })
      }
    }
  }

  private add(x0: number, ends: readonly [number, number], width: number, rest: Partial<Piece> & { look: Look }): Piece {
    const count = Math.max(1, Math.round(width / GRID))
    const tops = new Float32Array(count + 1)
    for (let i = 0; i <= count; i++) tops[i] = ends[0] + (ends[1] - ends[0]) * (i / count)
    const piece: Piece = { id: this.pieces.length, x0, x1: x0 + count * GRID, tops, thick: 40, oneWay: true, slick: false, safe: true, seed: this.pieces.length + 3, ...rest }
    this.pieces.push(piece)
    return piece
  }

  private close(): void {
    if (this.open && this.open.tops.length > 1) {
      const { x0, tops, slick } = this.open
      const bough = this.groundLook === 'bough'
      this.pieces.push({
        id: this.pieces.length,
        x0,
        x1: x0 + (tops.length - 1) * GRID,
        tops: Float32Array.from(tops),
        thick: bough ? 74 : 0,
        oneWay: false,
        slick,
        safe: true,
        look: this.groundLook,
        seed: this.pieces.length + 3,
      })
    }
    this.open = null
  }

  private stretch(x: number, y: number): Stretch {
    const { things } = this
    const put = (thing: Thing) => {
      things.push(thing)
      return s
    }
    /** On the ground, unless a height is given. */
    const on = (dx: number, h?: number) => ({ x: x + dx, y: h === undefined ? this.groundAt(x + dx, y) : y - h })
    const s: Stretch = {
      ledge: (dx, width, h, look = 'branch', { rise = 0, ...more } = {}) => {
        this.add(x + dx, [y - h, y - h - rise], width, { look, thick: look === 'roof' ? 90 : 40, oneWay: look !== 'roof' && look !== 'door', ...more, safe: more.safe ?? !more.motion })
        return s
      },
      acorns: (...at) => {
        at.forEach(([dx, h]) => put({ kind: 'acorn', x: x + dx, y: y - h }))
        return s
      },
      arc: (dx, h, width, height, count) => {
        for (let i = 0; i < count; i++) {
          const t = count > 1 ? i / (count - 1) : 0.5
          put({ kind: 'acorn', x: x + dx + width * t, y: y - h - height * 4 * t * (1 - t) })
        }
        return s
      },
      golden: (n, dx, h) => put({ kind: 'golden', n, x: x + dx, y: y - h }),
      snail: (dx, h) => put({ kind: 'snail', ...on(dx, h) }),
      pile: (dx, big = false) => put({ kind: 'pile', ...on(dx), big }),
      conkers: (dx, back, every = 2.6) => put({ kind: 'conkers', ...on(dx), to: x + dx - back, every }),
      badger: (dx, width) => put({ kind: 'badger', ...on(dx), from: x + dx, to: x + dx + width }),
      snag: (dx, h) => put({ kind: 'snag', ...on(dx, h) }),
      cone: (dx, h) => put({ kind: 'cone', x: x + dx, y: y - h }),
      critter: (who, dx, h, note) => put({ kind: 'critter', who, ...on(dx, h), note }),
      gift: (what, dx, h) => put({ kind: 'gift', what, x: x + dx, y: y - h }),
      sign: (dx, shows, h) => put({ kind: 'sign', ...on(dx, h), shows }),
      gust: (dx, width, h, height, push) => put({ kind: 'gust', x: x + dx, y: y - h, width, height, push }),
      updraft: (dx, width, h, height) => put({ kind: 'updraft', x: x + dx, y: y - h, width, height }),
      curtain: (dx, width, h, height) => put({ kind: 'curtain', x: x + dx, y: y - h, width, height }),
      tree: (dx, type, scale = 1, h) => put({ kind: 'tree', ...on(dx, h), type, scale }),
      hollow: (dx, width, top, bottom) => {
        this.hollows.push([x + dx, x + dx + width, y - top, y - bottom])
        return s
      },
      thing: put,
      spot: (dx, h) => ({ x: x + dx, y: y - h }),
    }
    return s
  }

  private groundAt(x: number, fallback: number): number {
    if (this.open && x >= this.open.x0) return this.open.tops[Math.round((x - this.open.x0) / GRID)] ?? fallback
    return fallback
  }

  /** Ends with a clearing to plant in. */
  finish(): Path {
    this.go(1300)
    const finish = { x: this.x - 760, y: this.y }
    this.close()
    // Pieces are looked up from left to right.
    const order = this.pieces.map((p) => p.id).sort((a, b) => (this.pieces[a]?.x0 ?? 0) - (this.pieces[b]?.x0 ?? 0))
    const place = new Map(order.map((id, i) => [id, i]))
    const pieces = order.map((id, i) => ({ ...(this.pieces[id] as Piece), id: i }))
    const things = this.things.map((t) => (t.kind === 'friend' && t.door !== undefined ? { ...t, door: place.get(t.door) } : t))
    let [top, bottom] = [0, 0]
    for (const piece of pieces) {
      for (const y of piece.tops) {
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
    return { id: this.id, mood: this.mood, start: { x: 420, y: 0 }, finish, pieces, waters: this.waters, things, hollows: this.hollows, top: top - 560, bottom: bottom + 420 }
  }
}
