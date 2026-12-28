import { memo, useId } from 'react'
import { blob, cut, disc, slab, snowLine } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Hill, LightFill, Pine } from '../../../art/scenery.tsx'
import { BLEED } from '../../../core/geometry.ts'

/** The back edge of the counter. */
export const COUNTER = 530
const wall = mix(mix('berry', 'snow', 0.74), 'honey', 0.2)
const top = mix('ginger', 'snow', 0.42)
const front = mix('pine', 'moss', 0.35)

/** Inside the bakery: shop window on the left, warm shelf on the right, and a long counter. */
export const Shop = memo(function Shop() {
  return (
    <g>
      <rect {...BLEED} fill={wall} />
      {/* A papered wall: faint wide stripes. */}
      {Array.from({ length: 28 }, (_, i) => (
        <path key={i} d={slab(-1390 + i * 160, BLEED.y, 78, 2100, i + 1, 0.0008)} fill={mix(wall, 'snow', 0.15)} />
      ))}
      <ShopWindow />
      <HighShelf />
      <Counter />
    </g>
  )
})

const ShopWindow = memo(function ShopWindow() {
  return (
    <g>
      <clipPath id="bakery-window">
        <path d={slab(78, 92, 504, 440, 2, 0.004)} />
      </clipPath>
      <Paper d={slab(52, 66, 556, 520, 3, 0.004)} fill={shade.wood} lift={5} />
      <g clipPath="url(#bakery-window)">
        <rect x={60} y={80} width={540} height={480} fill={mix('dusk', 'night', 0.3)} />
        <path d={blob([[60, 250], [180, 222], [330, 252], [480, 214], [600, 240], [600, 420], [60, 420]])} fill={mix('dusk', 'haze', 0.18)} />
        <path d={disc(520, 158, 26, 4)} fill={mix('snow', 'honey', 0.18)} />
        {([[128, 150], [210, 196], [168, 280], [560, 262], [470, 122], [250, 118], [108, 230], [540, 330]] as const).map(([x, y], i) => (
          <path key={i} d={disc(x, y, 4 + (i % 3), i + 1, 0.12)} fill={palette.snow} opacity={0.75} />
        ))}
        <g transform="translate(60 372)">
          <Hill points={[[-20, 10], [140, -26], [320, 12], [460, -20], [600, 0]]} fill={mix('haze', 'dusk', 0.22)} lift={4} />
        </g>
        <Pine x={124} y={440} scale={0.56} seed={3} tone={mix('pine', 'dusk', 0.2)} />
        <Pine x={548} y={446} scale={0.48} seed={6} tone={mix('pine', 'dusk', 0.25)} />
        <g transform="translate(60 440)">
          <Hill points={[[-20, 6], [160, -10], [340, 14], [600, -12]]} fill={mix('snow', 'haze', 0.4)} lift={4} />
        </g>
      </g>
      <Paper d={slab(324, 90, 12, 440, 4, 0.004)} fill={shade.wood} lift={1.5} />
      <path d={snowLine([[80, 532], [200, 524], [322, 532]], 20, 4)} fill={palette.snow} />
      <path d={snowLine([[338, 532], [460, 525], [580, 532]], 20, 7)} fill={palette.snow} />
      <Valance />
    </g>
  )
})

/** Scalloped blind along the top of the window, the same stripes as the awning outside. */
function Valance() {
  const count = 8
  const width = 580 / count
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const x = 40 + i * width
        const w = width + 1
        return (
          <Paper key={i} d={`M${x} 46L${x + w} 46L${x + w} 92Q${x + w} 124 ${x + w / 2} 126Q${x} 124 ${x} 92Z`} fill={i % 2 ? palette.snow : mix('berry', 'plum', 0.1)} lift={2} edge={false} />
        )
      })}
      <Paper d={slab(32, 34, 596, 24, 6, 0.004)} fill={shade.woodLight} lift={3} />
    </g>
  )
}

const crust = mix('ginger', 'honey', 0.35)

function Loaf({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Paper d={blob([[-78, -4], [-84, -40], [-56, -74], [0, -84], [56, -74], [84, -40], [78, -4], [0, 0]])} fill={crust} lift={3} />
      {[-42, 0, 42].map((cx) => (
        <path key={cx} d={blob([[cx - 16, -34], [cx - 2, -62], [cx + 14, -68], [cx + 6, -42], [cx - 6, -22]])} fill={mix(crust, 'snow', 0.5)} />
      ))}
    </g>
  )
}

function Jar({ x, y, fill, height = 104, lid }: { x: number; y: number; fill: string; height?: number; lid: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={`M-38 0Q-44 -4 -44 -14L-43 ${-height + 18}Q-42 ${-height} -28 ${-height}L28 ${-height}Q42 ${-height} 43 ${-height + 18}L44 -14Q44 -4 38 0Z`} fill={mix('haze', 'snow', 0.5)} lift={3} />
      <path d={blob([[-35, -8], [-36, -height * 0.52], [-12, -height * 0.6], [14, -height * 0.54], [36, -height * 0.62], [35, -8], [0, -5]])} fill={fill} />
      <Paper d={slab(-36, -height - 15, 72, 20, 4)} fill={lid} lift={1.5} />
    </g>
  )
}

