/** Two big pads: one to fly up, one to puff. The whole screen works them, so she needn't look: left half flies, right half puffs. */
import { disc } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, line, placed, type Art } from '../../../art/sheets.ts'
import type { Point } from '../../../core/index.ts'
import type { Held } from '../sim/sim.ts'

export type PadName = keyof Held
export const PAD_NAMES = ['wing', 'flame'] as const satisfies readonly PadName[]

export interface PadLayout {
  wing: Point
  flame: Point
  /** Radius of each. */
  r: number
  w: number
}

/** In CSS pixels. On an iPad they're about 3.3 cm across. */
export function padLayout(w: number, h: number): PadLayout {
  const u = Math.min(1.15, Math.max(0.62, Math.min(w, h) / 768))
  const r = 86 * u
  const y = h - Math.max(124 * u, r + 24)
  return { wing: { x: 36 * u + r, y }, flame: { x: w - 36 * u - r, y }, r, w }
}
export const padAt = ({ w }: PadLayout, x: number): PadName => (x < w / 2 ? 'wing' : 'flame')

const INK = mix(palette.night, shade.woodDark, 0.15)

/** Drawn with a radius of 100. */
export function padArt(name: PadName, pressed: boolean): Art {
  const disk = [
    flat(disc(0, 0, 100, 5, 0.012), pressed ? mix('honey', 'snow', 0.25) : palette.snow, pressed ? 0.95 : 0.82),
    line(disc(0, 0, 91, 6, 0.012), pressed ? mix('honey', 'ginger', 0.35) : mix('snow', 'haze', 0.75), 3.4, 0.8),
  ]
  if (name === 'wing')
    // A wing, and which way it takes her.
    return [
      ...disk,
      ...placed([flat('M10 6Q26 -62 -8 -132Q-26 -122 -44 -128Q-54 -104 -80 -104Q-82 -78 -106 -70Q-90 -48 -98 -30Q-60 -34 -16 10Z', mix('honey', 'ginger', 0.3)), line('M4 4Q18 -62 -8 -130M-2 2Q-20 -70 -44 -126M-6 4Q-40 -60 -80 -102M-10 6Q-56 -36 -104 -70', mix('berry', 'ginger', 0.3), 6)], 16, 46, { scale: 0.7 }),
      line('M50 40L50 -36M26 -14L50 -40L74 -14', INK, 14),
    ]
  const flame = 'M0 62Q-46 56 -44 10Q-42 -16 -22 -30Q-20 -10 -6 -8Q-18 -44 14 -70Q12 -42 30 -24Q48 -4 44 22Q38 58 0 62Z'
  return [...disk, flat(flame, mix('berry', 'honey', 0.3)), ...placed([flat(flame, palette.honey)], 1, 20, { scale: 0.64 }), ...placed([flat(flame, mix('honey', 'snow', 0.7))], 1, 38, { scale: 0.34 })]
}

const KEYS: Record<string, PadName> = { ArrowUp: 'wing', ArrowLeft: 'wing', ' ': 'flame', ArrowRight: 'flame' }

/** Fingers and keys. A pointer that ends in any way at all lets go, and so does anything that could make us miss the end of one. */
export class Controls {
  layout: PadLayout = padLayout(1024, 768)
  private fingers = new Map<number, PadName>()
  private keys = new Set<PadName>()
  /** Pressed since last asked, so even the quickest tap counts. */
  private tapped = new Set<PadName>()
  /** Somewhere in the picture was touched. It's a press on that side's pad too, so nothing going by can get in her way. */
  onTouch: (x: number, y: number) => void = () => undefined
  /** Called on every fresh press. */
  onPress: (pad: PadName) => void = () => undefined

  attach(root: HTMLElement): () => void {
    const press = (pad: PadName) => {
      this.tapped.add(pad)
      this.onPress(pad)
    }
    const down = (event: PointerEvent) => {
      // A primary touch means no other finger is down, whatever we may have missed.
      if (event.isPrimary) this.clear(false)
      const box = root.getBoundingClientRect()
      const [x, y] = [event.clientX - box.left, event.clientY - box.top]
      const pad = padAt(this.layout, x)
      // On the pad itself it's only a press, whatever is going by behind it.
      const { [pad]: middle, r } = this.layout
      if (Math.hypot(x - middle.x, y - middle.y) > r) this.onTouch(x, y)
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
    const held = { wing: on('wing'), flame: on('flame') }
    this.tapped.clear()
    return held
  }
}
