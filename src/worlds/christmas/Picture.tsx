import { memo } from 'react'
import { House } from '../../art/buildings.tsx'
import { blob, cut, disc } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo, Pine } from '../../art/scenery.tsx'
import type { PictureProps } from '../../core/game.ts'

/** The village on the start page: a snowy island with a chapel on its crag and a tree on the shore. */
export default memo(function Picture({ asleep }: PictureProps) {
  const distant = mix('pine', 'dusk', 0.25)
  return (
    <g>
      <Paper d={blob([[-304, -20], [-240, -34], [0, -40], [240, -34], [306, -18], [286, 22], [150, 38], [-20, 42], [-190, 36], [-284, 20]])} fill={mix('dusk', 'haze', 0.35)} lift={5} />
      <Paper d={cut([[-40, -40], [6, -190], [44, -300], [92, -392], [132, -330], [168, -290], [214, -190], [286, -40]], 6, 0.05)} fill={mix('dusk', 'haze', 0.42)} lift={5} />
      <Paper d={blob([[92, -402], [116, -362], [142, -324], [170, -292], [152, -286], [138, -306], [124, -276], [104, -312], [88, -282], [74, -304], [52, -286], [44, -300], [66, -350]])} fill={palette.snow} lift={1} />
      <Paper d={blob([[-268, -20], [-256, -110], [-210, -190], [-130, -236], [-50, -226], [10, -170], [90, -140], [180, -110], [262, -70], [272, -20], [0, 0]])} fill={mix('snow', 'haze', 0.55)} lift={6} />
      <Pine x={-212} y={-166} scale={0.5} seed={3} tone={distant} />
      <Pine x={10} y={-160} scale={0.5} seed={8} tone={distant} />
      <g transform="translate(-104 -214) scale(0.6)">
        <House building="chapel" lit={!asleep} evening={asleep} />
      </g>
      <Pine x={238} y={-82} scale={0.62} seed={12} tone={distant} />
      <Paper d={blob([[-302, -10], [-292, -58], [-226, -92], [-120, -84], [-20, -62], [90, -76], [200, -84], [286, -52], [304, -10], [220, 14], [40, 20], [-160, 16]])} fill={palette.snow} lift={7} />
      <path d={blob([[164, -66], [196, -66], [180, -40], [120, -18], [70, 8], [-6, 10], [40, -20], [120, -44]])} fill={mix('snow', 'haze', 0.55)} />
      <g transform="translate(124 -64) scale(0.72)">
        <House building="cottage" lit={!asleep} evening={asleep} />
      </g>
      <Pine x={-256} y={-48} scale={0.58} seed={21} />
      <Tree x={-134} y={-30} lit={!asleep} />
    </g>
  )
})

/** The village tree, dressed for the evening. */
function Tree({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  const lights = [[-10, -262], [18, -226], [-28, -206], [40, -182], [0, -170], [-52, -138], [22, -128], [62, -108], [-22, -98], [-70, -62], [-4, -56], [48, -58], [82, -38], [-38, -32]] as const
  return (
    <g transform={`translate(${x} ${y}) scale(0.82)`}>
      {lit && <Halo x={0} y={-130} r={210} strength={1.1} />}
      <Pine x={0} y={0} seed={2} snow={false} />
      {lights.map(([lx, ly], i) => (
        <path key={i} d={disc(lx, ly, i % 3 ? 8 : 11, i + 1)} fill={i % 3 === 0 ? palette.berry : i % 3 === 1 ? palette.honey : palette.snow} data-night={i % 3 === 1 ? 'lit' : undefined} />
      ))}
      <Paper d={star(0, -300, 34)} fill={palette.honey} lift={1} />
      <Paper d={blob([[-62, 8], [-34, -8], [6, -14], [44, -8], [64, 8], [0, 16]])} fill={palette.snow} lift={0} />
      <Paper d={cut([[34, -32], [74, -32], [74, 6], [34, 6]], 3)} fill={palette.berry} lift={1.5} />
      <path d={cut([[50, -32], [58, -32], [58, 6], [50, 6]], 2)} fill={shade.lamplight} />
    </g>
  )
}

const star = (x: number, y: number, r: number) =>
  cut(
    Array.from({ length: 10 }, (_, i) => {
      const [a, reach] = [(i / 10) * Math.PI * 2 - Math.PI / 2, i % 2 ? r * 0.46 : r]
      return [x + Math.cos(a) * reach, y + Math.sin(a) * reach] as const
    }),
    4,
  )
