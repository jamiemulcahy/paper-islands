import { memo, useId, type ReactNode } from 'react'
import type { Building } from '../core/game.ts'
import { blob, cut, disc, slab, snowLine } from './cut.ts'
import { mix, palette, shade } from './palette.ts'
import { Paper } from './Paper.tsx'
import { Halo, Window } from './scenery.tsx'

export interface HouseProps {
  /** Lamps on, and what's inside showing. Dark houses are simply part of the view. */
  lit: boolean
  /** The game is shut for the night, but someone is home: a warm window upstairs, and smoke. */
  evening?: boolean
  /** Barn only: the sleigh she packed is standing outside, so there's only lamplight and straw in here. */
  sleighOut?: boolean
}

/** Someone's home. */
const Glimmer = ({ x, y, r = 62 }: { x: number; y: number; r?: number }) => <Halo x={x} y={y} r={r} strength={1.1} />

/** Lamplight lying on the snow in front of a door or window. */
function Spill({ x, width, reach = 74 }: { x: number; width: number; reach?: number }) {
  const id = useId()
  return (
    <g clipPath={`url(#${id})`}>
      <clipPath id={id}>
        <rect x={x - width * 2} y={-2} width={width * 5} height={reach * 3} />
      </clipPath>
      <Halo x={x + width / 2} y={8} r={width * 1.15} ry={reach * 1.25} strength={1.7} />
    </g>
  )
}

/** Snow banked against the foot of a wall. */
const Bank = ({ from, to, seed }: { from: number; to: number; seed: number }) => {
  const span = to - from
  return (
    <Paper
      d={blob([[from - 24, 12], [from + span * 0.08, -9], [from + span * 0.3, -3], [from + span * 0.55, -12 - (seed % 3) * 2], [from + span * 0.82, -4], [to + 22, 12], [from + span / 2, 20]])}
      fill={palette.snow}
      lift={0}
    />
  )
}

const smokePaper = mix('snow', 'haze', 0.3)

function Chimney({ x, y, tone, smoke }: { x: number; y: number; tone: string; smoke: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {smoke && (
        <g>
          <Paper d={blob([[-8, -26], [-15, -48], [-8, -74], [12, -96], [16, -122], [38, -148], [76, -160], [112, -152], [128, -134], [104, -124], [78, -120], [64, -100], [54, -76], [32, -58], [20, -42], [10, -26]])} fill={smokePaper} lift={1.5} opacity={0.88} edge={false} />
          <path d={blob([[0, -38], [4, -62], [26, -84], [34, -112], [56, -134], [88, -142], [68, -126], [50, -104], [40, -78], [20, -62]])} fill={palette.snow} opacity={0.8} />
        </g>
      )}
      <Paper d={cut([[-18, -14], [18, -16], [18, 60], [-18, 60]], 4)} fill={tone} lift={2} />
      <Paper d={slab(-24, -24, 48, 14, 6)} fill={mix(tone, 'night', 0.2)} lift={1} />
      <path d={snowLine([[-24, -24], [0, -26], [24, -24]], 13, 6)} fill={palette.snow} />
    </g>
  )
}

function Door({ x, width, height, fill, children }: { x: number; width: number; height: number; fill: string; children?: ReactNode }) {
  const w = width / 2
  const arch = (g: number) => `M${-w - g} 0L${-w - g} ${-height + w}Q${-w - g} ${-height - g} 0 ${-height - g}Q${w + g} ${-height - g} ${w + g} ${-height + w}L${w + g} 0Z`
  return (
    <g transform={`translate(${x} 0)`}>
      <Paper d={arch(8)} fill={shade.woodDark} lift={1.5} />
      <path d={arch(0)} fill={fill} />
      <path d={slab(-w * 0.36, -height + w * 0.6, 3, height - w * 0.6, 2)} fill={mix(fill, 'night', 0.25)} />
      <path d={slab(w * 0.34, -height + w * 0.6, 3, height - w * 0.6, 3)} fill={mix(fill, 'night', 0.25)} />
      <circle cx={w * 0.66} cy={-height * 0.42} r={4.5} fill={palette.honey} />
      {children}
    </g>
  )
}

