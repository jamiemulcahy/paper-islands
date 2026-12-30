import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { Halo } from '../../../art/scenery.tsx'
import { Outlook, PAINTS, Room, Rug } from '../../../worlds/baby-house/shared/Room.tsx'
import { Ball, Book, Cuddly, Duck, Fly, Sock, starAt } from '../../../worlds/baby-house/shared/props.tsx'
import { both } from '../../../worlds/baby-house/shared/clothes.tsx'
import type { Teddy } from '../../../worlds/baby-house/shared/saved.ts'
import type { SpotId } from '../logic.ts'

export const BABY = { x: 500, y: 800, scale: 0.98 } as const
export const TEDDY = { x: 690, y: 690 } as const
export const MOBILE = { x: 500, y: 60 } as const
export const LAMP = { x: 1460, y: 452 } as const
export const PEG = { x: 950, y: 430 } as const
export const HIDING: Record<SpotId, { x: number; y: number }> = { drawer: { x: 1410, y: 676 }, box: { x: 1130, y: 780 }, cushions: { x: 930, y: 836 } }
/** What the only light left would make of the wallpaper. */
export const LAMPLESS = mix(mix('dusk', 'night', 0.28), 'plum', 0.3)
const wood = mix(shade.woodLight, 'snow', 0.25)

export const Bedroom = memo(function Bedroom() {
  return (
    <Room paint={PAINTS.bed} floor={752}>
      <Outlook x={1060} y={176} width={230} height={250} evening curtain={mix('dusk', 'haze', 0.15)} />
      {/* Stars from the night light, once the lamp is off. */}
      <g opacity={0} data-night-only="" data-night="lit">
        <path d={[[240, 330, 20], [330, 190, 15], [760, 300, 20], [860, 180, 14], [700, 130, 12], [1400, 260, 20], [1500, 150, 14], [960, 300, 12], [160, 520, 13], [1350, 90, 12]].map(([x = 0, y = 0, r = 9]) => starAt(x, y, r)).join('')} fill={mix('honey', 'snow', 0.4)} />
      </g>
      <Rug x={800} y={880} rx={640} ry={96} tone={mix('dusk', 'haze', 0.25)} trim={mix('haze', 'snow', 0.4)} />
      <Paper d={disc(PEG.x, PEG.y - 96, 13, 4)} fill={shade.woodDark} lift={2} />
      {/* The chest of drawers. */}
      <Paper d={slab(1258, 560, 304, 300, 3, 0.004)} fill={wood} lift={7} />
      <Paper d={slab(1240, 540, 340, 28, 4, 0.003)} fill={mix(wood, 'plum', 0.12)} lift={3} />
      <path d={slab(1282, 590, 256, 116, 2, 0.004)} fill={mix('ginger', 'plum', 0.5)} />
      <Drawer x={1410} y={782} />
      <Paper d={slab(1276, 858, 28, 26, 3) + slab(1516, 858, 28, 26, 4)} fill={shade.woodDark} lift={1} />
      {/* The cot, from the back. It keeps some light at night. */}
      <g data-night={mix('honey', 'snow', 0.5)}>
        <Halo x={500} y={560} r={420} strength={0.7} />
        {[-1, 1].map((side) => (
          <g key={side}>
            <Paper d={slab(500 + side * 330 - 20, 440, 40, 440, 3, 0.008)} fill={wood} lift={5} />
            <Paper d={disc(500 + side * 330, 432, 28, 4)} fill={wood} lift={3} />
          </g>
        ))}
        <Paper d={blob([[176, 540], [240, 478], [500, 446], [760, 478], [824, 540], [824, 580], [500, 552], [176, 580]])} fill={wood} lift={4} />
        <path d={starAt(500, 504, 22)} fill={palette.honey} />
        {[-240, -160, -80, 0, 80, 160, 240].map((x) => (
          <Paper key={x} d={slab(500 + x - 9, 548, 18, 260, 5, 0.02)} fill={wood} lift={1.5} />
        ))}
        <Paper d={blob([[220, 700], [300, 640], [500, 624], [700, 640], [780, 700], [770, 800], [230, 800]])} fill={mix('snow', 'haze', 0.2)} lift={3} />
      </g>
    </Room>
  )
})

