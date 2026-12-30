/** Paper drawn once into bitmaps, then only copied. That is what keeps an old iPad smooth. */
import { paint, times, type Art, type Matrix, type Sheet } from '../art/sheets.ts'

export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

const boxes = new WeakMap<Sheet, Box>()

/** Roughly how much room a sheet needs, shadow and all. Curves are measured by their handles, which is never too small. */
export function sheetBox(sheet: Sheet): Box {
  const known = boxes.get(sheet)
  if (known) return known
  const box: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const { m } = sheet
  const see = (x: number, y: number) => {
    const [px, py] = [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
    box.x0 = Math.min(box.x0, px)
    box.y0 = Math.min(box.y0, py)
    box.x1 = Math.max(box.x1, px)
    box.y1 = Math.max(box.y1, py)
  }
  if (sheet.light) {
    const [x, y, r, ry] = sheet.light
    for (const [dx, dy] of [[-r, -ry], [r, -ry], [-r, ry], [r, ry]] as const) see(x + dx, y + dy)
  } else {
    let [x, y] = [0, 0]
    for (const [, command = '', rest = ''] of sheet.d.matchAll(/([MLHVQTCAZmlhvqtcaz])([^MLHVQTCAZmlhvqtcaz]*)/g)) {
      const n = (rest.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number)
      const upper = command.toUpperCase()
      const own = command !== upper
      const size = { M: 2, L: 2, T: 2, H: 1, V: 1, Q: 4, C: 6, A: 7, Z: 0 }[upper] ?? 0
      for (let i = 0; size && i + size <= n.length; i += size) {
        const [sx, sy] = own ? [x, y] : [0, 0]
        if (upper === 'H') x = sx + (n[i] ?? 0)
        else if (upper === 'V') y = sy + (n[i] ?? 0)
        else if (upper === 'A') {
          const r = (n[i] ?? 0) * 0.5
          see(x - r, y - r)
          see(x + r, y + r)
          x = sx + (n[i + 5] ?? 0)
          y = sy + (n[i + 6] ?? 0)
          see(x - r, y - r)
          see(x + r, y + r)
        } else {
          for (let k = 0; k < size; k += 2) see(sx + (n[i + k] ?? 0), sy + (n[i + k + 1] ?? 0))
          x = sx + (n[i + size - 2] ?? 0)
          y = sy + (n[i + size - 1] ?? 0)
        }
        see(x, y)
      }
    }
  }
  const pad = 2 + sheet.line * 0.5 * Math.hypot(m[0], m[1])
  box.x0 -= pad
  box.y0 -= pad
  box.x1 += pad + sheet.lift * 2
  box.y1 += pad + sheet.lift * 3
  boxes.set(sheet, box)
  return box
}

export function artBox(art: Art): Box {
  const box: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (const sheet of art) {
    const b = sheetBox(sheet)
    box.x0 = Math.min(box.x0, b.x0)
    box.y0 = Math.min(box.y0, b.y0)
    box.x1 = Math.max(box.x1, b.x1)
    box.y1 = Math.max(box.y1, b.y1)
  }
  return box
}

export function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width))
  canvas.height = Math.max(1, Math.ceil(height))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  return [canvas, ctx]
}

/** Old Safari keeps a canvas's memory until it's told the canvas is empty. */
export function letGo(canvas: HTMLCanvasElement): void {
  canvas.width = canvas.height = 0
}

export interface Sprite {
  page: HTMLCanvasElement
  /** Place on the page, in pixels. */
  sx: number
  sy: number
  w: number
  h: number
  /** From the art's 0,0 to its top left corner, in pixels. */
  ox: number
  oy: number
}

const PAGE = 1536

/** Every small picture for one path, packed onto a few pages. */
export class Atlas {
  private wanted = new Map<string, { art: Art; scale: number }>()
  private pages: HTMLCanvasElement[] = []
  private sprites = new Map<string, Sprite>()

  add(name: string, art: Art, scale: number): void {
    this.wanted.set(name, { art, scale })
  }

  has(name: string): boolean {
    return this.wanted.has(name)
  }

