import { memo, useId, type ReactNode } from 'react'
import { blob, cut, disc, slab, type XY } from '../../../art/cut.ts'
import { mix, palette } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Star } from '../../../art/scenery.tsx'
import { tintOf, type Pattern, type Slot, type Tint, type Worn } from './wardrobe.ts'

/*
 * Clothes are drawn in the baby's own coordinates (see Baby.tsx) and cut into the parts of the baby they cover, so a
 * sleeve moves with its arm. The same parts, put together with no baby inside, are the garment on its peg.
 */

export const both = (half: readonly XY[]): XY[] => [...half, ...half.filter(([x]) => x !== 0).map(([x, y]): XY => [-x, y]).reverse()]

export interface Parts {
  /** Behind everything. */
  back?: ReactNode
  torso?: ReactNode
  /** In the arm's frame: 0,0 is the shoulder, the hand is at 0,96. */
  arm?: ReactNode
  /** In the leg's frame: x is outwards, the foot is at 140,-34. */
  leg?: ReactNode
  foot?: ReactNode
  /** On top of the torso and arms: scarves and bibs. */
  neck?: ReactNode
  head?: ReactNode
  /** Between the hair and the back of the head. */
  behindHead?: ReactNode
  face?: ReactNode
  /** How it lies by itself, around 0,0, where the parts wouldn't read: trousers have legs that hang down. */
  flat?: ReactNode
}

const HEART = (x: number, y: number, r: number) => `M${x} ${y + r}C${x - r * 1.7} ${y - r * 0.1} ${x - r * 0.8} ${y - r * 1.3} ${x} ${y - r * 0.4}C${x + r * 0.8} ${y - r * 1.3} ${x + r * 1.7} ${y - r * 0.1} ${x} ${y + r}Z`
function starPath(cx: number, cy: number, r: number): string {
  return cut(
    Array.from({ length: 10 }, (_, i): XY => {
      const [turn, reach] = [(i * Math.PI) / 5, i % 2 ? r * 0.48 : r]
      return [cx + Math.sin(turn) * reach, cy - Math.cos(turn) * reach]
    }),
    3,
    0.01,
  )
}

/** One path of marks over a box, to be clipped to the cloth. */
function marks(pattern: Pattern, [x0, y0, x1, y1]: Box): string {
  let d = ''
  if (pattern === 'stripes') for (let y = y0 + 9; y < y1; y += 30) d += slab(x0, y, x1 - x0, 12, Math.round(y) + 400, 0.004)
  if (pattern === 'checks') {
    for (let y = y0 + 8; y < y1; y += 34) d += slab(x0, y, x1 - x0, 7, Math.round(y) + 400, 0.004)
    for (let x = x0 + 12; x < x1; x += 34) d += slab(x, y0, 7, y1 - y0, Math.round(x) + 400, 0.004)
  }
  const each = { spots: (x: number, y: number) => disc(x, y, 7.5, Math.abs(Math.round(x + y)) + 1), stars: (x: number, y: number) => starPath(x, y, 12), hearts: (x: number, y: number) => HEART(x, y, 9), plain: null, stripes: null, checks: null }[pattern]
  if (each) for (let y = y0 + 14, row = 0; y < y1; y += 29, row++) for (let x = x0 + (row % 2 ? 26 : 8); x < x1; x += 37) d += each(x, y)
  return d
}
type Box = readonly [x0: number, y0: number, x1: number, y1: number]

/** A sheet of patterned paper. */
export function Cloth({ d, tint, box, lift = 2 }: { d: string; tint: Tint; box: Box; lift?: number }) {
  const id = useId()
  const pattern = marks(tint.pattern, box)
  return (
    <g>
      <Paper d={d} fill={tint.fill} lift={lift} />
      {pattern && (
        <>
          <clipPath id={id}>
            <path d={d} />
          </clipPath>
          <path d={pattern} fill={tint.mark} clipPath={`url(#${id})`} opacity={tint.pattern === 'checks' ? 0.6 : 0.92} />
        </>
      )}
    </g>
  )
}

