import { SnowFoot } from '../../art/scenery.tsx'
import { useStore } from '../../core/index.ts'
import { Ornament } from './art/Ornament.tsx'
import { Lights, LightString, Tree } from './art/Tree.tsx'
import { isTreetop, TREE } from './logic.ts'
import { savedTree } from './saved.ts'

/** Her tree, standing in the village with its lights on. Drawn on 0,0, about 260 wide and 360 tall. */
export default function Keepsake() {
  const { finished } = useStore(savedTree)
  if (!finished) return null
  return (
    <g data-keepsake="trim-the-tree">
      <g transform={`scale(0.42) translate(${-TREE.x} -930)`}>
        <Tree />
        <LightString />
        <Lights on />
        {finished.map((piece, i) => (
          <g key={i} transform={`translate(${piece.x} ${piece.y}) scale(${isTreetop(piece) ? 1.25 : 0.86})`}>
            <Ornament kind={piece.kind} tint={piece.tint} loop={!isTreetop(piece)} />
          </g>
        ))}
      </g>
      <SnowFoot />
    </g>
  )
}
