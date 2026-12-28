export interface Point {
  x: number
  y: number
}

/** Every scene is drawn in these units, whatever the screen. */
export const STAGE = { width: 1600, height: 1000 } as const

/** Paint backgrounds this big: portrait tablets see far above and below the stage, wide laptops see past the sides. */
export const BLEED = { x: -1400, y: -1500, width: 4400, height: 4000 } as const

/** Smallest tappable size. About 2 cm across on a 9.7-inch iPad held in landscape. */
export const MIN_TARGET = 160

/** Keep tappable things above this line: wrists rest on the bottom edge. */
export const LOWEST_TARGET = 920

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Screen pixels to stage units, for a stage fitted ("meet") and centred in `box`. */
export function screenToStage(clientX: number, clientY: number, box: Box): Point {
  const scale = Math.min(box.width / STAGE.width, box.height / STAGE.height) || 1
  return {
    x: (clientX - box.left - (box.width - STAGE.width * scale) / 2) / scale,
    y: (clientY - box.top - (box.height - STAGE.height * scale) / 2) / scale,
  }
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** The closest of `targets` within `reach`, or null. The usual way to do a forgiving snap. */
export function nearest<T extends Point>(at: Point, targets: readonly T[], reach: number): T | null {
  let best: T | null = null
  let bestDistance = reach
  for (const target of targets) {
    const d = distance(at, target)
    if (d <= bestDistance) {
      best = target
      bestDistance = d
    }
  }
  return best
}
