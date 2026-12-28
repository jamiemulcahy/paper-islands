import { cut, slab, snowLine } from '../../art/cut.ts'
import { palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { SnowFoot } from '../../art/scenery.tsx'
import { useStore } from '../../core/index.ts'
import { BellArt } from './art/Bell.tsx'
import { TunePicture } from './art/pieces.tsx'
import { savedBell } from './saved.ts'

/** The last bell she rang, hung in a little wooden frame beside the chapel, with her tune's picture on top. */
export default function Keepsake() {
  const kept = useStore(savedBell)
  if (!kept) return null
  return (
    <g data-keepsake="snowy-bells" transform="translate(18 0) scale(0.92)">
      <Paper d={cut([[-104, 6], [-92, -256], [-70, -256], [-78, 6]], 3)} fill={shade.woodDark} lift={3} />
      <Paper d={cut([[104, 6], [92, -256], [70, -256], [78, 6]], 5)} fill={shade.woodDark} lift={3} />
      <Paper d={slab(-122, -270, 244, 26, 4)} fill={shade.wood} lift={4} />
      <g transform="translate(0 -246)">
        <BellArt bell={kept.bell} width={146} />
      </g>
      <Paper d={snowLine([[-126, -272], [-40, -276], [50, -275], [126, -271]], 20, 5)} fill={palette.snow} lift={1} />
      {kept.tune && (
        <g transform="translate(0 -318) scale(0.7)">
          <TunePicture tune={kept.tune} />
        </g>
      )}
      <SnowFoot width={270} />
    </g>
  )
}
