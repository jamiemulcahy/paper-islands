import { memo } from 'react'
import { mix, shade } from '../../../art/palette.ts'
import { Halo } from '../../../art/scenery.tsx'
import type { Art } from './sheets.ts'

/** The same cut paper as the moving wood, as SVG. For still scenes. */
export const PaperArt = memo(function PaperArt({ art }: { art: Art }) {
  return art.map((sheet, i) => {
    const { m, lift, d } = sheet
    if (sheet.light) {
      const [x, y, r, ry] = sheet.light
      return (
        <g key={i} transform={`matrix(${m.join(' ')})`}>
          <Halo x={x} y={y} r={r} ry={ry} strength={sheet.alpha * 2} />
        </g>
      )
    }
    const look = (colour: string) => (sheet.line ? { fill: 'none', stroke: colour, strokeWidth: sheet.line, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const } : { fill: colour })
    const at = (dx: number, dy: number) => `matrix(${m[0]} ${m[1]} ${m[2]} ${m[3]} ${m[4] + dx} ${m[5] + dy})`
    return (
      <g key={i} opacity={sheet.alpha === 1 ? undefined : sheet.alpha}>
        {lift > 0 && [[1.9, 2.8, 0.07], [1.2, 1.8, 0.09], [0.6, 0.9, 0.13]].map(([x = 0, y = 0, opacity], k) => <path key={k} d={d} transform={at(x * lift, y * lift)} opacity={opacity} {...look(shade.shadow)} />)}
        {sheet.edge && <path d={d} transform={at(-1.1, -1.5)} {...look(mix(sheet.fill, '#ffffff', 0.32))} />}
        <path d={d} transform={at(0, 0)} {...look(sheet.fill)} />
      </g>
    )
  })
})
