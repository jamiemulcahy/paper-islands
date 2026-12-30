import { expect, test } from 'vitest'
import { Controls } from './pads.ts'

/** A stand-in for the page: only the listening matters here. */
function controls() {
  const heard = new Map<string, (event: unknown) => void>()
  const target = { addEventListener: (kind: string, does: (event: unknown) => void) => heard.set(kind, does), removeEventListener: () => undefined }
  Object.assign(globalThis, { window: target, document: target, Element: Object })
  const made = new Controls()
  made.attach(target as unknown as HTMLElement)
  const key = (kind: 'keydown' | 'keyup') => heard.get(kind)?.({ key: 'ArrowUp', target: null, preventDefault: () => undefined })
  return { made, press: () => key('keydown'), release: () => key('keyup') }
}

test('a hop let go and pressed again between two looks is seen as two, and the car never slows for it', () => {
  const { made, press, release } = controls()
  press()
  expect(made.read()).toEqual({ go: false, hop: true })
  expect(made.read()).toEqual({ go: false, hop: true })
  release()
  press()
  expect(made.read()).toEqual({ go: true, hop: false })
  expect(made.read()).toEqual({ go: false, hop: true })
  release()
  expect(made.read()).toEqual({ go: false, hop: false })
})

test('the quickest tap still counts once', () => {
  const { made, press, release } = controls()
  press()
  release()
  expect(made.read().hop).toBe(true)
  expect(made.read().hop).toBe(false)
})