/** Loaves and jam. Put away for the party, when there are faces in front of it. */
export const Shelf = memo(function Shelf() {
  const y = 292
  return (
    <g>
      <Paper d={cut([[724, y + 14], [750, y + 14], [750, y + 38], [736, y + 66], [724, y + 74]], 3)} fill={shade.woodDark} lift={2} />
      <Paper d={cut([[1110, y + 14], [1136, y + 14], [1136, y + 38], [1122, y + 66], [1110, y + 74]], 5)} fill={shade.woodDark} lift={2} />
      <Loaf x={778} y={y} />
      <Loaf x={926} y={y} scale={0.92} />
      <Jar x={1046} y={y} fill={mix('berry', 'plum', 0.15)} lid={shade.woodDark} />
      <Jar x={1138} y={y} fill={palette.honey} height={82} lid={shade.woodDark} />
      <Paper d={slab(676, y, 520, 24, 6, 0.004)} fill={shade.woodLight} lift={4} />
    </g>
  )
})

/** Only seen on a screen held upright. */
const HighShelf = memo(function HighShelf() {
  return (
    <g transform="translate(0 -420)">
      <Loaf x={300} y={210} scale={1.05} />
      <Loaf x={476} y={210} />
      <Jar x={640} y={210} fill={palette.moss} lid={shade.woodDark} height={120} />
      <Jar x={748} y={210} fill={mix('ginger', 'plum', 0.3)} lid={shade.woodDark} height={96} />
      <Jar x={856} y={210} fill={palette.honey} lid={shade.woodDark} height={120} />
      <Loaf x={1010} y={210} scale={1.05} />
      <Paper d={slab(1130, 128, 180, 82, 3, 0.01)} fill={mix('dusk', 'haze', 0.2)} lift={3} />
      <Paper d={slab(1122, 112, 196, 26, 4, 0.01)} fill={mix('dusk', 'night', 0.2)} lift={2} />
      <Paper d={slab(180, 210, 1240, 28, 6, 0.002)} fill={shade.woodLight} lift={4} />
    </g>
  )
})

const Counter = memo(function Counter() {
  return (
    <g>
      <path d={slab(BLEED.x, COUNTER - 12, BLEED.width, 40, 2, 0.0004)} fill={shade.shadow} opacity={0.1} />
      <Paper d={slab(BLEED.x, COUNTER, BLEED.width, 440, 3, 0.0004)} fill={top} lift={0} />
      {[584, 660, 752, 862].map((y, i) => (
        <path key={y} d={slab(BLEED.x, y, BLEED.width, 3 + i, i + 3, 0.0008)} fill={mix(top, 'ginger', 0.3)} />
      ))}
      <rect x={BLEED.x} y={966} width={BLEED.width} height={1600} fill={front} />
      {Array.from({ length: 16 }, (_, i) => (
        <Paper key={i} d={slab(-1370 + i * 290, 1036, 250, 330, i + 2, 0.004)} fill={mix(front, 'snow', 0.1)} lift={2} />
      ))}
      <rect x={BLEED.x} y={966} width={BLEED.width} height={36} fill={shade.shadow} opacity={0.12} />
      <Paper d={slab(BLEED.x, 938, BLEED.width, 44, 5, 0.0004)} fill={mix(top, 'ginger', 0.28)} lift={5} />
      {/* The shop floor, for a screen held upright. */}
      <rect x={BLEED.x} y={1420} width={BLEED.width} height={1100} fill={mix('ginger', 'plum', 0.35)} />
      <Paper d={slab(BLEED.x, 1396, BLEED.width, 34, 4, 0.0004)} fill={mix(front, 'night', 0.3)} lift={3} />
      <OnTheFloor />
    </g>
  )
})

