import { memo } from 'react'
import { disc, slab } from '../../../art/cut.ts'
import { mix, palette } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Card } from '../../../art/scenery.tsx'
import type { Placed } from '../logic.ts'
import { IcedButton } from './IcedButton.tsx'

const DICE: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}

/** One box of the ten-frame. */
const CELL = 54

/** Dice patterns up to six, then a ten-frame filled along the top row first. */
function layout(target: number) {
  const dice = DICE[target]
  if (dice) return { frame: false, dots: dice.map(([x, y]) => [88 + x * 62, 13 + y * 57] as const), r: 25, numeral: -98 }
  return { frame: true, dots: Array.from({ length: target }, (_, i) => [-55 + (i % 5) * CELL, 6 + (i < 5 ? -CELL : CELL) / 2] as const), r: 21, numeral: target > 9 ? -143 : -140 }
}

const waiting = mix('haze', 'dusk', 0.35)

/** The visitor's card, around 0,0: a numeral, and the same number as dots. Each button that lands turns a dot into a tiny biscuit wearing it. */
export const Order = memo(function Order({ target, placed, glow }: { target: number; placed: readonly Placed[]; glow: boolean }) {
  const { frame, dots, r, numeral } = layout(target)
  const next = dots.findIndex((_, slot) => !placed.some((button) => button.slot === slot))
  return (
    <g data-order={target} data-lit={placed.filter((button) => button.slot < target).length}>
      <Card width={404} height={228} seed={3} />
      <text x={numeral} y={target > 9 ? 37 : frame ? 60 : 66} textAnchor="middle" fontSize={target > 9 ? 90 : frame ? 152 : 190} fontWeight={700} fill={palette.night}>
        {target}
      </text>
      {frame && (
        <g fill="none" stroke={mix('haze', 'snow', 0.3)} strokeWidth={4}>
          <path d={slab(-82, 6 - CELL, CELL * 5, CELL * 2, 3, 0.004)} />
          <path d={`M-82 6H${CELL * 5 - 82}${[1, 2, 3, 4].map((i) => `M${CELL * i - 82} ${6 - CELL}V${6 + CELL}`).join('')}`} />
        </g>
      )}
      {dots.map(([x, y], slot) => {
        const button = placed.find((one) => one.slot === slot)
        return (
          <g key={slot} transform={`translate(${x} ${y})`}>
            <g className="fade" fill={palette.honey} style={{ opacity: glow && slot === next ? 1 : 0 }}>
              <path d={disc(0, 0, r * 1.62, 3)} opacity={0.45} />
              <path d={disc(0, 0, r * 1.3, 5)} />
            </g>
            <path d={disc(0, 0, r * 0.86, slot + 2, 0.02)} fill={waiting} />
            {button && (
              <g key={button.id} className="arrive">
                <Paper d={disc(0, 0, r * 1.26, slot + 4, 0.015)} fill={mix('ginger', 'honey', 0.2)} lift={1.5} />
                <g transform={`scale(${r / 58})`}>
                  <IcedButton icing={button.icing} lift={1.5} />
                </g>
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
})
