import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Controls, padAt, padLayout } from './pads.ts'

const layout = padLayout(1024, 768)
const nobody = { x: 5000, y: 5000 }

describe('the pads', () => {
  it.each([[1024, 768], [768, 1024], [1280, 800], [390, 844], [844, 390]])('fit on a %i by %i screen without touching', (w, h) => {
    const { left, right, jump, r, big } = padLayout(w, h)
    expect(left.x - r).toBeGreaterThan(0)
    expect(right.x - left.x).toBeGreaterThan(2 * r)
    expect(jump.x - right.x).toBeGreaterThan(r + big)
    expect(jump.x + big).toBeLessThan(w)
    expect(jump.y + big).toBeLessThan(h)
    expect(r).toBeGreaterThan(36)
  })
  it('counts a near miss', () => {
    expect(padAt(layout, layout.right.x + layout.r * 1.3, layout.right.y, null)).toBe('right')
    expect(padAt(layout, layout.jump.x - layout.big * 1.3, layout.jump.y, null)).toBe('jump')
    expect(padAt(layout, 512, 200, null)).toBe(null)
  })
  it('keeps a running finger running wherever it slides', () => {
    expect(padAt(layout, layout.right.x, 100, 'left')).toBe('right')
    expect(padAt(layout, 0, 100, 'right')).toBe('left')
  })
})

describe('fingers', () => {
  // The parts of the page Controls uses, and nothing else.
  const listeners = new Map<string, ((event: unknown) => void)[]>()
  const target = {
    addEventListener: (type: string, fn: (event: unknown) => void) => listeners.set(type, [...(listeners.get(type) ?? []), fn]),
    removeEventListener: () => undefined,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  }
  const was = { window: globalThis.window, document: globalThis.document }
  const fire = (type: string, event: object = {}) => listeners.get(type)?.forEach((fn) => fn(event))
  const finger = (type: string, pointerId: number, x: number, y: number) => fire(type, { pointerId, clientX: x, clientY: y, isPrimary: pointerId === 1 })
  let controls: Controls
  beforeEach(() => {
    listeners.clear()
    Object.assign(globalThis, { window: target, document: target })
    controls = new Controls()
    controls.attach(target as unknown as HTMLElement)
  })
  afterEach(() => Object.assign(globalThis, was))

  it('runs and jumps with two thumbs, and each lets go by itself', () => {
    finger('pointerdown', 1, layout.right.x, layout.right.y)
    finger('pointerdown', 2, layout.jump.x, layout.jump.y)
    expect(controls.read(nobody)).toEqual({ dir: 1, jump: true })
    finger('pointerup', 1, 0, 0)
    expect(controls.read(nobody)).toEqual({ dir: 0, jump: true })
    finger('pointerup', 2, 0, 0)
    expect(controls.read(nobody)).toEqual({ dir: 0, jump: false })
  })
  it('turns round when a thumb slides across', () => {
    finger('pointerdown', 1, layout.right.x, layout.right.y)
    finger('pointermove', 1, layout.left.x, layout.left.y)
    expect(controls.read(nobody).dir).toBe(-1)
  })
  it.each(['pointercancel', 'pointerup'])('stops on %s', (type) => {
    finger('pointerdown', 1, layout.right.x, layout.right.y)
    finger(type, 1, 0, 0)
    expect(controls.read(nobody).dir).toBe(0)
  })
  it.each(['blur', 'visibilitychange', 'pagehide'])('stops on %s', (type) => {
    finger('pointerdown', 1, layout.right.x, layout.right.y)
    fire(type)
    expect(controls.read(nobody).dir).toBe(0)
  })
  it('stops when the last touch ends, even if the pointer never said so', () => {
    finger('pointerdown', 1, layout.right.x, layout.right.y)
    fire('touchend', { touches: [] })
    expect(controls.read(nobody).dir).toBe(0)
  })
})
