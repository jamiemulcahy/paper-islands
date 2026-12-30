/** The three big pads: where they are, how they look, and which fingers are on them. */
import { disc } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, line, paper, placed, type Art } from '../../../art/sheets.ts'

export interface Spot {
  x: number
  y: number
}

export interface PadLayout {
  left: Spot
  right: Spot
  jump: Spot
  /** Radius of the running pads, and of the jumping one. */
  r: number
  big: number
}

/** In CSS pixels. On her iPad the pads are about 2.6 and 3.2 cm across. */
export function padLayout(w: number, h: number): PadLayout {
  const u = Math.min(1.15, Math.max(0.6, Math.min(w, h) / 768))
  const r = 68 * u
  const big = 84 * u
  const y = h - Math.max(118 * u, r + 24)
  return { left: { x: 30 * u + r, y }, right: { x: 30 * u + r * 3 + 16 * u, y }, jump: { x: w - 34 * u - big, y: y - 10 * u }, r, big }
}

export type PadName = 'left' | 'right' | 'jump'

/**
 * Which pad a finger is working. Near misses count. A finger already on the running pads keeps running wherever it
 * slides, and only the side of the middle it's on matters.
 */
export function padAt(layout: PadLayout, x: number, y: number, was: PadName | null): PadName | null {
  const middle = (layout.left.x + layout.right.x) / 2
  if (was === 'left' || was === 'right') {
    // A little stickiness in the middle, so a resting thumb doesn't dither.
    return x < middle + (was === 'left' ? 9 : -9) ? 'left' : 'right'
  }
  if (was === 'jump') return 'jump'
  const reach = layout.r * 1.5
  if (Math.abs(y - layout.left.y) < reach && x < layout.right.x + reach) return x < middle ? 'left' : 'right'
  if (Math.hypot(x - layout.jump.x, y - layout.jump.y) < layout.big * 1.5) return 'jump'
  return null
}

const INK = mix(palette.night, shade.woodDark, 0.15)

function disk(pressed: boolean): Art {
  return [
    flat(disc(0, 0, 100, 5, 0.012), pressed ? mix('honey', 'snow', 0.25) : palette.snow, pressed ? 0.95 : 0.78),
    line(disc(0, 0, 91, 6, 0.012), pressed ? mix('honey', 'ginger', 0.35) : mix('snow', 'haze', 0.75), 3.4, 0.8),
  ]
}

/** Drawn with a radius of 100. */
export function padArt(name: PadName, pressed: boolean): Art {
  if (name !== 'jump') {
    const side = name === 'left' ? -1 : 1
    return [...disk(pressed), ...placed([line('M-16 -30L18 0L-16 30', INK, 19)], side * 4, 0, { scaleX: side * 1.15, scaleY: 1.15 })]
  }
  // Her leaf with an arrow going up: jump, and hold on to float.
  const leaf = 'M0 30Q-10 20 -26 21Q-44 24 -60 14Q-52 6 -56 -4Q-42 -4 -36 -12Q-32 -24 -18 -22Q-10 -20 -7 -32L0 -40L7 -32Q10 -20 18 -22Q32 -24 36 -12Q42 -4 56 -4Q52 6 60 14Q44 24 26 21Q10 20 0 30Z'
  return [
    ...disk(pressed),
    line('M0 72L0 50', shade.woodDark, 7),
    ...placed([paper(leaf, mix('honey', 'ginger', 0.3), 1.4)], 0, 26, { scale: 1.02 }),
    line('M-26 -36L0 -64L26 -36', INK, 16),
  ]
}

export interface Held {
  dir: number
  jump: boolean
}

interface Finger {
  pad: PadName | null
  x: number
  y: number
  /** Order of arrival. The newest running finger wins. */
  order: number
}

const KEYS: Record<string, PadName> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ' ': 'jump' }

/**
 * Fingers and keys. A pointer that ends in any way at all lets go of its pad, and so does anything that could make
 * us miss the end of one.
 */