/** The near side of the cot, let down so she can reach in. */
export const CotFront = memo(function CotFront() {
  return (
    <g>
      <Paper d={slab(178, 800, 644, 78, 4, 0.004)} fill={mix(wood, 'plum', 0.06)} lift={5} />
      <Paper d={slab(166, 782, 668, 30, 5, 0.004)} fill={wood} lift={3} />
      <path d={starAt(330, 844, 18) + disc(500, 844, 17, 3) + starAt(670, 844, 18)} fill={palette.honey} />
    </g>
  )
})

function Drawer({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(-128, -56, 256, 112, 3, 0.005)} fill={mix(wood, 'snow', 0.18)} lift={2} />
      <Paper d={disc(-60, 0, 13, 2) + disc(60, 0, 13, 3)} fill={palette.honey} lift={2} />
    </g>
  )
}

/** What hides it. Drawn round 0,0; it slides out of the way when `open`. */
export function Cover({ spot, open }: { spot: SpotId; open: boolean }) {
  const away = { drawer: 'translate(0px, 62px)', box: 'translate(-92px, -34px) rotate(-38deg)', cushions: 'translate(-104px, 16px) rotate(-16deg)' }[spot]
  return (
    <g className="hiding" style={{ transform: open ? away : 'translate(0px, 0px)' }}>
      {spot === 'drawer' && <Drawer x={0} y={-28} />}
      {spot === 'box' && (
        <g>
          <Paper d={slab(-102, -66, 204, 46, 3, 0.01)} fill={mix('berry', 'plum', 0.12)} lift={4} />
          <Paper d={blob([[-10, -66], [-54, -108], [-70, -76], [0, -62], [70, -76], [54, -108], [10, -66]])} fill={palette.honey} lift={2} />
        </g>
      )}
      {spot === 'cushions' && (
        <g>
          <Paper d={blob([[-92, -56], [0, -70], [92, -58], [82, 0], [94, 54], [0, 64], [-94, 56], [-82, 0]])} fill={mix('moss', 'pine', 0.15)} lift={5} />
          <path d={[[-46, -26], [0, -34], [46, -26], [-46, 22], [0, 14], [46, 22]].map(([x = 0, y = 0]) => starAt(x, y, 12)).join('')} fill={mix('moss', 'snow', 0.65)} />
        </g>
      )}
    </g>
  )
}
/** The part of the hat box that stays put, in front of what's inside. */
export const BoxFront = memo(function BoxFront() {
  return (
    <g>
      <Paper d={slab(-94, -32, 188, 108, 5, 0.01)} fill={mix('berry', 'snow', 0.45)} lift={4} />
      <path d={[-70, -24, 22, 68].map((x, i) => slab(x - 8, -30, 18, 104, i + 1, 0.02)).join('')} fill={mix('berry', 'snow', 0.65)} />
    </g>
  )
})

export function Found({ spot, teddy }: { spot: SpotId; teddy: Teddy | null }) {
  if (teddy) return <Cuddly kind={teddy} />
  if (spot === 'drawer') return <g transform="translate(0 10) scale(1.1)"><Sock kind={1} /></g>
  return spot === 'box' ? <Duck /> : <g transform="scale(0.8)"><Ball /></g>
}

export function LampStand({ on }: { on: boolean }) {
  return (
    <g>
      <Paper d={blob([[-34, 88], [-20, 40], [-10, 14], [10, 14], [20, 40], [34, 88]])} fill={mix('dusk', 'haze', 0.2)} lift={3} />
      <Paper d={cut([[-40, -66], [40, -66], [72, 24], [-72, 24]], 3, 0.01)} fill={on ? mix('honey', 'snow', 0.25) : mix('dusk', 'haze', 0.35)} lift={3} />
      <path d={starAt(0, -18, 18)} fill={on ? palette.snow : mix('dusk', 'haze', 0.6)} />
    </g>
  )
}