export const TORSO: readonly XY[] = [[0, -204], [52, -200], [82, -150], [94, -84], [88, -24], [48, 4], [0, 8]]
const TORSO_BOX: Box = [-130, -210, 130, 60]
const SLEEVE = blob([[-24, -14], [16, -20], [31, 20], [32, 74], [2, 84], [-30, 74], [-31, 22]])
const SHORT = blob([[-25, -14], [16, -20], [33, 14], [37, 44], [2, 54], [-34, 44], [-32, 14]])
const ARM_BOX: Box = [-44, -26, 44, 96]
export const LEG = blob([[8, -66], [62, -78], [116, -66], [140, -36], [122, -4], [66, 8], [10, 6]])
const LONG_LEG = blob([[4, -72], [62, -86], [114, -76], [130, -38], [116, 4], [64, 16], [4, 12]])
const SHORT_LEG = blob([[4, -72], [56, -84], [92, -78], [100, -36], [88, 10], [50, 16], [4, 12]])
const LEG_BOX: Box = [0, -90, 150, 22]

const cream = mix('snow', 'honey', 0.12)
const dark = (tint: Tint, amount = 0.28) => mix(tint.fill, 'night', amount)
const pale = (tint: Tint, amount = 0.5) => mix(tint.fill, 'snow', amount)
const thread = (d: string, stroke: string, width = 5) => <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />

const Button = ({ x, y, fill = cream, r = 9 }: { x: number; y: number; fill?: string; r?: number }) => (
  <g>
    <Paper d={disc(x, y, r, 3)} fill={fill} lift={1} />
    <g fill={mix(fill, 'plum', 0.6)}>
      <circle cx={x - 2.6} cy={y} r={1.6} />
      <circle cx={x + 2.6} cy={y} r={1.6} />
    </g>
  </g>
)

const collar = (tone: string) => thread('M-42 -197Q0 -164 42 -197', tone, 13)

type Draw = (tint: Tint) => Parts