export class Controls {
  layout: PadLayout = padLayout(1024, 768)
  private fingers = new Map<number, Finger>()
  private keys = new Set<PadName>()
  private count = 0
  /** A finger or mouse on the wood itself, which Hazel follows. */
  private guide: number | null = null
  /** Called on every fresh press. */
  onPress: () => void = () => undefined

  attach(root: HTMLElement): () => void {
    const at = (event: PointerEvent) => {
      const box = root.getBoundingClientRect()
      return { x: event.clientX - box.left, y: event.clientY - box.top }
    }
    const down = (event: PointerEvent) => {
      // A primary touch means no other finger is down, whatever we may have missed.
      if (event.isPrimary) this.clear(false)
      const { x, y } = at(event)
      const pad = padAt(this.layout, x, y, null)
      this.fingers.set(event.pointerId, { pad, x, y, order: ++this.count })
      if (!pad && event.isPrimary) this.guide = event.pointerId
      this.onPress()
    }
    const move = (event: PointerEvent) => {
      const finger = this.fingers.get(event.pointerId)
      if (!finger) return
      const { x, y } = at(event)
      finger.x = x
      finger.y = y
      const pad = this.guide === event.pointerId ? null : padAt(this.layout, x, y, finger.pad)
      if (pad !== finger.pad) {
        finger.pad = pad
        finger.order = ++this.count
      }
    }
    const up = (event: PointerEvent) => {
      this.fingers.delete(event.pointerId)
      if (this.guide === event.pointerId) this.guide = null
    }
    // Old iOS can lose a pointer's end. The touch list always knows how many fingers are really there.
    const touches = (event: TouchEvent) => {
      if (event.touches.length === 0) this.clear(false)
    }
    const keydown = (event: KeyboardEvent) => {
      const key = KEYS[event.key]
      if (!key || event.metaKey || event.ctrlKey || event.altKey) return
      // Space on a button is for the button.
      if (event.key === ' ' && event.target instanceof Element && event.target.closest('button, [role="button"]')) return
      event.preventDefault()
      if (!event.repeat) this.onPress()
      this.keys.add(key)
    }
    const keyup = (event: KeyboardEvent) => {
      const key = KEYS[event.key]
      if (key) this.keys.delete(key)
    }
    const gone = () => this.clear()
    root.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('touchend', touches)
    window.addEventListener('touchcancel', touches)
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', gone)
    window.addEventListener('pagehide', gone)
    document.addEventListener('visibilitychange', gone)
    return () => {
      root.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('touchend', touches)
      window.removeEventListener('touchcancel', touches)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', gone)
      window.removeEventListener('pagehide', gone)
      document.removeEventListener('visibilitychange', gone)
      this.clear()
    }
  }

  clear(keys = true): void {
    this.fingers.clear()
    this.guide = null
    if (keys) this.keys.clear()
  }

  /** What's pressed now. `her` is where Hazel's middle is on the screen, for a finger or mouse that leads her. */
  read(her: Spot): Held {
    let [dir, order, pads] = [0, 0, false]
    let jump = this.keys.has('jump')
    for (const finger of this.fingers.values()) {
      if (!finger.pad) continue
      pads = true
      if (finger.pad === 'jump') jump = true
      else if (finger.order > order) {
        order = finger.order
        dir = finger.pad === 'left' ? -1 : 1
      }
    }
    if (!dir) dir = (this.keys.has('right') ? 1 : 0) - (this.keys.has('left') ? 1 : 0)
    const guide = this.guide === null || pads ? undefined : this.fingers.get(this.guide)
    if (guide) {
      const dx = guide.x - her.x
      if (Math.abs(dx) > this.layout.r * 0.55) dir = Math.sign(dx)
      if (her.y - guide.y > this.layout.r * 1.15) jump = true
    }
    return { dir, jump }
  }
}
