import { memo, type ReactNode } from 'react'
import { blob, cut, disc, slab, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import type { Guest } from '../logic.ts'

/*
 * The visitors, standing behind the counter: 0,0 is the middle of the counter's back edge. About 330 wide and up to
 * 500 tall. The face sits between -370 and -190, above the card.
 */

const both = (half: readonly XY[]): XY[] => [...half, ...half.filter(([x]) => x !== 0).map(([x, y]): XY => [-x, y]).reverse()]
const ink = palette.night
const blush = mix('berry', 'snow', 0.52)

function Eyes({ y, gap, happy, r = 11, tone = ink }: { y: number; gap: number; happy: boolean; r?: number; tone?: string }) {
  return (
    <g>
      {[-gap, gap].map((x) =>
        happy ? (
          <path key={x} d={`M${x - r * 1.3} ${y + 5}Q${x} ${y - r * 1.5} ${x + r * 1.3} ${y + 5}`} fill="none" stroke={tone} strokeWidth={6.5} strokeLinecap="round" />
        ) : (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill={tone} />
            <circle cx={x - r * 0.3} cy={y - r * 0.38} r={r * 0.32} fill={palette.snow} />
          </g>
        ),
      )}
    </g>
  )
}

/** A nose and a small smile, a little wider when happy. */
const Smile = ({ y, happy, width = 17 }: { y: number; happy: boolean; width?: number }) => {
  const w = happy ? width * 1.25 : width
  return <path d={`M${-w} ${y}Q${-w * 0.5} ${y + 13} 0 ${y + 1}Q${w * 0.5} ${y + 13} ${w} ${y}`} fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
}

const Cheeks = ({ y, gap, r = 17, tone = blush }: { y: number; gap: number; r?: number; tone?: string }) => (
  <g fill={tone} opacity={0.6}>
    <path d={disc(-gap, y, r, 3)} />
    <path d={disc(gap, y, r, 6)} />
  </g>
)

/** A knitted scarf, with the ends to one side. */
function Scarf({ y, half, fill, stripe }: { y: number; half: number; fill: string; stripe: string }) {
  return (
    <g>
      <g transform={`translate(${half * 0.46} ${y + 22}) rotate(-7)`}>
        <Paper d={slab(-22, 0, 46, 112, 4, 0.03)} fill={fill} lift={2} />
        <path d={slab(-21, 74, 44, 10, 5)} fill={stripe} />
        <path d={slab(-21, 92, 44, 7, 6)} fill={stripe} />
      </g>
      <Paper d={blob([[-half, y - 6], [-half * 0.5, y + 12], [0, y + 17], [half * 0.5, y + 12], [half, y - 6], [half + 4, y + 26], [half * 0.5, y + 48], [0, y + 54], [-half * 0.5, y + 48], [-half - 4, y + 26]])} fill={fill} lift={2.5} />
      <g fill="none" stroke={stripe} strokeWidth={7}>
        {[-0.66, -0.22, 0.24, 0.68].map((u) => (
          <path key={u} d={`M${half * u} ${y + 16 - u * u * 18}L${half * u * 1.02 + 7} ${y + 47 - u * u * 18}`} />
        ))}
      </g>
    </g>
  )
}

const body = (half: number, shoulder = -176): string => blob(both([[0, shoulder], [half * 0.66, shoulder + 14], [half * 0.94, shoulder + 78], [half, -30], [half * 0.96, 24], [0, 26]]))

function Rabbit({ happy }: { happy: boolean }) {
  const fur = mix('snow', 'ginger', 0.14)
  const inner = mix('berry', 'snow', 0.6)
  const ear = blob([[-24, 8], [-34, -60], [-26, -122], [-4, -146], [18, -124], [30, -60], [24, 8]])
  const lining = blob([[-11, 0], [-18, -58], [-12, -104], [-2, -120], [9, -104], [15, -58], [11, 0]])
  return (
    <g>
      <g transform="translate(-46 -346) rotate(-9)">
        <Paper d={ear} fill={fur} lift={3} />
        <path d={lining} fill={inner} />
      </g>
      {/* This one flops over at the tip. */}
      <g transform="translate(50 -346) rotate(13)">
        <Paper d={blob([[-24, 8], [-32, -56], [-22, -108], [6, -124], [28, -100], [30, -56], [24, 8]])} fill={fur} lift={3} />
        <path d={blob([[-11, 0], [-16, -54], [-9, -90], [6, -98], [14, -54], [11, 0]])} fill={inner} />
        <Paper d={blob([[-20, -112], [8, -128], [44, -112], [66, -70], [52, -52], [28, -66], [2, -86]])} fill={mix(fur, 'haze', 0.2)} lift={2} />
      </g>
      <Paper d={body(128)} fill={fur} lift={4} />
      <path d={blob(both([[0, -120], [56, -104], [74, -40], [66, 20], [0, 22]]))} fill={palette.snow} />
      <Scarf y={-190} half={92} fill={palette.moss} stripe={mix('moss', 'snow', 0.6)} />
      <Paper d={blob(both([[0, -378], [66, -364], [106, -308], [112, -250], [74, -200], [0, -186]]))} fill={fur} lift={3} />
      <Cheeks y={-244} gap={74} />
      <Eyes y={-284} gap={44} happy={happy} r={12} />
      <path d={blob(both([[0, -274], [38, -258], [48, -228], [28, -206], [0, -202]]))} fill={palette.snow} />
      <path d={blob(both([[0, -262], [15, -264], [11, -250], [0, -244]]))} fill={mix('berry', 'snow', 0.25)} />
      <Smile y={-238} happy={happy} />
      <path d={slab(-9, -228, 18, 15, 2)} fill={mix('snow', '#ffffff', 0.7)} />
    </g>
  )
}

/** A ragged round of points, for the hedgehog's coat. */
function spines(rx: number, ry: number, cy: number, count: number, depth: number): string {
  return cut(
    Array.from({ length: count * 2 }, (_, i): XY => {
      const angle = (i / (count * 2)) * Math.PI * 2
      const out = i % 2 ? 1 : 1 - depth
      return [Math.cos(angle) * rx * out, cy + Math.sin(angle) * ry * out]
    }),
    7,
    0.06,
  )
}

function Hedgehog({ happy }: { happy: boolean }) {
  const coat = mix('ginger', 'plum', 0.72)
  const face = mix('snow', 'ginger', 0.32)
  return (
    <g>
      <Paper d={spines(194, 226, -196, 36, 0.17)} fill={coat} lift={4} />
      <path d={spines(164, 194, -192, 32, 0.17)} fill={mix(coat, 'ginger', 0.3)} />
      <path d={spines(134, 162, -188, 28, 0.17)} fill={mix(coat, 'ginger', 0.12)} />
      <Paper d={body(96, -160)} fill={face} lift={2} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <Paper d={disc(side * 92, -290, 20, 4)} fill={mix(face, 'ginger', 0.35)} lift={2} />
          <path d={disc(side * 91, -288, 11, 5)} fill={mix('berry', 'snow', 0.35)} />
        </g>
      ))}
      <Scarf y={-184} half={86} fill={palette.honey} stripe={mix('honey', 'berry', 0.5)} />
      {/* A widow's peak, and a pointed snout. */}
      <Paper d={blob(both([[0, -296], [30, -330], [70, -322], [94, -276], [80, -224], [40, -190], [0, -174]]))} fill={face} lift={3} />
      <Cheeks y={-236} gap={62} r={15} />
      <Eyes y={-276} gap={42} happy={happy} r={11} />
      <Paper d={blob(both([[0, -262], [20, -248], [32, -218], [20, -198], [0, -192]]))} fill={mix(face, 'snow', 0.55)} lift={1.5} />
      <Paper d={blob(both([[0, -254], [18, -250], [20, -236], [0, -224]]))} fill={ink} lift={1} />
      <circle cx={-6} cy={-245} r={4} fill={palette.haze} />
      <Smile y={-211} happy={happy} width={14} />
    </g>
  )
}

