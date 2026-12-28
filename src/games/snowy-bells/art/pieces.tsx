import { memo, useEffect, useId, useRef } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Card, Halo, Lantern, LightFill } from '../../../art/scenery.tsx'
import { BEAM, HANGS, middleOf, ROPE } from '../layout.ts'
import type { TuneId } from '../logic.ts'
import { PANES } from './houses.ts'

/** The village's windows, lit so far, and two lanterns on the wall. In front of the dimming, so they glow at the end. */
export const LitWindows = memo(function LitWindows({ lit }: { lit: number }) {
  const glow = useId()
  return (
    <g>
      <LightFill id={glow} />
      <Lantern x={318} y={784} scale={1.2} />
      <Lantern x={1282} y={784} scale={1.2} />
      {PANES.map(({ x, y }, i) => (
        <g key={i} className="fade" style={{ opacity: i < lit ? 1 : 0 }} data-window={i < lit ? 'lit' : 'dark'}>
          <circle cx={x} cy={y} r={52} fill={`url(#${glow})`} pointerEvents="none" opacity={0.6} />
          <path d={slab(x - 14, y - 17, 28, 34, i + 2)} fill={palette.honey} />
          <path d={slab(x - 9, y - 12, 18, 24, i + 3)} fill={shade.lamplight} />
        </g>
      ))}
    </g>
  )
})

/** Lamplight behind the bell the tune is waiting for. */
export const Glow = memo(function Glow({ bell }: { bell: number }) {
  const { x, y } = middleOf(bell)
  return <Halo x={x} y={y} r={Math.max(92, (HANGS[bell]?.width ?? 0) * 0.66) * 1.5} solid />
})

const STAR = 'M0 -58L16 -19L57 -17L25 9L36 49L0 26L-36 49L-25 9L-57 -17L-16 -19Z'
const picture: Record<TuneId, string> = {
  star: mix('dusk', 'night', 0.6),
  angel: mix('moss', 'dusk', 0.45),
  sleigh: mix('haze', 'dusk', 0.25),
}

/** The little picture that stands for a tune, about 130 across, around 0,0. */
export const TunePicture = memo(function TunePicture({ tune }: { tune: TuneId }) {
  if (tune === 'star') {
    return (
      <g>
        <path d={disc(-54, -48, 5, 2) + disc(56, -52, 4, 3) + disc(-58, 40, 4, 4) + disc(58, 34, 5, 5)} fill={palette.snow} />
        <Paper d={STAR} fill={palette.honey} lift={3} />
        <path d={STAR} transform="scale(0.56)" fill={shade.lamplight} />
      </g>
    )
  }
  if (tune === 'angel') {
    const wing = blob([[8, -14], [30, -44], [60, -50], [68, -28], [58, -4], [40, 16], [14, 12]])
    const feathers = 'M26 -8Q44 -16 62 -26M24 2Q40 -2 56 -8'
    return (
      <g transform="translate(0 4)">
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <Paper d={wing} fill={mix('haze', 'snow', 0.5)} lift={2} />
            <path d={feathers} fill="none" stroke={mix('haze', 'dusk', 0.2)} strokeWidth={4} strokeLinecap="round" />
          </g>
        ))}
        <Paper d={blob([[0, -26], [16, -20], [28, 16], [42, 54], [0, 62], [-42, 54], [-28, 16], [-16, -20]])} fill={palette.snow} lift={3} />
        <path d="M-36 41Q0 52 36 41L40 50Q0 62 -40 50Z" fill={palette.honey} />
        <Paper d={disc(0, -38, 19, 3)} fill={mix('ginger', 'snow', 0.6)} lift={2} />
        <path d="M-20 -36C-24 -62 24 -62 20 -36Q12 -50 0 -49Q-12 -50 -20 -36Z" fill={shade.wood} />
        <path d="M-8 -36Q-5 -32 -2 -36M3 -36Q6 -32 9 -36" fill="none" stroke={palette.night} strokeWidth={2.5} strokeLinecap="round" />
        <ellipse cx={0} cy={-67} rx={20} ry={6} fill="none" stroke={palette.honey} strokeWidth={5} />
        <Paper d={disc(0, 4, 9, 5)} fill={mix('ginger', 'snow', 0.6)} lift={1} />
      </g>
    )
  }
  return (
    <g transform="translate(0 4)">
      <path d={blob([[-72, 44], [-40, 36], [10, 40], [72, 34], [72, 60], [0, 64], [-72, 60]])} fill={palette.snow} />
      <path d="M-58 44L46 44Q68 42 64 20Q60 10 52 16" fill="none" stroke={shade.woodDark} strokeWidth={7} strokeLinecap="round" />
      <path d={slab(-34, 22, 7, 22, 2) + slab(20, 22, 7, 22, 3)} fill={shade.woodDark} />
      <Paper d={slab(-28, -34, 34, 34, 4)} fill={palette.pine} lift={2} />
      <path d={slab(-14, -34, 7, 34, 2)} fill={palette.honey} />
      <Paper d={slab(2, -22, 28, 26, 6)} fill={palette.honey} lift={2} />
      <path d={slab(13, -22, 6, 26, 2)} fill={palette.berry} />
      <Paper d="M-62 -40Q-48 -46 -46 -30Q-42 -8 -20 -8L26 -8Q42 -8 46 -22Q50 -30 58 -24Q60 26 24 28L-26 28Q-58 26 -56 -12Q-56 -28 -62 -40Z" fill={palette.berry} lift={3} />
      <path d="M-46 4Q-40 14 -24 15L22 15Q36 14 42 2" fill="none" stroke={palette.honey} strokeWidth={5} strokeLinecap="round" />
    </g>
  )
})

