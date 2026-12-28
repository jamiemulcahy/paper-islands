import { cut, slab, snowLine } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { SnowFoot } from '../../art/scenery.tsx'
import { useStore } from '../../core/index.ts'
import { MadeBiscuit } from './art/Biscuit.tsx'
import { savedBakery } from './saved.ts'

const SPOTS = [[-55, -222], [55, -222], [-55, -98], [55, -98]] as const

/** The last four biscuits she finished, on a little stand outside the bakery. */
export default function Keepsake() {
  const { finished } = useStore(savedBakery)
  if (!finished) return null
  return (
    <g data-keepsake="gingerbread-bakery" transform="scale(0.8)">
      <Paper d={cut([[-116, -296], [-98, -296], [-102, 6], [-122, 6]], 3)} fill={shade.woodDark} lift={2} />
      <Paper d={cut([[98, -296], [116, -296], [122, 6], [102, 6]], 4)} fill={shade.woodDark} lift={2} />
      <Paper d={slab(-106, -290, 212, 258, 5, 0.006)} fill={mix('pine', 'moss', 0.15)} lift={3} />
      {finished.map((made, i) => {
        const [x, y] = SPOTS[i] ?? [0, 0]
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(0.225)`}>
            <MadeBiscuit made={made} lift={8} />
          </g>
        )
      })}
      <Paper d={slab(-114, -168, 228, 13, 6)} fill={shade.woodLight} lift={2} />
      <Paper d={slab(-114, -44, 228, 13, 7)} fill={shade.woodLight} lift={2} />
      <Paper d={cut([[-134, -290], [0, -346], [134, -290], [122, -278], [-122, -278]], 4)} fill={mix('berry', 'plum', 0.2)} lift={3} />
      <Paper d={snowLine([[-134, -292], [-66, -322], [0, -350], [66, -322], [134, -292]], 22, 8)} fill={palette.snow} lift={1} />
      <SnowFoot width={270} />
    </g>
  )
}