const TOPS: Record<string, Draw> = {
  tee: (tint) => ({
    torso: (
      <>
        <Cloth d={blob(both([[0, -200], [54, -204], [92, -150], [102, -80], [98, -22], [50, -10], [0, -6]]))} tint={tint} box={TORSO_BOX} />
        {collar(pale(tint, 0.72))}
      </>
    ),
    arm: <Cloth d={SHORT} tint={tint} box={ARM_BOX} />,
  }),
  jumper: (tint) => ({
    torso: (
      <>
        <Cloth d={blob(both([[0, -200], [56, -206], [96, -150], [108, -82], [104, -24], [52, -8], [0, -4]]))} tint={tint} box={TORSO_BOX} lift={3} />
        <Paper d={blob(both([[0, -30], [60, -32], [104, -46], [103, -18], [56, -4], [0, 0]]))} fill={dark(tint, 0.16)} lift={1} />
        {thread('M-72 -30L-74 -10M-44 -26L-45 -6M-15 -24L-15 -4M15 -24L15 -4M44 -26L45 -6M72 -30L74 -10', dark(tint, 0.34), 4)}
        {thread('M-44 -199Q0 -160 44 -199', dark(tint, 0.16), 19)}
      </>
    ),
    arm: (
      <>
        <Cloth d={SLEEVE} tint={tint} box={ARM_BOX} />
        <Paper d={blob([[-31, 64], [32, 64], [30, 84], [2, 90], [-28, 84]])} fill={dark(tint, 0.16)} lift={1} />
      </>
    ),
  }),
  dress: (tint) => ({
    torso: (
      <>
        <Paper d={blob(both([[0, -90], [70, -92], [122, -36], [156, 20], [110, 34], [56, 38], [0, 40]]))} fill={pale(tint, 0.75)} lift={3} />
        <Cloth d={blob(both([[0, -200], [50, -202], [78, -150], [80, -112], [116, -46], [146, 6], [100, 20], [52, 24], [0, 26]]))} tint={tint} box={[-160, -210, 160, 40]} />
        {thread('M-80 -110Q0 -92 80 -110', pale(tint, 0.75), 12)}
        <Paper d={blob([[0, -102], [22, -120], [40, -112], [38, -88], [20, -84], [0, -98], [-20, -84], [-38, -88], [-40, -112], [-22, -120]])} fill={pale(tint, 0.75)} lift={1.5} />
        <Paper d={blob([[-40, -200], [0, -172], [40, -200], [58, -184], [30, -160], [0, -166], [-30, -160], [-58, -184]])} fill={pale(tint, 0.75)} lift={1.5} />
      </>
    ),
    arm: <Cloth d={blob([[-26, -14], [10, -28], [40, -4], [44, 28], [4, 42], [-34, 30], [-34, 6]])} tint={tint} box={ARM_BOX} />,
  }),
  raincoat: (tint) => ({
    torso: (
      <>
        <Cloth d={blob(both([[0, -200], [58, -206], [98, -150], [118, -70], [126, 4], [62, 16], [0, 18]]))} tint={tint} box={TORSO_BOX} lift={3} />
        {thread('M4 -178L6 12', dark(tint), 4)}
        {[-140, -92, -44].map((y) => (
          <Paper key={y} d={slab(-19, y - 7, 44, 14, -y)} fill={shadeOfWood} lift={1.5} />
        ))}
        {[-1, 1].map((side) => (
          <Paper key={side} d={cut([[side * 46, -58], [side * 98, -62], [side * 100, -40], [side * 48, -34]], 4)} fill={dark(tint, 0.16)} lift={1.5} />
        ))}
        <Paper d={blob([[-62, -206], [0, -176], [62, -206], [76, -178], [36, -148], [0, -158], [-36, -148], [-76, -178]])} fill={dark(tint, 0.16)} lift={2} />
      </>
    ),
    arm: (
      <>
        <Cloth d={SLEEVE} tint={tint} box={ARM_BOX} />
        <Paper d={blob([[-32, 58], [33, 58], [34, 82], [2, 90], [-32, 82]])} fill={dark(tint, 0.16)} lift={1} />
      </>
    ),
  }),
  dungarees: (tint) => ({
    torso: (
      <>
        <Paper d={blob(both([[0, -200], [54, -204], [92, -150], [100, -80], [96, -22], [50, -10], [0, -6]]))} fill={cream} lift={2} />
        {thread('M-88 -146Q0 -128 88 -146M-96 -110Q0 -92 96 -110', mix(tint.fill, 'snow', 0.35), 9)}
        {collar(mix(tint.fill, 'snow', 0.35))}
        <Paper d={cut([[-62, -200], [-40, -204], [-30, -120], [-54, -120]], 3)} fill={dark(tint, 0.14)} lift={1.5} />
        <Paper d={cut([[62, -200], [40, -204], [30, -120], [54, -120]], 5)} fill={dark(tint, 0.14)} lift={1.5} />
        <Cloth d={blob([[-54, -134], [0, -130], [54, -134], [60, -84], [98, -74], [102, -20], [56, 12], [0, 16], [-56, 12], [-102, -20], [-98, -74], [-60, -84]])} tint={tint} box={TORSO_BOX} />
        <Paper d={cut([[-30, -92], [30, -92], [27, -44], [0, -36], [-27, -44]], 6)} fill={dark(tint, 0.14)} lift={1.5} />
        <Button x={-42} y={-122} fill={palette.honey} />
        <Button x={42} y={-122} fill={palette.honey} />
      </>
    ),
    arm: (
      <>
        <Paper d={SLEEVE} fill={cream} lift={2} />
        {thread('M-29 26Q2 36 31 26M-30 56Q2 66 32 56', mix(tint.fill, 'snow', 0.35), 9)}
      </>
    ),
    leg: <Cloth d={LONG_LEG} tint={tint} box={LEG_BOX} />,
  }),
  bear: (tint) => ({
    torso: (
      <>
        <Paper d={blob(both([[0, -200], [58, -206], [100, -150], [112, -80], [106, -14], [54, 14], [0, 18]]))} fill={tint.fill} lift={3} />
        <Cloth d={blob(both([[0, -156], [44, -148], [66, -96], [58, -38], [0, -20]]))} tint={{ ...tint, fill: pale(tint, 0.66), mark: tint.fill }} box={TORSO_BOX} lift={1} />
        {thread('M-46 -200Q0 -166 46 -200', pale(tint, 0.4), 18)}
      </>
    ),
    arm: (
      <>
        <Paper d={blob([[-26, -14], [16, -20], [33, 20], [36, 78], [24, 112], [0, 118], [-26, 110], [-35, 76], [-32, 22]])} fill={tint.fill} lift={2} />
        <path d={disc(0, 92, 15, 4)} fill={pale(tint, 0.66)} />
      </>
    ),
    leg: <Paper d={LONG_LEG} fill={tint.fill} lift={2} />,
    foot: (
      <>
        <Paper d={disc(140, -34, 44, 4, 0.02)} fill={tint.fill} lift={2} />
        <path d={disc(142, -26, 18, 5)} fill={pale(tint, 0.66)} />
        <path d={disc(122, -52, 8, 2) + disc(141, -59, 8, 4) + disc(160, -52, 8, 6)} fill={pale(tint, 0.66)} />
      </>
    ),
  }),
}
const shadeOfWood = mix('ginger', 'plum', 0.45)

