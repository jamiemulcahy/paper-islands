import { memo } from 'react'
import { mix, shade } from './palette.ts'

export interface PaperProps {
  d: string
  fill: string
  /**
   * How far the sheet stands off what's behind it. 0 lies flat, 2 is a small piece, 5 a wall, 9 a whole hill.
   * The shadow is drawn as stacked shapes, not a filter, so it's cheap to move.
   */
  lift?: number
  /** The pale cut edge that catches the light, upper left. */
  edge?: boolean
  /** Shadow strength, 1 as normal. */
  shadow?: number
  opacity?: number
  transform?: string
}

/** One sheet of cut paper: soft shadow to the lower right, a thin lit edge, flat colour. Everything is made of these. */
export const Paper = memo(function Paper({ d, fill, lift = 2, edge = true, shadow = 1, opacity, transform }: PaperProps) {
  return (
    <g transform={transform} opacity={opacity}>
      {lift > 0 && (
        <g fill={shade.shadow}>
          <path d={d} transform={`translate(${lift * 1.9} ${lift * 2.8})`} opacity={0.07 * shadow} />
          <path d={d} transform={`translate(${lift * 1.2} ${lift * 1.8})`} opacity={0.09 * shadow} />
          <path d={d} transform={`translate(${lift * 0.6} ${lift * 0.9})`} opacity={0.13 * shadow} />
        </g>
      )}
      {edge && <path d={d} fill={mix(fill, '#ffffff', 0.32)} transform="translate(-1.1 -1.5)" />}
      <path d={d} fill={fill} />
    </g>
  )
})
