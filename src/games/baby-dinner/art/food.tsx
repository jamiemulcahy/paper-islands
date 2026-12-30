import { memo } from 'react'
import { blob, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Dollop } from '../../../worlds/baby-house/shared/props.tsx'
import type { Food } from '../logic.ts'

export const MASH: Record<Food, string> = {
  banana: mix('honey', 'snow', 0.5),
  strawberry: mix('berry', 'snow', 0.28),
  carrot: mix('honey', 'berry', 0.38),
  lemon: mix('honey', 'snow', 0.18),
  broccoli: mix('pine', 'honey', 0.32),
  peas: mix('moss', 'honey', 0.35),
}
/** All of them together, evenly. */
export const blend = (foods: readonly Food[]): string => foods.reduce((tone, food, i) => (i ? mix(tone, MASH[food], 1 / (i + 1)) : MASH[food]), palette.honey as string)

const leaf = mix('moss', 'pine', 0.45)

const DRAWN: Record<Food, () => React.ReactNode> = {
  banana: () => (
    <g transform="rotate(-8)">
      <Paper d="M-58 -34C-50 22 -4 54 54 34Q66 28 62 16C22 18 -16 -4 -32 -48Q-46 -54 -58 -34Z" fill={palette.honey} lift={3} />
      <path d="M-48 -34C-36 8 4 36 58 24" fill="none" stroke={mix('honey', 'ginger', 0.45)} strokeWidth={5} strokeLinecap="round" />
      <Paper d={slab(-54, -62, 16, 22, 3, 0.05)} fill={shade.wood} lift={1} />
    </g>
  ),
  strawberry: () => (
    <g>
      <Paper d={blob([[0, 58], [-36, 28], [-52, -10], [-36, -36], [0, -34], [36, -36], [52, -10], [36, 28]])} fill={mix('berry', 'honey', 0.06)} lift={3} />
      <path d={[[-24, -8], [0, -14], [24, -8], [-12, 12], [12, 12], [0, 34], [-32, 10], [32, 10]].map(([x = 0, y = 0]) => `M${x} ${y - 6}Q${x + 5} ${y} ${x} ${y + 6}Q${x - 5} ${y} ${x} ${y - 6}Z`).join('')} fill={mix('honey', 'snow', 0.4)} />
      <Paper d="M0 -62L8 -42Q26 -56 44 -44Q32 -32 18 -28Q12 -14 0 -18Q-12 -14 -18 -28Q-32 -32 -44 -44Q-26 -56 -8 -42Z" fill={leaf} lift={2} />
    </g>
  ),
  carrot: () => (
    <g transform="rotate(32)">
      {[-22, 0, 22].map((turn) => (
        <Paper key={turn} transform={`translate(0 -34) rotate(${turn})`} d={blob([[-6, 4], [-13, -28], [0, -50], [13, -28], [6, 4]])} fill={turn ? leaf : mix(leaf, 'moss', 0.5)} lift={1.5} />
      ))}
      <Paper d={blob([[-28, -32], [0, -42], [28, -32], [26, 0], [8, 58], [0, 66], [-8, 58], [-26, 0]])} fill={mix('honey', 'berry', 0.4)} lift={3} />
      <path d="M-26 -14L-8 -12M26 0L10 2M-18 20L-4 21M14 34L4 34" stroke={mix('honey', 'berry', 0.68)} strokeWidth={4.5} strokeLinecap="round" />
    </g>
  ),
  lemon: () => (
    <g transform="rotate(-14)">
      <Paper d={blob([[-62, 0], [-46, -26], [0, -42], [46, -26], [64, 0], [46, 26], [0, 42], [-46, 26]])} fill={mix('honey', 'snow', 0.16)} lift={3} />
      <path d={disc(-20, -16, 4, 1) + disc(4, 14, 4, 2) + disc(22, -14, 4, 3) + disc(-28, 12, 4, 4) + disc(32, 10, 4, 5)} fill={mix('honey', 'ginger', 0.3)} />
      <Paper d={blob([[42, -28], [62, -52], [86, -46], [72, -24], [52, -20]])} fill={leaf} lift={1.5} />
    </g>
  ),
  broccoli: () => (
    <g>
      <Paper d={blob([[-14, 0], [14, 0], [16, 34], [22, 58], [-22, 58], [-16, 34]])} fill={mix('moss', 'honey', 0.35)} lift={2} />
      <Paper d={blob([[-14, 14], [-44, -8], [-34, -20], [-6, 4]]) + blob([[14, 14], [44, -8], [34, -20], [6, 4]])} fill={mix('moss', 'honey', 0.25)} lift={1.5} />
      {[[-38, -22, 27], [38, -22, 27], [-16, -44, 28], [20, -44, 28], [0, -20, 28]].map(([x = 0, y = 0, r = 0], i) => (
        <Paper key={i} d={disc(x, y, r, i + 2, 0.1)} fill={mix('pine', 'moss', 0.15 + (i % 3) * 0.14)} lift={2} />
      ))}
      <path d={[[-42, -30], [-24, -52], [12, -54], [32, -34], [-4, -28]].map(([x = 0, y = 0], i) => disc(x, y, 4.5, i + 1)).join('')} fill={mix('moss', 'snow', 0.25)} />
    </g>
  ),
  peas: () => (
    <g transform="rotate(-16)">
      <Paper d={blob([[-74, -4], [-40, -28], [0, -34], [40, -28], [76, -6], [42, 26], [0, 34], [-42, 24]])} fill={leaf} lift={3} />
      <path d={blob([[-60, -4], [-34, -18], [0, -22], [34, -18], [60, -5], [34, 15], [0, 21], [-34, 14]])} fill={mix(leaf, 'night', 0.25)} />
      {[-38, -13, 13, 38].map((x, i) => (
        <Paper key={x} d={disc(x, -2, i % 3 ? 17 : 14, i + 1)} fill={mix('moss', 'honey', 0.3)} lift={1.5} />
      ))}
      <Paper d="M72 -8Q90 -12 92 -30L100 -28Q100 -2 74 2Z" fill={leaf} lift={1} />
    </g>
  ),
}
export const FoodPiece = memo(function FoodPiece({ food }: { food: Food }) {
  const Drawn = DRAWN[food]
  return <Drawn />
})

