import type { Point } from '../../../core/index.ts'
import { WINDOWS } from '../logic.ts'

interface House {
  /** Middle of the front, standing on y. */
  x: number
  y: number
  width: number
  /** Middles of its windows, on the stage. */
  panes: Point[]
}

/** Eight houses in a row. All have an attic window and two below; one bigger one has three. */
const PLOTS: [x: number, y: number, width: number][] = [
  [338, 700, 132], [484, 686, 122], [626, 698, 132], [772, 688, 124], [924, 698, 158], [1078, 686, 122], [1220, 698, 132], [1366, 688, 126],
]

export const HOUSES: readonly House[] = PLOTS.map(([x, y, width]) => {
  const below = width > 140 ? [-46, 0, 46] : [-28, 28]
  return { x, y, width, panes: [...below.map((dx) => ({ x: x + dx, y: y - 36 })), { x, y: y - 84 }] }
})

/** The order they light in: along the street, house by house. */
export const PANES: readonly Point[] = HOUSES.flatMap((house) => house.panes).slice(0, WINDOWS)
