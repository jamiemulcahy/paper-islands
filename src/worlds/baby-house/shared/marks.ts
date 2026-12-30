import { distance, type Point } from '../../../core/index.ts'

export interface Mark extends Point {
  id: number
  size: number
  /** Moves with the head, rather than the body. */
  head: boolean
}

/** Rubs out whatever is within `reach`. Returns the same list if that's nothing. */
export function rub<T extends Point>(marks: readonly T[], at: Point, reach: number): readonly T[] {
  const left = marks.filter((mark) => distance(mark, at) > reach)
  return left.length === marks.length ? marks : left
}
export const makeMarks = (places: readonly (readonly [x: number, y: number, size: number])[]): readonly Mark[] => places.map(([x, y, size], id) => ({ id, x, y, size, head: y < -190 }))
/** From the stage to the baby's own coordinates. */
export const inside = (at: Point, baby: Point & { scale: number }): Point => ({ x: (at.x - baby.x) / baby.scale, y: (at.y - baby.y) / baby.scale })
