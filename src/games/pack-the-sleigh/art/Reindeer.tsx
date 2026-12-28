import { memo } from 'react'
import { blob, cut, disc, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'

const coat = mix(mix('ginger', 'plum', 0.3), 'snow', 0.12)
const coatDark = mix(coat, 'plum', 0.42)
const cream = mix('snow', 'ginger', 0.16)
const hoof = mix('plum', 'night', 0.5)
const antler = mix('ginger', 'snow', 0.5)
const strap = mix('berry', 'plum', 0.12)

/** One leg, hanging from 0,0 to the snow 176 below. Back legs have the bend at the hock. */
function Leg({ x, back, far }: { x: number; back?: boolean; far?: boolean }) {
  const fill = far ? coatDark : coat
  const line: XY[] = back
    ? [[-30, -34], [26, -30], [24, 24], [6, 72], [10, 158], [-12, 158], [-18, 78], [-34, 24]]
    : [[-24, -30], [24, -30], [18, 60], [13, 90], [12, 158], [-10, 158], [-12, 90], [-20, 50]]
  return (
    <g transform={`translate(${x} -176)`}>
      <Paper d={blob(line)} fill={fill} lift={far ? 0 : 1} edge={false} />
      <Paper d={cut([[-13, 148], [13, 148], [18, 178], [-17, 178]], 4, 0.03)} fill={hoof} lift={1} edge={false} />
    </g>
  )
}

function Antler({ far }: { far?: boolean }) {
  const beam = 'M0 6C-10 -26 -34 -44 -34 -84C-34 -108 -22 -122 -8 -134'
  const tines = 'M-20 -34C-2 -40 8 -52 10 -70M-34 -78C-52 -84 -62 -96 -64 -114M-31 -98C-18 -98 -4 -96 8 -104'
  const lines = (stroke: string) => (
    <g fill="none" stroke={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d={beam} strokeWidth={15} />
      <path d={tines} strokeWidth={12} />
    </g>
  )
  return (
    <g>
      <g opacity={0.16} transform="translate(3 5)">{lines(shade.shadow)}</g>
      {lines(far ? mix(antler, 'plum', 0.3) : antler)}
    </g>
  )
}

/** Looking right, drawn from the top of the neck at 0,0. Turned round with a flip to look back at the sleigh. */
export const Head = memo(function Head() {
  return (
    <g>
      <g transform="translate(26 -58) rotate(20)">
        <Antler far />
      </g>
      <Paper d={blob([[4, -44], [22, -70], [44, -86], [50, -66], [38, -44], [20, -32]])} fill={coatDark} lift={1} edge={false} />
      <Paper d={blob([[-44, -14], [-30, -48], [4, -64], [40, -54], [68, -30], [104, -18], [122, 6], [112, 32], [78, 40], [36, 36], [0, 42], [-34, 24]])} fill={coat} lift={2.5} />
      <Paper d={blob([[70, -10], [98, -16], [120, 4], [112, 31], [82, 39], [56, 32], [52, 8]])} fill={cream} lift={0} edge={false} />
      <path d="M74 20Q90 30 106 23" fill="none" stroke={shade.woodDark} strokeWidth={4} strokeLinecap="round" />
      <Paper d={blob([[100, -18], [116, -20], [127, -8], [122, 6], [106, 7], [97, -4]])} fill={mix(mix('ginger', 'plum', 0.55), 'night', 0.3)} lift={1} edge={false} />
      <path d={disc(113, -11, 3.6, 2)} fill={mix('ginger', 'snow', 0.45)} />
      <path d={disc(38, 12, 12, 4)} fill={mix('berry', coat, 0.5)} opacity={0.55} />
      <path d={disc(38, -20, 9.5, 3, 0.02)} fill={palette.night} />
      <path d={disc(41, -24, 3, 1)} fill={palette.snow} />
      <path d="M22 -38Q34 -46 47 -39" fill="none" stroke={coatDark} strokeWidth={4.5} strokeLinecap="round" />
      <g transform="translate(4 -56)">
        <Antler />
      </g>
      <Paper d={blob([[-18, -40], [-42, -62], [-78, -66], [-92, -50], [-70, -32], [-36, -22]])} fill={coat} lift={2} />
      <path d={blob([[-34, -42], [-52, -54], [-76, -56], [-68, -42], [-46, -34]])} fill={mix('berry', 'snow', 0.62)} />
      <Paper d={blob([[-22, -52], [-4, -72], [20, -66], [22, -52], [8, -44], [-8, -40]])} fill={coat} lift={1} />
    </g>
  )
})

export const NECK: XY = [92, -330]

const Bell = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <Paper d={disc(0, 0, 11, 3)} fill={palette.honey} lift={1.5} />
    <path d="M-6 2H6M0 2V8" stroke={shade.woodDark} strokeWidth={2.6} strokeLinecap="round" />
  </g>
)

/** Our reindeer, without the head: standing on 0,0, facing right, about 300 wide. */
export const ReindeerBody = memo(function ReindeerBody() {
  return (
    <g>
      <Leg x={74} far />
      <Leg x={-78} back far />
      <Paper d={blob([[-136, -238], [-166, -246], [-178, -228], [-164, -206], [-136, -202]])} fill={cream} lift={2} />
      <Paper d={blob([[-148, -200], [-128, -244], [-70, -258], [0, -252], [54, -270], [66, -318], [84, -352], [122, -346], [134, -300], [138, -232], [124, -172], [84, -142], [10, -134], [-66, -136], [-122, -146], [-146, -170]])} fill={coat} lift={4} />
      <path d={blob([[92, -146], [40, -134], [-20, -131], [-80, -136], [-104, -144], [-40, -152], [30, -152]])} fill={mix(coat, 'snow', 0.42)} />
      {/* The shaggy cream front of the neck. */}
      <Paper d={blob([[118, -326], [136, -304], [139, -262], [150, -236], [134, -222], [136, -194], [116, -186], [106, -164], [92, -186], [84, -204], [92, -240], [104, -284]])} fill={cream} lift={1.5} />
      <Leg x={46} />
      <Leg x={-108} back />
      <path d={blob([[-134, -206], [-112, -224], [-84, -196], [-84, -164], [-112, -150], [-134, -166]])} fill={coat} />
      {/* A warm blanket over the back, and the harness. */}
      <Paper d="M-76 -260Q-24 -268 26 -260Q32 -210 26 -166Q-24 -156 -80 -166Q-86 -212 -76 -260Z" fill={palette.pine} lift={2.5} />
      <path d="M-81 -184L-67 -195L-53 -184L-39 -195L-25 -184L-11 -195L3 -184L16 -195L28 -186L27 -174L16 -184L3 -173L-11 -184L-25 -173L-39 -184L-53 -173L-67 -184L-80 -174Z" fill={palette.snow} />
      <path d="M-78 -238Q-24 -246 27 -238L28 -228Q-24 -236 -79 -228Z" fill={palette.honey} />
      <Paper d="M54 -284Q92 -250 140 -262L142 -240Q90 -228 46 -264Z" fill={strap} lift={1.5} />
      <Bell x={70} y={-256} />
      <Bell x={97} y={-243} />
      <Bell x={126} y={-242} />
    </g>
  )
})
