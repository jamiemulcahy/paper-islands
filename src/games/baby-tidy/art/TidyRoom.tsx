import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Garment } from '../../../worlds/baby-house/shared/clothes.tsx'
import { PAINTS, Room, Rug } from '../../../worlds/baby-house/shared/Room.tsx'
import { Ball, Block, Boat, Book, Cuddly, Duck, starAt } from '../../../worlds/baby-house/shared/props.tsx'
import type { Home, ThingId } from '../logic.ts'

export const HOMES: Record<Home, { x: number; y: number; width: number; height: number }> = {
  toys: { x: 510, y: 480, width: 330, height: 260 },
  books: { x: 900, y: 396, width: 340, height: 420 },
  washing: { x: 1290, y: 480, width: 310, height: 260 },
}
export const BABY = { x: 232, y: 858, scale: 0.92 } as const
export const AIRER = { y: 676, x: [[560, 720], [910, 1070], [1260, 1420]] } as const

export const TidyRoom = memo(function TidyRoom() {
  return (
    <Room paint={PAINTS.tidy} floor={610}>
      <Rug x={1000} y={806} rx={620} ry={150} tone={mix('berry', 'plum', 0.12)} trim={mix('berry', 'snow', 0.6)} />
      {/* A picture of the sea, for the plain wall. */}
      <Paper d={slab(172, 216, 210, 164, 3)} fill={shade.woodLight} lift={3} />
      <path d={slab(188, 232, 178, 132, 4)} fill={mix('haze', 'snow', 0.4)} />
      <path d={blob([[188, 310], [230, 302], [280, 312], [330, 300], [366, 310], [366, 364], [188, 364]])} fill={palette.dusk} />
      <path d="M252 306L300 306L290 326L262 326ZM274 302L274 254L302 296Z" fill={palette.berry} />
      <BookCase />
      <Box />
      <Basket />
    </Room>
  )
})

function BookCase() {
  const { x, y, width, height } = HOMES.books
  const [l, t] = [x - width / 2, y - height / 2]
  return (
    <g>
      <Paper d={slab(l, t, width, height + 20, 3, 0.004)} fill={shade.woodLight} lift={7} />
      {[0, 1].map((row) => (
        <path key={row} d={slab(l + 22, t + 24 + row * 202, width - 44, 182, row + 2, 0.004)} fill={mix('ginger', 'plum', 0.42)} />
      ))}
      {/* Some already in place, to show what lives here. */}
      {[0, 1, 2, 3].map((i) => (
        <Paper key={i} d={slab(l + 32 + i * 29, t + 74 + (i % 2) * 14, 25, 130 - (i % 2) * 14, i + 1)} fill={[palette.berry, palette.dusk, palette.honey, palette.pine][i] ?? palette.berry} lift={1.5} />
      ))}
      <Emblem x={x + 86} y={t + 116}>
        <Book tone={mix('dusk', 'night', 0.1)} mark="star" />
      </Emblem>
    </g>
  )
}

const Emblem = ({ x, y, children }: { x: number; y: number; children: React.ReactNode }) => (
  <g>
    <Paper d={disc(x, y, 54, 4, 0.02)} fill={palette.snow} lift={2} />
    <g transform={`translate(${x} ${y}) scale(0.5)`}>{children}</g>
  </g>
)