/** A sack of flour and a basket of long loaves in front of the counter, for a screen held upright. Below y = 1100. */
function OnTheFloor() {
  const cloth = mix('snow', 'ginger', 0.2)
  const wicker = mix('ginger', 'snow', 0.22)
  return (
    <g>
      <g transform="translate(290 1500)">
        <path d={blob([[-150, 0], [0, -14], [160, -4], [180, 16], [10, 28], [-140, 18]])} fill={shade.shadow} opacity={0.16} />
        <Paper d={blob([[-120, 8], [-140, -90], [-124, -200], [-70, -252], [-30, -262], [-44, -300], [0, -312], [46, -300], [30, -262], [74, -250], [126, -198], [140, -88], [118, 8], [0, 16]])} fill={cloth} lift={4} />
        <path d={blob([[-44, -264], [0, -252], [44, -264], [42, -250], [0, -238], [-42, -250]])} fill={mix('berry', 'plum', 0.12)} />
        {/* An ear of wheat. */}
        <path d="M0 -40V-190" stroke={shade.wood} strokeWidth={6} strokeLinecap="round" />
        <path d={[-176, -148, -120].map((y) => `M0 ${y + 22}Q-34 ${y + 12} -32 ${y - 16}Q-6 ${y - 8} 0 ${y + 22}ZM0 ${y + 22}Q34 ${y + 12} 32 ${y - 16}Q6 ${y - 8} 0 ${y + 22}Z`).join('')} fill={palette.honey} />
      </g>
      <g transform="translate(1290 1500)">
        <path d={blob([[-170, 0], [0, -14], [180, -4], [200, 16], [10, 28], [-160, 18]])} fill={shade.shadow} opacity={0.16} />
        {[[-74, -14], [-18, -4], [40, 6], [90, 15]].map(([x = 0, lean = 0], i) => (
          <g key={x} transform={`translate(${x} -120) rotate(${lean})`}>
            <Paper d={blob([[-28, 60], [-32, -90], [-20, -186 + (i % 2) * 26], [0, -204 + (i % 2) * 26], [20, -186 + (i % 2) * 26], [32, -90], [28, 60]])} fill={mix(crust, 'ginger', (i % 2) * 0.3)} lift={3} />
            {[-140, -90, -40].map((y) => (
              <path key={y} d={blob([[-16, y + 14], [-4, y - 2], [16, y - 12], [8, y + 6], [-6, y + 18]])} fill={mix(crust, 'snow', 0.5)} />
            ))}
          </g>
        ))}
        <Paper d={cut([[-150, -140], [150, -140], [124, 10], [-124, 10]], 4, 0.02)} fill={wicker} lift={4} />
        {[0, 1, 2, 3].map((row) => (
          <path key={row} d={Array.from({ length: 9 }, (_, i) => slab(-132 + row * 7 + i * (29.5 - row * 1.5) + (row % 2) * 8, -108 + row * 28, 19, 13, i + row)).join('')} fill={mix(wicker, 'plum', 0.3)} />
        ))}
        <Paper d={slab(-160, -152, 320, 26, 7, 0.01)} fill={mix(wicker, 'ginger', 0.4)} lift={2.5} />
      </g>
    </g>
  )
}

/** A thin slip of counter, drawn over the visitors at the party so they stand behind it. */
export const CounterEdge = memo(function CounterEdge() {
  return <path d={slab(BLEED.x, COUNTER, BLEED.width, 50, 3, 0.0004)} fill={top} />
})

/** Paper lamps strung across the shop for the party. */
export const PartyLamps = memo(function PartyLamps() {
  const swags = [-1240, -720, -200, 320, 840, 1360, 1880, 2400]
  const glow = useId()
  return (
    <g>
      <LightFill id={glow} />
      {swags.map((x, s) => (
        <g key={x} transform={`translate(${x} -6)`}>
          <path d="M0 0Q260 124 520 0" fill="none" stroke={shade.woodDark} strokeWidth={4} />
          {[0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => {
            const [cx, cy] = [520 * t, 248 * t * (1 - t) + 17]
            return (
              <g key={t} transform={`translate(${cx} ${cy})`}>
                <circle cy={4} r={66} fill={`url(#${glow})`} pointerEvents="none" opacity={0.75} />
                <path d={slab(-6, -18, 12, 12, 2)} fill={shade.woodDark} />
                <Paper d={disc(0, 4, 15, i + s + 1)} fill={mix('honey', 'snow', 0.25)} lift={1} />
              </g>
            )
          })}
        </g>
      ))}
    </g>
  )
})

/** Where Pip stands, with a saucer for spare buttons. x, y is the middle of the lid. */
export const Tin = memo(function Tin({ x, y }: { x: number; y: number }) {
  const paint = mix('dusk', 'haze', 0.18)
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(-172, 12, 344, 150, 3, 0.006)} fill={paint} lift={5} />
      <path d={slab(-171, 52, 342, 14, 5, 0.004)} fill={palette.snow} />
      <Paper d={slab(-184, -2, 368, 34, 4, 0.006)} fill={mix('dusk', 'night', 0.25)} lift={3} />
    </g>
  )
})

export const Saucer = memo(function Saucer({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(-26, -12, 52, 12, 2)} fill={mix('snow', 'haze', 0.5)} lift={1} />
      <Paper d="M-74 -30L74 -30Q62 -8 30 -7L-30 -7Q-62 -8 -74 -30Z" fill={palette.snow} lift={2} />
    </g>
  )
})

/** The dish the buttons wait in, r 205, around 0,0. */
export const Dish = memo(function Dish() {
  return (
    <g>
      <Paper d={disc(0, 0, 208, 5, 0.008)} fill={mix('pine', 'moss', 0.2)} lift={5} />
      <path d={disc(0, 0, 186, 8, 0.008)} fill={mix('pine', 'night', 0.12)} />
      <path d={disc(0, 0, 170, 4, 0.008)} fill="none" stroke={mix('pine', 'moss', 0.35)} strokeWidth={5} strokeDasharray="0.1 19" strokeLinecap="round" />
    </g>
  )
})
