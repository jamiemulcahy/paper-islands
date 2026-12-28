import { STAGE } from '../../core/index.ts'
import type { Spot } from './view/pads.ts'

/** Screen pixels to stage units, for what's drawn on the stage over the moving wood. */
export function toStage({ x, y }: Spot): Spot & { scale: number } {
  const { clientWidth: w, clientHeight: h } = document.documentElement
  const scale = Math.min(w / STAGE.width, h / STAGE.height) || 1
  return { x: (x - (w - STAGE.width * scale) / 2) / scale, y: (y - (h - STAGE.height * scale) / 2) / scale, scale }
}