const Wreath = ({ y }: { y: number }) => (
  <g transform={`translate(0 ${y})`}>
    <Paper d={disc(0, 0, 17, 4, 0.1)} fill={palette.pine} lift={1} />
    <path d={disc(0, 0, 7.5, 6)} fill={mix('berry', 'plum', 0.35)} />
    <path d="M-9 11L0 15L9 11L8 21L0 17L-8 21Z" fill={palette.honey} />
  </g>
)

/** Home of Trim the Tree. About 340 wide and 340 tall, standing on 0,0. */
const Cottage = memo(function Cottage({ lit, evening = false }: HouseProps) {
  const thatch = mix('plum', 'ginger', 0.3)
  return (
    <g>
      <Chimney x={70} y={-306} tone={mix('ginger', 'plum', 0.45)} smoke={lit || evening} />
      <Paper d={cut([[-134, -156], [134, -156], [130, 4], [-130, 4]], 3)} fill={shade.plaster} lift={4} />
      <path d={cut([[-134, -156], [134, -156], [133, -122], [-133, -118]], 5)} fill={shade.plasterShade} />
      <Paper d={cut([[-170, -128], [-104, -286], [104, -290], [170, -128], [90, -138], [-90, -136]], 2, 0.02)} fill={thatch} lift={5} />
      <Paper
        d={blob([[-116, -262], [-104, -294], [-50, -299], [10, -300], [62, -304], [106, -296], [120, -262], [134, -226], [128, -210], [112, -226], [100, -242], [82, -222], [64, -236], [44, -246], [26, -232], [8, -248], [-12, -254], [-36, -238], [-58, -224], [-74, -240], [-92, -244], [-106, -222], [-122, -206], [-134, -218]])}
        fill={palette.snow}
        lift={2}
      />
      <g transform="translate(-34 -156)">
        <Paper d={cut([[-32, 6], [-32, -44], [0, -72], [32, -44], [32, 6]], 5)} fill={shade.plaster} lift={3} />
        <Window x={-17} y={-40} width={34} height={36} lit={lit || evening} />
        {evening && <Glimmer x={0} y={-22} />}
        <Paper d={cut([[-46, -34], [0, -82], [46, -34], [36, -30], [0, -62], [-36, -30]], 4)} fill={thatch} lift={2} />
        <path d={snowLine([[-46, -36], [-22, -60], [0, -84], [22, -60], [46, -36]], 13, 9)} fill={palette.snow} />
      </g>
      <Window x={-106} y={-110} width={108} height={82} lit={lit}>
        {lit && (
          <g>
            <path d="M-4 0h8v-10h-8Z" fill={shade.woodDark} />
            <path d="M0 -76L12 -54L6 -55L20 -33L12 -34L28 -8L-28 -8L-12 -34L-20 -33L-6 -55L-12 -54Z" fill={palette.pine} />
            {[[-8, -26], [7, -19], [12, -12], [-15, -14], [1, -41], [5, -56]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={2.8} fill={i % 2 ? palette.berry : palette.snow} />
            ))}
          </g>
        )}
      </Window>
      <Door x={76} width={58} height={98} fill={mix('berry', 'plum', 0.12)}>
        <Wreath y={-66} />
      </Door>
      <Bank from={-136} to={36} seed={2} />
      {lit && <Spill x={-108} width={112} />}
      <path d={blob([[36, 10], [48, 0], [104, -1], [118, 10], [78, 16]])} fill={shade.snowShade} />
    </g>
  )
})