/** Six shapes on threads: one for each note of the tune, low to high. */
export const HANGING = [-150, -92, -32, 32, 92, 150] as const
export function Mobile({ rung, note }: { rung: number; note: number }) {
  const tones = [mix('berry', 'honey', 0.2), palette.honey, palette.snow, mix('moss', 'pine', 0.2), mix('dusk', 'haze', 0.4), palette.honey]
  const shapes = [
    'M0 24C-38 0 -18 -28 0 -8C18 -28 38 0 0 24Z',
    starAt(0, 0, 28),
    blob([[-32, 10], [-22, -8], [-2, -20], [20, -10], [34, 8], [16, 18], [-18, 18]]),
    disc(0, 0, 23, 3),
    'M-28 2Q0 -24 22 -2L36 -14L34 16L22 6Q0 26 -28 2Z',
    'M6 -28A28 28 0 1 0 24 20A23 23 0 1 1 6 -28Z',
  ]
  return (
    <g>
      <path d="M0 -400L0 30" stroke={shade.woodDark} strokeWidth={5} />
      <Paper d={blob([[-170, 40], [0, 18], [170, 40], [170, 54], [0, 34], [-170, 54]])} fill={wood} lift={3} />
      <Paper d={disc(0, 26, 17, 4)} fill={palette.berry} lift={2} />
      {HANGING.map((x, i) => {
        const y = 122 + (i % 2) * 34
        return (
          <g key={x}>
            <path d={`M${x} 44L${x} ${y - 20}`} stroke={palette.snow} strokeWidth={3} />
            {/* Lit while its note rings. */}
            <g className="fade" style={{ opacity: rung > 0 && note === i ? 1 : 0 }}>
              <Halo x={x} y={y} r={62} strength={2} />
            </g>
            <Paper d={shapes[i] ?? ''} fill={tones[i] ?? palette.honey} lift={2.5} transform={`translate(${x} ${y})`} />
          </g>
        )
      })}
    </g>
  )
}

export const BedBlanket = memo(function BedBlanket() {
  const tone = mix('dusk', 'haze', 0.3)
  return (
    <g>
      <Paper d={blob([[-300, 26], [-262, -56], [-140, -92], [0, -104], [140, -92], [262, -56], [300, 26], [270, 104], [0, 112], [-270, 104]])} fill={tone} lift={4} />
      <Paper d={blob([[-272, -30], [-250, -70], [-140, -104], [0, -118], [140, -104], [250, -70], [272, -30], [130, -64], [0, -76], [-130, -64]])} fill={palette.snow} lift={2} />
      <path d={[[-200, 20], [-100, -10], [0, -20], [100, -10], [200, 20], [-150, 68], [-50, 46], [50, 46], [150, 68]].map(([x = 0, y = 0]) => starAt(x, y, 15)).join('')} fill={palette.honey} />
    </g>
  )
})
export const HungBlanket = memo(function HungBlanket() {
  return (
    <g>
      <Paper d={blob([[0, -96], [44, -70], [66, 20], [74, 96], [0, 104], [-74, 96], [-66, 20], [-44, -70]])} fill={mix('dusk', 'haze', 0.3)} lift={4} />
      <path d={[[-26, -20], [24, -6], [-34, 48], [30, 56]].map(([x = 0, y = 0]) => starAt(x, y, 14)).join('')} fill={palette.honey} />
      <path d="M-73 84Q0 96 73 84L74 97Q0 108 -74 97Z" fill={palette.snow} />
    </g>
  )
})