  /** Draws everything. Call again after the iPad has thrown the pictures away. */
  bake(): void {
    this.pages.forEach(letGo)
    this.pages = []
    this.sprites.clear()
    const items = [...this.wanted].map(([name, { art, scale }]) => {
      const box = artBox(art)
      return { name, art, scale, box, w: Math.ceil((box.x1 - box.x0) * scale) + 4, h: Math.ceil((box.y1 - box.y0) * scale) + 4 }
    })
    items.sort((a, b) => b.h - a.h)
    // Shelves, tallest first. Work out every page before drawing, so each canvas is only as tall as it needs to be.
    let [page, x, y, shelf] = [0, 0, 0, 0]
    const heights: number[] = []
    const spots = items.map((item) => {
      if (x + item.w > PAGE && x > 0) {
        x = 0
        y += shelf
        shelf = 0
      }
      if (y + item.h > PAGE && y > 0) {
        page++
        x = y = shelf = 0
      }
      const spot = { page, x, y }
      x += item.w
      shelf = Math.max(shelf, item.h)
      heights[page] = Math.max(heights[page] ?? 0, y + shelf)
      return spot
    })
    const widths = heights.map((_, i) => Math.max(...items.map((item, k) => (spots[k]?.page === i ? (spots[k]?.x ?? 0) + item.w : 0))))
    const contexts = heights.map((height, i) => {
      const [canvas, ctx] = makeCanvas(widths[i] ?? PAGE, height)
      this.pages.push(canvas)
      return ctx
    })
    items.forEach((item, i) => {
      const spot = spots[i]
      const ctx = spot && contexts[spot.page]
      const canvas = spot && this.pages[spot.page]
      if (!spot || !ctx || !canvas) return
      const { box, scale } = item
      ctx.setTransform(scale, 0, 0, scale, spot.x + 2 - box.x0 * scale, spot.y + 2 - box.y0 * scale)
      paint(ctx, item.art)
      this.sprites.set(item.name, { page: canvas, sx: spot.x, sy: spot.y, w: item.w, h: item.h, ox: box.x0 * scale - 2, oy: box.y0 * scale - 2 })
    })
  }

  get(name: string): Sprite | undefined {
    return this.sprites.get(name)
  }

  /** Bytes held. */
  get size(): number {
    return this.pages.reduce((sum, page) => sum + page.width * page.height * 4, 0)
  }

  dispose(): void {
    this.pages.forEach(letGo)
    this.pages = []
    this.sprites.clear()
  }
}

/** Something fixed in the wood, drawn into whichever tiles it touches. Later ones lie on top. */
export interface Fixed {
  box: Box
  art(): Art
}

/** Side of a tile, in wood units. */
export const TILE = 512
/** The most tiles ever kept. A screenful is 12 at worst. */
const MOST = 20

interface Tile {
  col: number
  row: number
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  /** What's still to be drawn. */
  todo: Fixed[]
  used: number
}

/** The still parts of the wood, cut into squares that are drawn just before she reaches them and reused behind her. */
export class Tiles {
  private tiles = new Map<string, Tile>()
  private spare: Tile[] = []
  private clock = 0
  private empty = new Set<string>()

  constructor(
    private readonly fixed: readonly Fixed[],
    /** Pixels along the side of a tile: a whole number, so tiles meet without a seam. */
    readonly side: number,
  ) {}

  private want(col: number, row: number): Tile | null {
    const key = `${col},${row}`
    if (this.empty.has(key)) return null
    let tile = this.tiles.get(key)
    if (!tile) {
      const box: Box = { x0: col * TILE, y0: row * TILE, x1: (col + 1) * TILE, y1: (row + 1) * TILE }
      const todo = this.fixed.filter(({ box: b }) => b.x1 > box.x0 && b.x0 < box.x1 && b.y1 > box.y0 && b.y0 < box.y1)
      if (!todo.length) {
        this.empty.add(key)
        return null
      }
      tile = this.spare.pop() ?? this.oldest()
      if (!tile) {
        const [canvas, ctx] = makeCanvas(this.side, this.side)
        tile = { col, row, canvas, ctx, todo, used: 0 }
      }
      Object.assign(tile, { col, row, todo })
      const scale = this.side / TILE
      tile.ctx.setTransform(1, 0, 0, 1, 0, 0)
      tile.ctx.clearRect(0, 0, this.side, this.side)
      tile.ctx.setTransform(scale, 0, 0, scale, -box.x0 * scale, -box.y0 * scale)
      this.tiles.set(key, tile)
    }
    tile.used = this.clock
    return tile
  }