const waist = (tint: Tint) => <Paper d={blob(both([[0, -70], [66, -76], [98, -70], [102, -20], [56, 14], [0, 18]]))} fill={tint.fill} lift={2} />

const FLAT_BOX: Box = [-90, -90, 90, 100]
/** Bottoms laid flat: `length` is how far the legs hang, `flare` how far they stand out. */
function flatLegs(tint: Tint, length: number, flare: number): ReactNode {
  const d = `M-52 -70Q0 -78 52 -70L${62 + flare} ${length}Q${40 + flare} ${length + 8} ${14 + flare * 0.6} ${length + 2}L0 -14L${-14 - flare * 0.6} ${length + 2}Q${-40 - flare} ${length + 8} ${-62 - flare} ${length}Z`
  return (
    <>
      <Cloth d={d} tint={tint} box={FLAT_BOX} />
      {thread('M-52 -66Q0 -74 52 -66', dark(tint, 0.18), 13)}
    </>
  )
}
const cuffs = (tint: Tint, y: number, x: number, tone = pale(tint, 0.6)) => [-1, 1].map((side) => <Paper key={side} d={slab(side * x - 27, y - 14, 54, 20, side + 3, 0.02)} fill={tone} lift={1.5} />)

const BOTTOMS: Record<string, Draw> = {
  trousers: (tint) => ({
    flat: (
      <>
        {flatLegs(tint, 78, 2)}
        {cuffs(tint, 76, 40)}
      </>
    ),
    torso: waist(tint),
    leg: (
      <>
        <Cloth d={LONG_LEG} tint={tint} box={LEG_BOX} />
        <Paper d={blob([[100, -84], [118, -74], [134, -38], [120, 6], [102, 12], [112, -36]])} fill={pale(tint, 0.55)} lift={1} />
      </>
    ),
  }),
  shorts: (tint) => ({
    flat: (
      <>
        {flatLegs(tint, 30, 10)}
        {cuffs(tint, 30, 47)}
      </>
    ),
    torso: waist(tint),
    leg: (
      <>
        <Cloth d={SHORT_LEG} tint={tint} box={LEG_BOX} />
        <Paper d={blob([[76, -86], [92, -80], [102, -36], [88, 12], [72, 16], [82, -36]])} fill={pale(tint, 0.55)} lift={1} />
      </>
    ),
  }),
  tutu: (tint) => ({
    neck: (
      <g>
        {[0, 1, 2].map((layer) => {
          const [w, y] = [176 - layer * 22, 22 - layer * 18]
          const points: XY[] = [[-64, -66 - layer * 4]]
          points.push([64, -66 - layer * 4])
          for (let i = 0; i <= 10; i++) points.push([w - (i * w * 2) / 10, y - Math.abs(i - 5) ** 2 * 1.9 + (i % 2 ? 9 : -9)])
          return <Paper key={layer} d={blob(points)} fill={layer === 1 ? pale(tint, 0.62) : mix(tint.fill, 'snow', 0.3 - layer * 0.1)} lift={2.5} />
        })}
        <Paper d={blob(both([[0, -74], [70, -80], [74, -58], [0, -50]]))} fill={dark(tint, 0.16)} lift={1.5} />
      </g>
    ),
  }),
  frills: (tint) => ({
    flat: (
      <>
        <Cloth d={blob([[-50, -66], [0, -72], [50, -66], [84, -10], [74, 40], [30, 44], [0, 2], [-30, 44], [-74, 40], [-84, -10]])} tint={tint} box={FLAT_BOX} />
        {thread('M-50 -62Q0 -70 50 -62', dark(tint, 0.18), 13)}
        {[-74, -54, -34, 34, 54, 74].map((x, i) => (
          <Paper key={x} d={disc(x, 44, 14, i + 2)} fill={pale(tint, 0.7)} lift={1} />
        ))}
      </>
    ),
    torso: (
      <>
        <Cloth d={blob(both([[0, -72], [66, -78], [100, -70], [108, -20], [60, 14], [0, 18]]))} tint={tint} box={TORSO_BOX} />
      </>
    ),
    leg: (
      <>
        <Cloth d={blob([[4, -72], [48, -84], [76, -78], [82, -36], [72, 10], [44, 16], [4, 12]])} tint={tint} box={LEG_BOX} />
        {[-70, -48, -26, -4].map((y, i) => (
          <Paper key={y} d={disc(78 + (i % 3 === 0 ? 0 : 6), y, 15, i + 2)} fill={pale(tint, 0.7)} lift={1} />
        ))}
      </>
    ),
  }),
}

