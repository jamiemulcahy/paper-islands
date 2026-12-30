/**
 * Cut paper as plain data, so one drawing can be painted into a bitmap for a moving scene or shown as SVG in a still one.
 * It matches <Paper> from the shared art: stacked soft shadows to the lower right, a thin lit edge, flat colour.
 */
import { mix, palette, shade } from './palette.ts'

/** a b c d e f, as in canvas and SVG. */
export type Matrix = readonly [number, number, number, number, number, number]
export const STILL: Matrix = [1, 0, 0, 1, 0, 0]

export interface Sheet {
  d: string
  fill: string
  lift: number
  edge: boolean
  alpha: number
  m: Matrix
  /** Drawn as a line this wide instead of filled. */
  line: number
  /** A pool of light instead of a shape: x, y, radius, and how flat. */
  light?: readonly [number, number, number, number]
}

export type Art = readonly Sheet[]

export const paper = (d: string, fill: string, lift = 2, alpha = 1): Sheet => ({ d, fill, lift, edge: true, alpha, m: STILL, line: 0 })
/** No shadow and no edge: markings, or shapes joined to the one behind. */
export const flat = (d: string, fill: string, alpha = 1): Sheet => ({ d, fill, lift: 0, edge: false, alpha, m: STILL, line: 0 })
export const line = (d: string, colour: string, width: number, alpha = 1): Sheet => ({ d, fill: colour, lift: 0, edge: false, alpha, m: STILL, line: width })
export const light = (x: number, y: number, r: number, strength = 1, ry = r): Sheet => ({
  d: '', fill: palette.honey, lift: 0, edge: false, alpha: Math.min(1, 0.5 * strength), m: STILL, line: 0, light: [x, y, r, ry],
})

export function times(a: Matrix, b: Matrix): Matrix {
  return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]
}

/** Moves, turns (degrees) and scales. A negative scaleX turns it to face the other way. */
export function placed(art: Art, x: number, y: number, how: { scale?: number; scaleX?: number; scaleY?: number; turn?: number } = {}): Art {
  const { scale = 1, turn = 0 } = how
  const { scaleX = scale, scaleY = scale } = how
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  const by: Matrix = [c * scaleX, s * scaleX, -s * scaleY, c * scaleY, x, y]
  return art.map((sheet) => ({ ...sheet, m: times(by, sheet.m) }))
}

/** Everything that would stick out past one end comes in again at the other, so the band can repeat. */
export function around(width: number, items: readonly [x: number, reach: number, art: Art][]): Art {
  return items.flatMap(([x, reach, art]) => [
    ...placed(art, x, 0),
    ...(x + reach > width ? placed(art, x - width, 0) : []),
    ...(x - reach < 0 ? placed(art, x + width, 0) : []),
  ])
}

export const FALLOFF = [[0, 1], [0.12, 0.92], [0.26, 0.7], [0.42, 0.43], [0.58, 0.22], [0.74, 0.09], [0.88, 0.02], [1, 0]] as const

const rgba = (hex: string, alpha: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${alpha})`

/** Lamplight on a canvas: the same fall-off as <Halo>. */
export function paintLight(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ry: number, colour: string, alpha: number): void {
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
  for (const [at, strength] of FALLOFF) fade.addColorStop(at, rgba(colour, strength * alpha))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, ry / r)
  ctx.fillStyle = fade
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.restore()
}

/** Reading a shape from its text is slow, and many are painted into several tiles. */
const paths = new WeakMap<Sheet, Path2D>()
function pathOf(sheet: Sheet): Path2D {
  let path = paths.get(sheet)
  if (!path) paths.set(sheet, (path = new Path2D(sheet.d)))
  return path
}

const SHADOWS = [[1.9, 2.8, 0.07], [1.2, 1.8, 0.09], [0.6, 0.9, 0.13]] as const

/** Paints with whatever transform the canvas already has. */
export function paint(ctx: CanvasRenderingContext2D, art: Art): void {
  for (const sheet of art) {
    const { m, lift, alpha } = sheet
    if (sheet.light) {
      ctx.save()
      ctx.transform(...m)
      paintLight(ctx, sheet.light[0], sheet.light[1], sheet.light[2], sheet.light[3], sheet.fill, alpha)
      ctx.restore()
      continue
    }
    const path = pathOf(sheet)
    // Shadows and edges fall the same way whatever the piece is doing.
    const lay = (dx: number, dy: number, colour: string, strength: number) => {
      ctx.save()
      ctx.translate(dx, dy)
      ctx.transform(...m)
      ctx.globalAlpha *= strength
      if (sheet.line) {
        ctx.strokeStyle = colour
        ctx.lineWidth = sheet.line
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke(path)
      } else {
        ctx.fillStyle = colour
        ctx.fill(path)
      }
      ctx.restore()
    }
    if (lift > 0) for (const [x, y, strength] of SHADOWS) lay(x * lift, y * lift, shade.shadow, strength * alpha)
    if (sheet.edge) lay(-1.1, -1.5, mix(sheet.fill, '#ffffff', 0.32), alpha)
    lay(0, 0, sheet.fill, alpha)
  }
}