/** The far side of the toy box and basket. Things put away stand in front of this, behind the near side. */
function Box() {
  const { x, y } = HOMES.toys
  return (
    <g>
      <Paper d={cut([[x - 150, y - 96], [x + 150, y - 96], [x + 162, y - 20], [x - 162, y - 20]], 3)} fill={mix('dusk', 'night', 0.35)} lift={6} />
    </g>
  )
}
function Basket() {
  const { x, y } = HOMES.washing
  return <Paper d={blob([[x - 146, y - 30], [x - 100, y - 62], [x, y - 72], [x + 100, y - 62], [x + 146, y - 30], [x, y]])} fill={mix('ginger', 'plum', 0.5)} lift={5} />
}
export const BoxFront = memo(function BoxFront() {
  const { x, y } = HOMES.toys
  const tone = mix('dusk', 'haze', 0.2)
  return (
    <g>
      <Paper d={slab(x - 164, y - 26, 328, 160, 4, 0.004)} fill={tone} lift={5} />
      <path d={slab(x - 146, y - 8, 292, 124, 5, 0.005)} fill={mix(tone, 'snow', 0.2)} />
      <path d={starAt(x - 112, y + 54, 20) + starAt(x + 112, y + 54, 20)} fill={palette.honey} />
      <Emblem x={x} y={y + 54}>
        <Ball tone={palette.berry} />
      </Emblem>
    </g>
  )
})
export const BasketFront = memo(function BasketFront() {
  const { x, y } = HOMES.washing
  const tone = mix('ginger', 'snow', 0.3)
  const row = (at: number, half: number) => Array.from({ length: 9 }, (_, i) => slab(x - half + (i * half * 2) / 9 + 3, at, (half * 2) / 9 - 6, 20, i + 2, 0.02)).join('')
  return (
    <g>
      <Paper d={cut([[x - 148, y - 30], [x + 148, y - 30], [x + 124, y + 134], [x - 124, y + 134]], 4, 0.008)} fill={tone} lift={5} />
      <path d={row(y - 4, 138) + row(y + 52, 130) + row(y + 104, 122)} fill={mix(tone, 'plum', 0.3)} />
      <Paper d={slab(x - 158, y - 42, 316, 26, 5, 0.006)} fill={mix(tone, 'plum', 0.18)} lift={2.5} />
      <Emblem x={x} y={y + 52}>
        <Garment slot="top" worn={{ style: 'tee', tint: 2 }} />
      </Emblem>
    </g>
  )
})

const tones = { star: mix('berry', 'plum', 0.1), moon: mix('dusk', 'night', 0.25), fish: mix('moss', 'pine', 0.4) }
export const Thing = memo(function Thing({ id }: { id: ThingId }) {
  switch (id) {
    case 'ball': return <Ball tone={mix('moss', 'pine', 0.35)} />
    case 'duck': return <Duck />
    case 'boat': return <Boat />
    case 'block': return <Block size={92} tone={mix('honey', 'ginger', 0.35)} mark="moon" />
    case 'cuddly': return <g transform="scale(0.95)"><Cuddly kind="elephant" /></g>
    case 'book-star': return <g transform="rotate(-12)"><Book tone={tones.star} mark="star" /></g>
    case 'book-moon': return <g transform="rotate(10)"><Book tone={tones.moon} mark="moon" /></g>
    case 'book-fish': return <g transform="rotate(-6)"><Book tone={tones.fish} mark="fish" /></g>
    case 'jumper': return <g transform="rotate(8) scale(0.94)"><Garment slot="top" worn={{ style: 'jumper', tint: 1 }} /></g>
    case 'trousers': return <g transform="rotate(-10) scale(0.84)"><Garment slot="bottom" worn={{ style: 'trousers', tint: 0 }} /></g>
    case 'dress': return <g transform="rotate(6) scale(0.94)"><Garment slot="top" worn={{ style: 'dress', tint: 4 }} /></g>
    case 'hat': return <g transform="rotate(-8) scale(0.92)"><Garment slot="hat" worn={{ style: 'bobble', tint: 3 }} /></g>
  }
})

/** A wooden airer for drying socks, standing on the rug. */
export const Airer = memo(function Airer() {
  const rail = AIRER.y - 62
  return (
    <g>
      {[488, 1492].map((x) => (
        <g key={x}>
          <Paper d={cut([[x - 9, rail - 24], [x + 9, rail - 24], [x + 40, 780], [x + 20, 780]], 3)} fill={shade.wood} lift={3} />
          <Paper d={cut([[x - 9, rail - 24], [x + 9, rail - 24], [x - 20, 780], [x - 40, 780]], 4)} fill={shade.wood} lift={3} />
        </g>
      ))}
      <Paper d={slab(466, rail - 9, 1048, 18, 5, 0.001)} fill={shade.woodLight} lift={3} />
    </g>
  )
})
export const Peg = memo(function Peg() {
  return <Paper d={slab(-8, -74, 16, 38, 3)} fill={palette.honey} lift={2} />
})