function Fox({ happy }: { happy: boolean }) {
  const fur = mix('ginger', 'berry', 0.42)
  const dark = mix('plum', 'night', 0.35)
  return (
    <g>
      {/* The tail, up over one shoulder. */}
      <Paper d={blob([[96, 24], [150, -20], [160, -96], [138, -170], [152, -236], [196, -268], [226, -214], [232, -120], [206, -30], [156, 24]])} fill={mix(fur, 'plum', 0.14)} lift={4} />
      <Paper d={blob([[150, -232], [162, -260], [196, -270], [218, -234], [226, -192], [206, -202], [192, -184], [176, -204], [156, -194]])} fill={palette.snow} lift={1} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 76} -342) scale(${side} 1) rotate(14)`}>
          <Paper d={blob([[-40, 26], [-22, -44], [6, -98], [18, -96], [38, -34], [44, 34]])} fill={fur} lift={3} />
          <path d={blob([[-8, -66], [6, -98], [18, -96], [28, -64], [10, -58]])} fill={dark} />
          <path d={blob([[-16, 16], [-4, -30], [10, -48], [20, -20], [24, 18]])} fill={mix('snow', 'berry', 0.24)} />
        </g>
      ))}
      <Paper d={body(122)} fill={fur} lift={4} />
      <path d={blob(both([[0, -140], [58, -128], [62, -70], [40, -14], [0, 20]]))} fill={palette.snow} />
      <Scarf y={-190} half={90} fill={mix('dusk', 'night', 0.15)} stripe={palette.haze} />
      <Paper d={blob(both([[0, -374], [72, -358], [118, -304], [150, -246], [96, -222], [40, -190], [0, -180]]))} fill={fur} lift={3} />
      {[-1, 1].map((side) => (
        <path key={side} transform={`scale(${side} 1)`} d={blob([[0, -262], [40, -274], [84, -262], [146, -246], [96, -223], [40, -192], [0, -182]])} fill={palette.snow} />
      ))}
      <path d={blob(both([[0, -330], [18, -290], [24, -256], [12, -236], [0, -232]]))} fill={fur} />
      <Eyes y={-292} gap={52} happy={happy} r={12} />
      <Cheeks y={-238} gap={82} r={15} />
      <Paper d={blob(both([[0, -246], [19, -242], [14, -226], [0, -218]]))} fill={ink} lift={1} />
      <Smile y={-211} happy={happy} width={16} />
    </g>
  )
}

function Deer({ happy }: { happy: boolean }) {
  const fur = mix('ginger', 'snow', 0.24)
  const pale = mix('snow', 'ginger', 0.14)
  const antler = mix('ginger', 'plum', 0.5)
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 40} -348) scale(${side} 1)`}>
          <Paper d="M-10 8C-6 -30 8 -44 20 -66C6 -72 -4 -88 -2 -108C-1 -116 9 -116 10 -107C11 -94 18 -86 32 -84C42 -98 46 -114 44 -134C44 -144 56 -145 58 -134C60 -112 56 -94 48 -80C64 -78 78 -84 86 -98C92 -106 102 -100 98 -91C88 -68 66 -58 42 -62C30 -44 18 -26 14 8Z" fill={antler} lift={2.5} />
        </g>
      ))}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 82} -318) scale(${side} 1) rotate(-14)`}>
          <Paper d={blob([[-10, -18], [34, -36], [88, -26], [104, -8], [74, 18], [28, 26], [-10, 20]])} fill={fur} lift={3} />
          <path d={blob([[10, -8], [42, -20], [80, -14], [64, 6], [30, 13]])} fill={mix('snow', 'berry', 0.3)} />
        </g>
      ))}
      <Paper d={body(124)} fill={fur} lift={4} />
      <path d={blob(both([[0, -140], [52, -124], [62, -60], [54, 18], [0, 22]]))} fill={pale} />
      <g fill={pale}>
        {([[-98, -96], [-104, -58], [-90, -24], [98, -92], [106, -54], [92, -18]] as const).map(([x, y], i) => (
          <path key={i} d={disc(x, y, 8, i + 1)} />
        ))}
      </g>
      <Scarf y={-190} half={88} fill={palette.plum} stripe={mix('plum', 'snow', 0.62)} />
      <Paper d={blob(both([[0, -376], [58, -366], [92, -318], [88, -260], [70, -206], [0, -178]]))} fill={fur} lift={3} />
      <path d={blob(both([[0, -376], [22, -368], [16, -330], [0, -312]]))} fill={mix(fur, 'plum', 0.35)} />
      <Eyes y={-292} gap={52} happy={happy} r={12} />
      <Paper d={blob(both([[0, -264], [42, -254], [58, -222], [38, -190], [0, -182]]))} fill={pale} lift={1.5} />
      <Cheeks y={-252} gap={72} r={14} />
      <Paper d={blob(both([[0, -256], [22, -250], [18, -234], [0, -226]]))} fill={mix('plum', 'night', 0.5)} lift={1} />
      <Smile y={-214} happy={happy} width={17} />
    </g>
  )
}

function Owl({ happy }: { happy: boolean }) {
  const down = mix('plum', 'ginger', 0.32)
  const pale = mix('snow', 'ginger', 0.2)
  const flecks = [[-44, -128], [0, -122], [44, -128], [-62, -92], [-22, -86], [22, -86], [62, -92], [-44, -52], [0, -46], [44, -52], [-64, -16], [-22, -10], [22, -10], [64, -16]] as const
  return (
    <g>
      <Paper d={blob([[0, -384], [52, -388], [104, -424], [130, -430], [128, -366], [148, -286], [166, -170], [164, -50], [150, 26], [-150, 26], [-164, -50], [-166, -170], [-148, -286], [-128, -366], [-130, -430], [-104, -424], [-52, -388]])} fill={down} lift={4} />
      <path d={blob(both([[0, -170], [74, -168], [98, -90], [92, 22], [0, 24]]))} fill={pale} />
      <g fill={mix(pale, 'plum', 0.45)}>
        {flecks.map(([x, y]) => (
          <path key={`${x}${y}`} d={`M${x - 13} ${y - 8}Q${x} ${y + 1} ${x + 13} ${y - 8}Q${x + 8} ${y + 13} ${x} ${y + 15}Q${x - 8} ${y + 13} ${x - 13} ${y - 8}Z`} />
        ))}
      </g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <Paper d={blob([[118, -204], [160, -188], [184, -110], [176, -20], [148, 24], [120, -30], [106, -110]])} fill={mix(down, 'night', 0.22)} lift={2.5} />
          <path d={blob([[134, -160], [158, -130], [164, -70], [152, -20], [134, -60], [126, -110]])} fill={mix(down, 'night', 0.4)} />
        </g>
      ))}
      {[-1, 1].map((side) => (
        <g key={side}>
          <Paper d={disc(side * 57, -288, 66, side + 4, 0.02)} fill={pale} lift={1.5} />
          <path d={disc(side * 55, -286, 42, side + 6, 0.02)} fill={palette.snow} />
        </g>
      ))}
      <Eyes y={-286} gap={52} happy={happy} r={19} />
      <Paper d={blob([[0, -276], [19, -258], [11, -234], [0, -220], [-11, -234], [-19, -258]])} fill={palette.honey} lift={1.5} />
      <Cheeks y={-226} gap={76} r={14} />
      {/* A bow tie, for going out. */}
      <Paper d={blob([[0, -186], [30, -206], [58, -200], [58, -160], [30, -156], [0, -174], [-30, -156], [-58, -160], [-58, -200], [-30, -206]])} fill={mix('berry', 'plum', 0.12)} lift={2.5} />
      <Paper d={disc(0, -180, 13, 4)} fill={mix('berry', 'plum', 0.4)} lift={1} />
    </g>
  )
}

const ANIMALS: Record<Guest, (props: { happy: boolean }) => ReactNode> = { rabbit: Rabbit, hedgehog: Hedgehog, fox: Fox, deer: Deer, owl: Owl }

export const Visitor = memo(function Visitor({ guest, happy }: { guest: Guest; happy: boolean }) {
  const Animal = ANIMALS[guest]
  return <Animal happy={happy} />
})

const PAWS: Record<Guest, string> = {
  rabbit: mix('snow', 'ginger', 0.14),
  hedgehog: mix('snow', 'ginger', 0.32),
  fox: mix('plum', 'night', 0.35),
  deer: mix('ginger', 'plum', 0.62),
  owl: mix(mix('plum', 'ginger', 0.32), 'night', 0.22),
}

/** Two paws, around 0,0, `half` either side: over the top of the card, or resting on the counter. */
export const Paws = memo(function Paws({ guest, half }: { guest: Guest; half: number }) {
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * half} 0) scale(${side} 1)`}>
          <Paper d={blob([[-27, -26], [4, -36], [30, -22], [33, 6], [22, 27], [-14, 28], [-30, 8]])} fill={PAWS[guest]} lift={2} />
          <path d="M-9 8L-10 26M9 8L9 26" stroke={shade.shadow} opacity={0.28} strokeWidth={4} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
})