/** Home of the Gingerbread Bakery. About 320 wide and 350 tall. */
const Bakery = memo(function Bakery({ lit, evening = false }: HouseProps) {
  const wall = mix('ginger', 'snow', 0.42)
  const sky = -318
  const awning = Array.from({ length: 7 }, (_, i) => i)
  return (
    <g>
      <Chimney x={-82} y={-286} tone={mix('berry', 'plum', 0.55)} smoke={lit || evening} />
      <Paper d={cut([[-138, 4], [-142, -192], [0, sky], [142, -192], [138, 4]], 3, 0.006)} fill={wall} lift={4} />
      <path d={cut([[-141, -176], [141, -178], [141, -164], [-141, -162]], 5, 0.004)} fill={mix(wall, 'plum', 0.35)} />
      <Window x={-24} y={-248} width={48} height={54} arched lit={lit || evening} />
      {evening && <Glimmer x={0} y={-220} r={78} />}
      <Paper d={cut([[-172, -176], [0, sky - 30], [172, -176], [150, -166], [0, sky + 8], [-150, -166]], 4, 0.01)} fill={shade.woodDark} lift={3} />
      <Paper d={snowLine([[-172, -178], [-112, -234], [-54, -288], [0, sky - 32], [54, -288], [112, -234], [172, -178]], 26, 12)} fill={palette.snow} lift={2} />
      <Window x={-116} y={-106} width={144} height={78} lit={lit}>
        {lit && (
          <g>
            <path d={slab(-66, -34, 132, 4, 2)} fill={shade.wood} />
            <g fill={palette.ginger}>
              <Biscuit x={-46} y={-2} />
              <Biscuit x={-20} y={-2} />
              <path d={blob([[8, -2], [6, -16], [24, -22], [44, -16], [44, -2]])} />
              <path d={blob([[-56, -36], [-56, -50], [-42, -56], [-28, -50], [-28, -36]])} />
              <path d={blob([[-14, -36], [-14, -48], [-2, -53], [12, -48], [12, -36]])} />
              <Biscuit x={42} y={-36} />
            </g>
          </g>
        )}
      </Window>
      <g transform="translate(-130 -128)">
        <path d={cut([[4, 8], [172, 8], [180, 52], [-2, 52]], 2)} fill={shade.shadow} opacity={0.2} />
        {awning.map((i) => (
          <path
            key={i}
            d={`M${6 + i * 23.5} 0L${29.5 + i * 23.5} 0L${32 + i * 24.6} 26Q${20 + i * 24.6} 46 ${7.4 + i * 24.6 - (i ? 0 : 3)} 26Z`}
            fill={i % 2 ? palette.snow : mix('berry', 'ginger', 0.25)}
          />
        ))}
        <path d={snowLine([[2, 0], [60, -1], [120, 0], [176, 0]], 13, 21)} fill={palette.snow} />
      </g>
      <Door x={86} width={56} height={96} fill={mix('pine', 'moss', 0.15)}>
        <Window x={-15} y={-76} width={30} height={30} lit={lit} bars={false} />
      </Door>
      {/* The hanging sign. */}
      <path d={slab(136, -150, 58, 6, 3)} fill={shade.woodDark} />
      <Paper d={disc(172, -112, 27, 5)} fill={palette.snow} lift={2} />
      <g fill={palette.ginger} transform="translate(172 -95) scale(1.15)">
        <Biscuit x={0} y={0} />
      </g>
      <Bank from={-142} to={46} seed={4} />
      {lit && <Spill x={-118} width={150} />}
      <path d={blob([[46, 10], [58, 0], [114, -1], [128, 10], [86, 16]])} fill={shade.snowShade} />
    </g>
  )
})

function Biscuit({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d={blob([[0, -30], [6, -25], [5, -19], [13, -18], [13, -13], [6, -12], [9, -1], [4, 0], [0, -6], [-4, 0], [-9, -1], [-6, -12], [-13, -13], [-13, -18], [-5, -19], [-6, -25]])}
    />
  )
}

const BOARDS = mix('plum', 'berry', 0.3)