/** A picture card. The one that's playing gets a honey border. */
export const TuneCard = memo(function TuneCard({ tune, chosen }: { tune: TuneId; chosen: boolean }) {
  const seed = { star: 2, angel: 5, sleigh: 9 }[tune]
  return (
    <g>
      <Card width={180} height={180} seed={seed} />
      <g className="fade" style={{ opacity: chosen ? 1 : 0 }}>
        <Card width={180} height={180} seed={seed} fill={palette.honey} />
      </g>
      <path d={slab(-75, -75, 150, 150, seed, 0.012)} fill={picture[tune]} />
      <TunePicture tune={tune} />
    </g>
  )
})

/** Round the rope's grip while Pip suggests it. */
export const RopeGlow = memo(function RopeGlow() {
  const { x, grip } = ROPE
  return <path d={blob([[x, grip - 124], [x + 40, grip - 100], [x + 48, grip], [x + 40, grip + 100], [x, grip + 122], [x - 40, grip + 100], [x - 48, grip], [x - 40, grip - 100]])} fill={palette.honey} />
})

/** The bell rope on the right-hand post, with a striped woolly grip. It dips and comes back when pulled. */
export const Rope = memo(function Rope({ pulled }: { pulled: boolean }) {
  const mover = useRef<SVGGElement>(null)
  useEffect(() => {
    if (!pulled) return
    mover.current?.animate(
      [
        { transform: 'translate(0px, 0px)', easing: 'ease-out' },
        { transform: 'translate(0px, 44px)', offset: 0.3, easing: 'ease-in-out' },
        { transform: 'translate(0px, 0px)' },
      ],
      { duration: 1300 },
    )
  }, [pulled])
  const { x, grip } = ROPE
  const cord = mix('ginger', 'snow', 0.45)
  return (
    <g>
      <g ref={mover}>
        <Paper d={slab(x - 6, 168, 12, 510, 3, 0.002)} fill={cord} lift={2} />
        <Paper d={blob([[x, grip - 98], [x + 22, grip - 84], [x + 26, grip], [x + 22, grip + 84], [x, grip + 96], [x - 22, grip + 84], [x - 26, grip], [x - 22, grip - 84]])} fill={palette.snow} lift={4} />
        {[-62, -14, 34].map((dy, i) => (
          <path key={dy} d={cut([[x - 25, grip + dy + 14], [x + 25, grip + dy - 4], [x + 25, grip + dy + 20], [x - 25, grip + dy + 38]], i + 2)} fill={palette.berry} />
        ))}
        <Paper d={blob([[x, 662], [x + 12, 668], [x + 14, 682], [x + 11, 700], [x, 704], [x - 11, 700], [x - 14, 682], [x - 12, 668]])} fill={cord} lift={2} />
      </g>
      <Paper d={slab(x - 34, BEAM - 44, 68, 56, 4)} fill={shade.woodDark} lift={3} />
    </g>
  )
})