  private oldest(): Tile | undefined {
    if (this.tiles.size < MOST) return undefined
    let [key, best]: [string, Tile | undefined] = ['', undefined]
    for (const [k, tile] of this.tiles) if (tile.used < this.clock && (!best || tile.used < best.used)) [key, best] = [k, tile]
    if (best) this.tiles.delete(key)
    return best
  }

  private work(tile: Tile): void {
    const next = tile.todo.shift()
    if (!next) return
    const box: Box = { x0: tile.col * TILE, y0: tile.row * TILE, x1: (tile.col + 1) * TILE, y1: (tile.row + 1) * TILE }
    const { box: room } = next
    const within = room.x0 >= box.x0 && room.x1 <= box.x1 && room.y0 >= box.y0 && room.y1 <= box.y1
    const touches = (sheet: Sheet) => {
      const b = sheetBox(sheet)
      return b.x1 > box.x0 && b.x0 < box.x1 && b.y1 > box.y0 && b.y0 < box.y1
    }
    paint(tile.ctx, within ? next.art() : next.art().filter(touches))
  }

  /**
   * Copies the visible tiles, finishing any that aren't ready, then spends up to `budget` milliseconds on the ones
   * `ahead` of her.
   */
  draw(ctx: CanvasRenderingContext2D, left: number, top: number, w: number, h: number, ahead: number, budget: number): void {
    this.clock++
    const { side } = this
    const [c0, c1] = [Math.floor(left / side), Math.floor((left + w - 1) / side)]
    const [r0, r1] = [Math.floor(top / side), Math.floor((top + h - 1) / side)]
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const tile = this.want(col, row)
        if (!tile) continue
        while (tile.todo.length) this.work(tile)
        ctx.drawImage(tile.canvas, col * side - left, row * side - top)
      }
    }
    const start = performance.now()
    const next: [number, number][] = []
    const column = ahead >= 0 ? c1 + 1 : c0 - 1
    for (let row = r0; row <= r1; row++) next.push([column, row])
    // One row above or below, whichever edge is nearer.
    const down = top + h - r1 * side > side * 0.6
    for (let col = c0; col <= c1; col++) next.push([col, down ? r1 + 1 : r0 - 1])
    for (const [col, row] of next) {
      if (this.tiles.size >= MOST && !this.tiles.has(`${col},${row}`) && !this.stale()) break
      const tile = this.want(col, row)
      while (tile?.todo.length) {
        if (performance.now() - start > budget) return
        this.work(tile)
      }
    }
  }

  private stale(): boolean {
    for (const tile of this.tiles.values()) if (tile.used < this.clock - 1) return true
    return false
  }

  get size(): number {
    return (this.tiles.size + this.spare.length) * this.side * this.side * 4
  }

  dispose(): void {
    for (const tile of [...this.tiles.values(), ...this.spare]) letGo(tile.canvas)
    this.tiles.clear()
    this.spare = []
  }
}

/** Moves a piece of art to a place in the wood. `room` is a generous box round it, so nothing is drawn before it's needed. */
export function fixedArt(make: () => Art, x: number, y: number, room: Box, scale = 1): Fixed {
  let made: Art | null = null
  const by: Matrix = [scale, 0, 0, scale, x, y]
  return {
    art: () => (made ??= make().map((sheet) => ({ ...sheet, m: times(by, sheet.m) }))),
    box: { x0: x + room.x0 * scale, y0: y + room.y0 * scale, x1: x + room.x1 * scale, y1: y + room.y1 * scale },
  }
}