/** The bedtime book, about 560 across. Page 0 is the cover. */
export function Story({ page }: { page: number }) {
  const cover = mix('dusk', 'night', 0.25)
  if (page === 0) return <g transform="scale(2.6)"><Book tone={cover} mark="moon" /></g>
  const scene = [mix('moss', 'snow', 0.5), mix('haze', 'dusk', 0.25), mix('dusk', 'night', 0.35)][page - 1]
  return (
    <g>
      <Paper d={slab(-296, -186, 592, 380, 3, 0.004)} fill={cover} lift={7} />
      <Paper d={cut(both([[0, -166], [70, -176], [190, -178], [280, -172], [280, 176], [190, 170], [70, 170], [0, 180]]), 3, 0.002)} fill={palette.snow} lift={2} />
      <path d={slab(-250, -142, 500, 282, 5, 0.006)} fill={scene} />
      {page === 1 && (
        <g>
          <path d={blob([[-248, 60], [-100, 40], [80, 52], [248, 36], [248, 138], [-248, 138]])} fill={mix('dusk', 'haze', 0.4)} />
          <path d="M-190 60Q-196 -10 -176 -60M-160 56Q-160 0 -140 -36M200 50Q200 -20 184 -64" stroke={palette.pine} strokeWidth={8} fill="none" strokeLinecap="round" />
          <g transform="translate(0 16) scale(1.5)"><Duck /></g>
        </g>
      )}
      {page === 2 && (
        <g>
          <Paper d="M-120 6Q-20 -96 90 -14L160 -66L150 80L90 22Q-20 108 -120 6Z" fill={palette.honey} lift={3} />
          <path d="M-78 -4Q-64 10 -50 -4M-16 -30Q12 4 -16 40M30 -34Q58 4 30 42" fill="none" stroke={palette.night} strokeWidth={7} strokeLinecap="round" />
          <path d={disc(-168, -30, 13, 1) + disc(-186, -76, 9, 2) + disc(-160, -112, 6, 3)} fill={palette.snow} />
          <path d="M-220 138Q-204 90 -222 50M210 138Q196 90 214 60M180 138Q172 110 180 86" stroke={mix('pine', 'moss', 0.4)} strokeWidth={10} fill="none" strokeLinecap="round" />
        </g>
      )}
      {page === 3 && (
        <g>
          <Paper d={disc(0, -16, 88, 4, 0.01)} fill={mix('snow', 'honey', 0.3)} lift={4} />
          <path d="M-46 -22Q-30 -6 -14 -22M14 -22Q30 -6 46 -22M-12 20Q0 30 12 20" fill="none" stroke={palette.night} strokeWidth={7} strokeLinecap="round" />
          <path d={[[-190, -90], [-150, 20], [170, -96], [200, 30], [-100, -110]].map(([x = 0, y = 0]) => starAt(x, y, 16)).join('')} fill={palette.honey} />
          <path d={blob([[-248, 100], [-100, 70], [90, 92], [248, 72], [248, 138], [-248, 138]])} fill={mix('pine', 'night', 0.3)} />
        </g>
      )}
      <path d="M0 -168L0 178" stroke={mix('haze', 'snow', 0.4)} strokeWidth={5} />
      {/* A corner that asks to be turned. */}
      <Paper d="M278 174L278 104L206 170Z" fill={mix('haze', 'snow', 0.35)} lift={2} />
    </g>
  )
}

/** The page she has just turned, swinging over from right to left about the middle of the book. */
export function TurningPage() {
  return (
    <Fly ms={480} frames={[{ transform: 'scale(1, 1)', opacity: 1 }, { transform: 'scale(0.05, 1.04)', opacity: 1, offset: 0.5 }, { transform: 'scale(-1, 1)', opacity: 1, offset: 0.92 }, { transform: 'scale(-1, 1)', opacity: 0 }]}>
      <Paper d={cut([[0, -166], [70, -176], [190, -178], [280, -172], [280, 176], [190, 170], [70, 170], [0, 180]], 3, 0.002)} fill={mix('snow', 'haze', 0.14)} lift={3} />
    </Fly>
  )
}