const FEET: Record<string, Draw> = {
  booties: (tint) => ({
    foot: (
      <>
        <Cloth d={blob([[108, -72], [140, -82], [174, -66], [184, -30], [166, 4], [134, 10], [108, 0], [100, -34]])} tint={tint} box={[90, -90, 200, 16]} />
        <Paper d={blob([[96, -76], [116, -80], [120, -36], [114, 8], [94, 8], [100, -36]])} fill={pale(tint, 0.7)} lift={1.5} />
        <Paper d={disc(142, -76, 12, 3)} fill={pale(tint, 0.7)} lift={1.5} />
      </>
    ),
  }),
  wellies: (tint) => ({
    foot: (
      <>
        <Paper d={blob([[70, -76], [122, -86], [168, -80], [190, -36], [178, 8], [130, 16], [70, 8], [78, -34]])} fill={tint.fill} lift={3} />
        <Paper d={blob([[158, -78], [178, -74], [198, -36], [186, 6], [166, 12], [180, -36]])} fill={dark(tint, 0.3)} lift={1.5} />
        <Paper d={blob([[68, -80], [88, -84], [94, -36], [88, 12], [68, 12], [76, -36]])} fill={pale(tint, 0.55)} lift={1.5} />
        {thread('M118 -62Q142 -70 156 -58', pale(tint, 0.6), 6)}
      </>
    ),
  }),
  trainers: (tint) => ({
    foot: (
      <>
        <Paper d={blob([[100, -78], [142, -88], [182, -70], [194, -34], [178, 8], [136, 16], [100, 6], [94, -36]])} fill={cream} lift={3} />
        <Cloth d={blob([[104, -68], [142, -76], [170, -62], [180, -34], [166, -2], [136, 4], [104, -4], [100, -34]])} tint={tint} box={[90, -90, 200, 16]} lift={1} />
        {thread('M122 -54L156 -42M120 -36L158 -28M122 -18L156 -12', cream, 6)}
      </>
    ),
  }),
  paws: (tint) => ({
    foot: (
      <>
        <Paper d={blob([[102, -78], [140, -90], [184, -74], [200, -34], [184, 10], [138, 20], [102, 8], [94, -36]])} fill={tint.fill} lift={3} />
        <path d={disc(150, -22, 20, 5)} fill={pale(tint, 0.66)} />
        <path d={disc(126, -48, 8, 2) + disc(144, -61, 9, 4) + disc(166, -57, 9, 6) + disc(180, -40, 8, 7)} fill={pale(tint, 0.66)} />
      </>
    ),
  }),
}

