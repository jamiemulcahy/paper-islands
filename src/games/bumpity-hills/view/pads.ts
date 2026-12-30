/** Two big pads: one to go, one to hop. The whole screen works them, so she needn't look: left half goes, right half hops. */
import { disc } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, line, placed, type Art } from '../../../art/sheets.ts'
import type { Point } from '../../../core/index.ts'
import type { Held } from '../sim/sim.ts'

export interface PadLayout {
  go: Point
  hop: Point
  /** Radius of each. */
  r: number
  w: number
}

/** In CSS pixels. On her iPad they're about 3.3 cm across. */
export function padLayout(w: number, h: number): PadLayout {
  const u = Math.min(1.15, Math.max(0.62, Math.min(w, h) / 768))
  const r = 86 * u
  const y = h - Math.max(124 * u, r + 24)
  return { go: { x: 36 * u + r, y }, hop: { x: w - 36 * u - r, y }, r, w }
}

export type PadName = 'go' | 'hop'
export const padAt = ({ w }: PadLayout, x: number): PadName => (x < w / 2 ? 'go' : 'hop')

const INK = mix(palette.night, shade.woodDark, 0.15)

/** Drawn with a radius of 100. */
export function padArt(name: PadName, pressed: boolean): Art {
  const disk = [
    flat(disc(0, 0, 100, 5, 0.012), pressed ? mix('honey', 'snow', 0.25) : palette.snow, pressed ? 0.95 : 0.8),
    line(disc(0, 0, 91, 6, 0.012), pressed ? mix('honey', 'ginger', 0.35) : mix('snow', 'haze', 0.75), 3.4, 0.8),
  ]
  if (name === 'go') return [...disk, ...placed([line('M-34 -36L2 0L-34 36M8 -36L44 0L8 36', INK, 19)], -4, 0)]
  // A spring, with somewhere to go.
  return [...disk, line('M-30 62L30 62M-28 50L28 38L-28 24L28 10L-28 -4', mix(palette.berry, 'plum', 0.1), 10), line('M0 -8L0 -58M-28 -38L0 -64L28 -38', INK, 15)]
}

const KEYS: Record<string, PadName> = { ArrowRight: 'go', ArrowLeft: 'go', ArrowUp: 'hop', ' ': 'hop' }

/** Fingers and keys. A pointer that ends in any way at all lets go, and so does anything that could make us miss the end of one. */
export class Controls {
  layout: PadLayout = padLayout(1024, 768)
  private fingers = new Map<number, PadName>()
  private keys = new Set<PadName>()
  /** Pressed since last asked, so even the quickest tap counts. */
  private tapped = new Set<PadName>()
  private hopping = false
  /** Something in the picture was touched: return true and it isn't a press on a pad as well. */
  onTouch: (x: number, y: number) => boolean = () => false
  /** Called on every fresh press. */
  onPress: () => void = () => undefined

  attach(root: HTMLElement): () => void {
    const press = (pad: PadName) => {
      this.tapped.add(pad)
      this.onPress()
    }
    const down = (event: PointerEvent) => {
      // A primary touch means no other finger is down, whatever we may have missed.
      if (event.isPrimary) this.clear(false)
      const box = root.getBoundingClientRect()
      const [x, y] = [event.clientX - box.left, event.clientY - box.top]
      const pad = padAt(this.layout, x)
      // On the pad itself it's always a press, whoever is driving past behind it.
      const { [pad]: middle, r } = this.layout
      if (Math.hypot(x - middle.x, y - middle.y) > r && this.onTouch(x, y)) return
      this.fingers.set(event.pointerId, pad)
      press(pad)
    }
    const up = (event: PointerEvent) => this.fingers.delete(event.pointerId)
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
      if (!event.repeat) press(key)
      this.keys.add(key)
    }
    const keyup = (event: KeyboardEvent) => {
      const key = KEYS[event.key]
      if (key) this.keys.delete(key)
    }
    const gone = () => this.clear()
    root.addEventListener('pointerdown', down)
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
    if (keys) {
      this.keys.clear()
      this.tapped.clear()
    }
  }

  /** What's pressed now, or was for a moment since this was last asked. */
  read(): Held {
    const on = (pad: PadName) => this.tapped.has(pad) || this.keys.has(pad) || [...this.fingers.values()].includes(pad)
    // Let go and pressed again since last asked: that's a new hop, so there has to be a gap for it to be seen.
    const again = this.hopping && this.tapped.has('hop')
    const held = { go: on('go') || again, hop: on('hop') && !again }
    this.tapped.clear()
    if (again) this.tapped.add('hop')
    this.hopping = held.hop
    return held
  }
}