/** The mixing bowl, its rim at y -40. Food shows above the rim, then becomes mash that sinks as it's eaten. */
export function Bowl({ foods, mashed, left }: { foods: readonly Food[]; mashed: number; left: number }) {
  const tone = blend(foods)
  const y = -40 + (1 - left) * 24
  return (
    <g>
      <path d={blob([[-138, -40], [-80, -62], [0, -68], [80, -62], [138, -40], [80, -20], [0, -14], [-80, -20]])} fill={mix('dusk', 'night', 0.25)} />
      {mashed < 1 &&
        foods.map((food, i) => (
          <g key={food} transform={`translate(${(i - (foods.length - 1) / 2) * 74} ${-66 - (i % 2) * 10}) scale(0.8)`}>
            <FoodPiece food={food} />
          </g>
        ))}
      {mashed >= 1 && left > 0 && (
        <g>
          <Paper d={blob([[-118 * (0.7 + left * 0.3), y], [-66, y - 22 - left * 14], [-14, y - 18 - left * 24], [42, y - 24 - left * 14], [118 * (0.7 + left * 0.3), y], [60, y + 20], [-60, y + 20]])} fill={tone} lift={2} />
          {/* Each food's own colour, until it's all mashed in. */}
          {foods.map((food, i) =>
            mashed < 5 ? <path key={food} d={disc(-62 + i * 58, y - 16 - (i % 2) * 12, 25 - mashed * 4, i + 2, 0.16) + disc(-34 + i * 40, y - 2, 15 - mashed * 2, i + 5, 0.16)} fill={MASH[food]} /> : null,
          )}
          <path d={`M-46 ${y - 20}Q-10 ${y - 34} 26 ${y - 20}`} fill="none" stroke={mix(tone, 'snow', 0.45)} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}
      <Paper d="M-140 -40Q-80 -14 0 -14Q80 -14 140 -40Q136 40 76 72L-76 72Q-136 40 -140 -40Z" fill={mix('dusk', 'haze', 0.22)} lift={5} />
      <path d="M-134 -14Q-76 14 0 14Q76 14 134 -14L128 8Q70 34 0 34Q-70 34 -128 8Z" fill={palette.snow} />
      <Paper d={slab(-62, 68, 124, 16, 3)} fill={mix('dusk', 'night', 0.1)} lift={2} />
    </g>
  )
}

export const Masher = memo(function Masher() {
  return (
    <g>
      <Paper d={slab(-11, -168, 22, 64, 3)} fill={mix('berry', 'plum', 0.1)} lift={2} />
      <path d="M0 -108L0 -72M0 -78Q-44 -72 -44 -34M0 -78Q44 -72 44 -34" fill="none" stroke={mix('haze', 'dusk', 0.4)} strokeWidth={10} strokeLinecap="round" />
      <Paper d={blob([[-62, -34], [0, -44], [62, -34], [56, -18], [0, -12], [-56, -18]])} fill={palette.haze} lift={2} />
    </g>
  )
})

/** The bowl of the spoon is at -44,0 so the hand doesn't hide it. */
export const Spoon = memo(function Spoon({ tone }: { tone: string | null }) {
  return (
    <g>
      <Paper d={slab(-14, -8, 122, 16, 3)} fill={mix('berry', 'honey', 0.1)} lift={2} />
      <Paper d={blob([[-90, 0], [-74, -26], [-40, -30], [-12, -12], [-12, 12], [-40, 30], [-74, 26]])} fill={mix('berry', 'honey', 0.1)} lift={3} />
      {tone && (
        <g transform="translate(-50 -7)">
          <Dollop tone={tone} size={1.15} seed={4} />
        </g>
      )}
    </g>
  )
})

/** A bottle of milk, lying with its teat to the left. `full` from 1 to 0. */
export const Bottle = memo(function Bottle({ full }: { full: number }) {
  return (
    <g transform="rotate(-12)">
      <Paper d={blob([[-88, 0], [-76, -11], [-56, -18], [-56, 18], [-76, 11]])} fill={mix('honey', 'ginger', 0.3)} lift={2} />
      <Paper d={slab(-60, -31, 24, 62, 3)} fill={mix('moss', 'pine', 0.3)} lift={2} />
      <Paper d={blob([[-36, -28], [-10, -36], [72, -36], [88, -24], [88, 24], [72, 36], [-10, 36], [-36, 28]])} fill={mix('haze', 'snow', 0.45)} lift={3} />
      <path d={slab(82 - 112 * full, -28, 112 * full, 56, 4)} fill={mix('snow', '#ffffff', 0.7)} />
      <path d="M0 -34V-14M24 -34V-20M48 -34V-14" stroke={palette.dusk} strokeWidth={5} strokeLinecap="round" />
    </g>
  )
})