const DOME = both([[0, -418], [66, -404], [112, -352], [122, -318], [62, -326], [0, -330]])
const HATS: Record<string, Draw> = {
  bobble: (tint) => ({
    head: (
      <>
        <Paper d={disc(4, -436, 32, 5, 0.06)} fill={pale(tint, 0.75)} lift={2} />
        <Cloth d={blob(DOME)} tint={tint} box={[-130, -430, 130, -310]} lift={3} />
        <Paper d={blob(both([[0, -346], [70, -342], [124, -330], [126, -300], [70, -310], [0, -314]]))} fill={pale(tint, 0.75)} lift={2} />
        {thread('M-90 -330L-92 -310M-56 -336L-57 -318M-20 -339L-20 -320M20 -339L20 -320M56 -336L57 -318M90 -330L92 -310', mix(pale(tint, 0.75), tint.fill, 0.4), 4)}
      </>
    ),
  }),
  bunny: (tint) => ({
    head: (
      <>
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * 50} -392) scale(${side} 1) rotate(${side < 0 ? 10 : 18})`}>
            <Paper d={blob([[-25, 10], [-32, -54], [-20, -108], [4, -122], [24, -102], [32, -50], [24, 12]])} fill={tint.fill} lift={3} />
            <path d={blob([[-11, 2], [-15, -52], [-7, -88], [3, -96], [13, -84], [16, -48], [11, 4]])} fill={pale(tint, 0.62)} />
          </g>
        ))}
        <Cloth d={blob(both([[0, -416], [72, -402], [122, -346], [130, -290], [112, -304], [74, -350], [0, -368]]))} tint={tint} box={[-134, -420, 134, -280]} lift={3} />
      </>
    ),
  }),
  sunhat: (tint) => ({
    head: (
      <>
        <Cloth d={blob(both([[0, -424], [60, -412], [96, -364], [102, -326], [0, -324]]))} tint={tint} box={[-110, -430, 110, -320]} lift={2} />
        <Paper d={blob([[-170, -318], [-120, -352], [0, -364], [120, -352], [170, -318], [140, -298], [70, -316], [0, -322], [-70, -316], [-140, -298]])} fill={tint.fill} lift={4} />
        {thread('M-98 -352Q0 -374 98 -352', pale(tint, 0.75), 14)}
        <g transform="translate(74 -362)">
          <Flower tone={pale(tint, 0.75)} heart={palette.ginger} />
        </g>
      </>
    ),
  }),
  crown: (tint) => ({
    head: (
      <>
        <Cloth d={cut([[-86, -340], [-98, -432], [-52, -392], [0, -452], [52, -392], [98, -432], [86, -340], [0, -328]], 4, 0.02)} tint={tint} box={[-100, -400, 100, -330]} lift={3} />
        {[[-98, -434], [0, -454], [98, -434]].map(([x = 0, y = 0]) => (
          <Paper key={x} d={disc(x, y, 12, 3)} fill={palette.honey} lift={1.5} />
        ))}
      </>
    ),
  }),
  flowers: (tint) => ({
    head: (
      <>
        {thread('M-112 -330Q-60 -394 0 -396Q60 -394 112 -330', mix('pine', 'moss', 0.4), 11)}
        {[[-100, -344, 0.8], [-62, -378, 1], [0, -394, 1.25], [62, -378, 1], [100, -344, 0.8]].map(([x = 0, y = 0, s = 1], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <Flower tone={i % 2 ? pale(tint, 0.6) : tint.fill} heart={palette.honey} />
          </g>
        ))}
      </>
    ),
  }),
  dino: (tint) => ({
    head: (
      <>
        {[[-70, -384, -42], [-28, -416, -14], [24, -418, 12], [68, -388, 40]].map(([x = 0, y = 0, turn = 0], i) => (
          <Paper key={i} transform={`translate(${x} ${y}) rotate(${turn})`} d={cut([[-24, 12], [0, -40], [24, 12]], i + 2, 0.05)} fill={pale(tint, 0.6)} lift={2} />
        ))}
        <Cloth d={blob(both([[0, -418], [74, -402], [124, -346], [132, -284], [112, -300], [74, -346], [0, -362]]))} tint={tint} box={[-134, -420, 134, -280]} lift={3} />
        {[-1, 1].map((side) => (
          <g key={side}>
            <Paper d={disc(side * 46, -388, 17, 4)} fill={palette.snow} lift={1.5} />
            <circle cx={side * 46 + 3} cy={-386} r={8} fill={palette.night} />
          </g>
        ))}
      </>
    ),
  }),
}

/** A little paper flower around 0,0, about 50 across. */
export function Flower({ tone, heart }: { tone: string; heart: string }) {
  return (
    <g>
      <Paper d={[0, 1, 2, 3, 4].map((i) => disc(Math.sin((i * Math.PI * 2) / 5) * 15, -Math.cos((i * Math.PI * 2) / 5) * 15, 13, i + 1)).join('')} fill={tone} lift={1.5} />
      <path d={disc(0, 0, 9, 3)} fill={heart} />
    </g>
  )
}

const EXTRAS: Record<string, Draw> = {
  scarf: (tint) => ({
    neck: (
      <>
        <g transform="translate(44 -176) rotate(-8)">
          <Cloth d={slab(-21, 0, 44, 104, 4, 0.03)} tint={tint} box={[-24, 0, 26, 104]} />
          {thread('M-14 104L-15 120M0 105L0 122M14 104L15 120', dark(tint, 0.1), 6)}
        </g>
        <Cloth d={blob([[-86, -206], [-44, -186], [0, -180], [44, -186], [86, -206], [90, -176], [46, -148], [0, -142], [-46, -148], [-90, -176]])} tint={tint} box={[-94, -210, 94, -140]} lift={3} />
      </>
    ),
  }),
  glasses: (tint) => ({
    face: (
      <g fill="none" stroke={tint.fill} strokeWidth={11} strokeLinecap="round">
        <path d={disc(-49, -274, 36, 3, 0.02)} fill={mix('haze', 'snow', 0.5)} fillOpacity={0.35} />
        <path d={disc(49, -274, 36, 5, 0.02)} fill={mix('haze', 'snow', 0.5)} fillOpacity={0.35} />
        <path d="M-14 -278Q0 -288 14 -278M-85 -280L-112 -288M85 -280L112 -288" />
      </g>
    ),
  }),
  cape: (tint) => ({
    back: <Cloth d={blob(both([[0, -200], [70, -196], [124, -110], [166, 16], [84, 30], [0, 34]]))} tint={tint} box={[-172, -200, 172, 44]} lift={3} />,
    neck: (
      <>
        {thread('M-62 -192Q0 -156 62 -192', dark(tint, 0.1), 15)}
        <Star x={0} y={-166} r={22} />
      </>
    ),
  }),
  bowtie: (tint) => ({
    neck: (
      <>
        <Cloth d={blob([[0, -172], [28, -196], [62, -194], [64, -148], [30, -144], [0, -164], [-30, -144], [-64, -148], [-62, -194], [-28, -196]])} tint={tint} box={[-70, -200, 70, -140]} lift={2.5} />
        <Paper d={disc(0, -169, 15, 4)} fill={dark(tint, 0.2)} lift={1.5} />
      </>
    ),
  }),
  bib: (tint) => ({
    neck: (
      <>
        <Cloth d={blob(both([[0, -178], [34, -186], [60, -196], [72, -150], [52, -102], [0, -86]]))} tint={tint} box={[-76, -200, 76, -80]} lift={2.5} />
        {thread('M-58 -192Q-70 -148 -50 -106Q-26 -90 0 -90Q26 -90 50 -106Q70 -148 58 -192', pale(tint, 0.75), 8)}
      </>
    ),
  }),
  moustache: (tint) => ({
    face: <Paper d="M0 -246C14 -258 34 -256 44 -244C52 -236 64 -240 68 -250C76 -232 60 -218 42 -220C24 -220 10 -228 0 -236C-10 -228 -24 -220 -42 -220C-60 -218 -76 -232 -68 -250C-64 -240 -52 -236 -44 -244C-34 -256 -14 -258 0 -246Z" fill={dark(tint, 0.3)} lift={2} />,
  }),
}

const ALL: Record<Slot, Record<string, Draw>> = { hat: HATS, top: TOPS, bottom: BOTTOMS, feet: FEET, extra: EXTRAS }

export const partsOf = (slot: Slot, worn: Worn | undefined): Parts => (worn && ALL[slot][worn.style]?.(tintOf(worn.tint))) || {}

/** Where the arms and legs join on. Shared with the baby, so clothes fit. */
export const armAt = (side: 1 | -1, turn: number) => `translate(${side * 72}px, -166px) scale(${side}, 1) rotate(${turn}deg)`

const PEG: Record<Slot, { x: number; y: number; scale: number }> = {
  hat: { x: 0, y: 366, scale: 0.68 },
  top: { x: 0, y: 92, scale: 0.6 },
  bottom: { x: 0, y: 34, scale: 0.56 },
  feet: { x: 0, y: 34, scale: 0.68 },
  extra: { x: 0, y: 150, scale: 0.8 },
}
const OWN: Record<string, { x: number; y: number; scale: number }> = {
  bunny: { x: 0, y: 402, scale: 0.6 },
  sunhat: { x: 0, y: 358, scale: 0.52 },
  dino: { x: 0, y: 358, scale: 0.6 },
  glasses: { x: 0, y: 276, scale: 0.7 },
  moustache: { x: 0, y: 238, scale: 1 },
  bowtie: { x: 0, y: 170, scale: 1.05 },
  cape: { x: 0, y: 84, scale: 0.46 },
  bib: { x: 0, y: 140, scale: 1 },
  scarf: { x: 0, y: 138, scale: 0.86 },
}

/** A garment by itself, laid out flat around 0,0, about 150 across. */
export const Garment = memo(function Garment({ slot, worn }: { slot: Slot; worn: Worn }) {
  const parts = partsOf(slot, worn)
  if (parts.flat) return <g transform="translate(0 -4)">{parts.flat}</g>
  const { x, y, scale } = OWN[worn.style] ?? PEG[slot]
  return (
    <g transform={`scale(${scale}) translate(${x} ${y})`}>
      {parts.back}
      {([-1, 1] as const).map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          {parts.leg}
          {/* Shoes stand closer together on the shelf than on the baby. */}
          <g transform={slot === 'feet' ? 'translate(-92 0)' : undefined}>{parts.foot}</g>
        </g>
      ))}
      {parts.torso}
      {([-1, 1] as const).map((side) => (
        <g key={side} style={{ transform: armAt(side, -52) }}>
          {parts.arm}
        </g>
      ))}
      {parts.neck}
      {parts.head}
      {parts.face}
    </g>
  )
})