/** Bales, when the sleigh is outside. */
function Straw() {
  const straw = mix('honey', 'ginger', 0.32)
  return (
    <g>
      {[[-54, -34], [-4, -34], [-34, -64]].map(([x = 0, y = 0], i) => (
        <g key={i}>
          <Paper d={slab(x, y, 48, 32, i + 2)} fill={mix(straw, 'snow', 0.12 * i)} lift={1} />
          <path
            d={[4, 11, 19, 26, 34, 41].map((at, k) => `M${x + at} ${y + 2 + ((k * 5) % 7)}l${k % 2 ? 3 : -3} -9M${x + at + 1} ${y + 14 + ((k * 3) % 8)}l${k % 2 ? 4 : -2} 9`).join('')}
            stroke={mix(straw, 'ginger', 0.45)}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  )
}

/** One barn door, standing open. */
const Leaf = ({ x, flip }: { x: number; flip: number }) => (
  <g transform={`translate(${x} 0) scale(${flip} 1)`}>
    <Paper d={cut([[0, -142], [66, -134], [66, 8], [0, 2]], 4)} fill={mix(BOARDS, 'snow', 0.12)} lift={2.5} />
    <g fill={mix('snow', 'plum', 0.18)}>
      <path d={cut([[5, -134], [15, -133], [61, -4], [51, -4]], 2)} />
      <path d={cut([[52, -128], [61, -127], [15, -4], [5, -6]], 3)} />
      <path d={cut([[2, -141], [65, -133], [65, -122], [2, -129]], 5)} />
      <path d={cut([[2, -10], [65, -6], [65, 6], [2, 2]], 6)} />
    </g>
  </g>
)

/** Home of Pack the Sleigh. About 400 wide and 320 tall. */
const Barn = memo(function Barn({ lit, evening = false, sleighOut = false }: HouseProps) {
  const seam = mix(BOARDS, 'night', 0.35)
  return (
    <g>
      {lit && <Spill x={-78} width={156} reach={84} />}
      <Paper d={cut([[-158, 4], [-162, -154], [-120, -238], [0, -294], [120, -238], [162, -154], [158, 4]], 3, 0.006)} fill={BOARDS} lift={5} />
      <g fill={seam}>
        {[-128, -98, 98, 128].map((x, i) => (
          <path key={x} d={slab(x, -200, 3, 202, i + 2)} />
        ))}
        {[-60, -30, 0, 30, 60].map((x, i) => (
          <path key={x} d={slab(x, -258 + Math.abs(x) * 0.3, 3, 90, i + 7)} />
        ))}
      </g>
      <Window x={-24} y={-236} width={48} height={42} lit={lit || evening} frame={mix('snow', 'plum', 0.2)} />
      {evening && <Glimmer x={0} y={-215} r={70} />}
      <path d={slab(-80, -146, 160, 148, 3)} fill={mix('snow', 'plum', 0.2)} />
      <path d={slab(-72, -138, 144, 140, 4)} fill={lit ? palette.honey : shade.darkGlass} data-night={lit ? 'lit' : undefined} />
      {lit && (
        <g data-night="lit">
          <path d={slab(-58, -122, 116, 124, 6)} fill={shade.lamplight} />
          {sleighOut ? (
            <Straw />
          ) : (
            <g data-inside="sleigh" transform="translate(0 -6)">
              <path d={slab(-34, -80, 30, 32, 2)} fill={palette.pine} />
              <path d={slab(-2, -72, 36, 26, 3)} fill={palette.dusk} />
              <path d={slab(-22, -80, 5, 32, 2)} fill={palette.snow} />
              <path d={slab(13, -72, 5, 26, 2)} fill={palette.honey} />
              <path d={blob([[-52, -62], [-44, -42], [-10, -44], [32, -46], [44, -72], [58, -74], [54, -40], [40, -18], [-34, -18], [-52, -36]])} fill={palette.berry} />
              <path d="M-56 -4Q-66 -4 -66 -14M-56 -4H48Q64 -4 64 -20M-28 -18V-4M28 -18V-4" stroke={shade.woodDark} strokeWidth={6} fill="none" strokeLinecap="round" />
            </g>
          )}
        </g>
      )}
      <Leaf x={-80} flip={-1} />
      <Leaf x={80} flip={1} />
      <Paper d={cut([[-186, -146], [-134, -252], [0, -318], [134, -252], [186, -146], [166, -140], [120, -238], [0, -294], [-120, -238], [-166, -140]], 6, 0.008)} fill={shade.woodDark} lift={3} />
      <Paper d={snowLine([[-184, -154], [-160, -204], [-134, -254], [-66, -290], [0, -320], [66, -290], [134, -254], [160, -204], [184, -154]], 27, 5)} fill={palette.snow} lift={2} />
      <Bank from={-178} to={-88} seed={1} />
      <Bank from={96} to={176} seed={3} />
    </g>
  )
})

/** Home of Snowy Bells. About 220 wide and 440 tall. */
const Chapel = memo(function Chapel({ lit, evening = false }: HouseProps) {
  const stone = mix('haze', 'snow', 0.35)
  const roof = mix('dusk', 'plum', 0.4)
  return (
    <g>
      {lit && <Spill x={-30} width={60} />}
      <Paper d={cut([[-104, 4], [-106, -138], [106, -138], [104, 4]], 3)} fill={stone} lift={4} />
      <path d={slab(-106, -138, 212, 26, 4)} fill={mix(stone, 'dusk', 0.25)} />
      <Paper d={cut([[-124, -130], [-92, -204], [92, -206], [124, -130]], 6)} fill={roof} lift={4} />
      <Paper d={blob([[-96, -202], [-40, -214], [40, -216], [96, -204], [112, -164], [92, -160], [66, -176], [40, -166], [0, -176], [-38, -164], [-66, -174], [-90, -158], [-112, -164]])} fill={palette.snow} lift={2} />
      <Window x={-88} y={-100} width={28} height={58} arched lit={lit || evening} bars={false} />
      <Window x={60} y={-100} width={28} height={58} arched lit={lit || evening} bars={false} />
      {evening && <Glimmer x={-74} y={-72} />}
      {evening && <Glimmer x={74} y={-72} />}
      <Paper d={cut([[-44, 4], [-45, -296], [45, -296], [44, 4]], 5, 0.006)} fill={mix(stone, 'snow', 0.35)} lift={4} />
      <path d="M-24 -204L-24 -248Q-24 -276 0 -276Q24 -276 24 -248L24 -204Z" fill={lit ? palette.honey : shade.darkGlass} />
      <path d={slab(-24, -262, 48, 5, 2)} fill={shade.woodDark} />
      <Paper d={blob([[0, -260], [9, -252], [12, -234], [20, -220], [0, -217], [-20, -220], [-12, -234], [-9, -252]])} fill={lit ? palette.ginger : mix('night', 'dusk', 0.6)} lift={1} edge={lit} />
      <circle cy={-213} r={5} fill={lit ? shade.woodDark : palette.night} />
      <Paper d={slab(-52, -204, 104, 10, 4)} fill={mix(stone, 'dusk', 0.3)} lift={1.5} />
      <path d={disc(0, -154, 19, 4)} fill={mix(stone, 'dusk', 0.4)} />
      <path d={disc(0, -154, 14, 6)} fill={lit ? palette.honey : shade.darkGlass} />
      <path d="M-2 -168h4v28h-4ZM-14 -156h28v4h-28Z" fill={mix(stone, 'dusk', 0.4)} />
      <Door x={0} width={46} height={92} fill={mix('dusk', 'night', 0.35)} />
      <Paper d={cut([[-62, -290], [-3, -432], [3, -432], [62, -290]], 3, 0.03)} fill={roof} lift={3} />
      <Paper d={blob([[0, -440], [14, -408], [28, -374], [40, -344], [26, -338], [14, -352], [2, -334], [-10, -350], [-22, -336], [-38, -342], [-28, -374], [-14, -408]])} fill={palette.snow} lift={1} />
      <Bank from={-108} to={-30} seed={2} />
      <Bank from={34} to={108} seed={5} />
    </g>
  )
})

const HOUSES = { cottage: Cottage, bakery: Bakery, barn: Barn, chapel: Chapel }

export function House({ building, ...house }: { building: Building } & HouseProps) {
  const Shape = HOUSES[building]
  return <Shape {...house} />
}
