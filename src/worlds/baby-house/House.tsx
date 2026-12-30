import { memo, type ReactNode } from 'react'
import { blob, cut, disc, slab } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo, Star } from '../../art/scenery.tsx'
import { BLEED } from '../../core/geometry.ts'
import { useBabyName } from '../../core/name.ts'
import { Baby, NAPPIES } from './shared/Baby.tsx'
import { Cloth, Garment } from './shared/clothes.tsx'
import { PAINTS, type RoomName } from './shared/Room.tsx'
import { Ball, Block, Book, Cuddly, Duck, Sock } from './shared/props.tsx'
import { lookOf, type House } from './shared/saved.ts'
import { HangingTowel } from './shared/Towel.tsx'

export interface Cell {
  x: number
  y: number
  width: number
  height: number
}
const [LEFT, WIDE, GAP] = [268, 334, 16]
const across = (i: number) => LEFT + i * (WIDE + GAP)
/** Where each game's room is. The middle of the ground floor is the hall. */
export const ROOMS: Record<RoomName, Cell> = {
  dress: { x: across(0) + 172, y: 166, width: WIDE, height: 206 },
  bed: { x: across(1) + 178, y: 166, width: WIDE, height: 206 },
  bath: { x: across(0), y: 390, width: WIDE, height: 218 },
  nappy: { x: across(1), y: 390, width: WIDE, height: 218 },
  play: { x: across(2), y: 390, width: WIDE, height: 218 },
  dinner: { x: across(0), y: 626, width: WIDE, height: 232 },
  tidy: { x: across(2), y: 626, width: WIDE, height: 232 },
}
export const HALL: Cell = { x: across(1), y: 626, width: WIDE, height: 232 }
export const PRAM = { x: 128, y: 790 } as const
export const GARDEN = { x: 1470, y: 880, scale: 0.6 } as const
export const LINE = { x: 1448, y: 500 } as const
const RIGHT = across(2) + WIDE

const cream = mix('snow', 'honey', 0.12)
const grass = mix('moss', 'honey', 0.22)

/** The Baby House with its front off, like a doll's house. What she chose last is in its place in every room. */
export const HouseScene = memo(function HouseScene({ saved, asleep }: { saved: House; asleep: boolean }) {
  const name = useBabyName()
  return (
    <g>
      <rect {...BLEED} fill={mix('haze', 'snow', 0.3)} />
      <path d={disc(1450, 250, 62, 3)} fill={asleep ? mix('snow', 'honey', 0.25) : palette.honey} data-night="lit" />
      <path d={blob([[-60, 300], [10, 262], [80, 270], [130, 240], [190, 280], [230, 304], [80, 316]]) + blob([[1360, 372], [1420, 340], [1500, 350], [1560, 326], [1640, 372], [1500, 384]])} fill={palette.snow} />
      <Paper d={blob([[-1600, 760], [-300, 640], [120, 590], [500, 650], [1000, 610], [1500, 590], [2100, 660], [3200, 760], [3200, 2600], [-1600, 2600]])} fill={mix('moss', 'haze', 0.4)} lift={6} />
      <Tree x={60} y={700} />
      <Tree x={1590} y={690} />
      <Paper d={blob([[-1600, 830], [-200, 812], [300, 800], [900, 806], [1500, 796], [2200, 820], [3200, 830], [3200, 2600], [-1600, 2600]])} fill={grass} lift={7} />
      <Paper d="M664 862L770 862C780 930 900 1000 1010 1200L1200 2600L300 2600L560 1200C640 1010 660 930 664 862Z" fill={mix('honey', 'snow', 0.45)} lift={1} />

      {/* The shell. */}
      <Paper d={slab(1130, 60, 70, 150, 3)} fill={mix('berry', 'plum', 0.25)} lift={5} />
      <Paper d={slab(1120, 50, 90, 24, 4)} fill={mix('berry', 'plum', 0.45)} lift={2} />
      <Paper d={slab(LEFT - 24, 372, RIGHT - LEFT + 48, 508, 3, 0.002)} fill={cream} lift={8} />
      <Paper d={cut([[LEFT - 20, 380], [LEFT + 154, 148], [RIGHT - 154, 148], [RIGHT + 20, 380]], 4, 0.002)} fill={cream} lift={4} />
      <Paper d={cut([[LEFT - 64, 392], [LEFT + 130, 124], [RIGHT - 130, 124], [RIGHT + 64, 392], [RIGHT + 8, 392], [RIGHT - 160, 158], [LEFT + 160, 158], [LEFT - 8, 392]], 5, 0.002)} fill={mix('berry', 'plum', 0.12)} lift={6} />
      <Attic />
      <RoomBox name="dress">
        <path d="M34 62L214 62" stroke={shade.wood} strokeWidth={8} strokeLinecap="round" />
        <Small x={70} y={118} scale={0.5}><Garment slot="top" worn={{ style: 'dress', tint: 1 }} /></Small>
        <Small x={128} y={116} scale={0.5}><Garment slot="top" worn={{ style: 'raincoat', tint: 2 }} /></Small>
        <Small x={184} y={116} scale={0.5}><Garment slot="top" worn={{ style: 'jumper', tint: 0 }} /></Small>
        <Paper d={slab(236, 84, 76, 100, 3)} fill={shade.woodLight} lift={3} />
        <path d={slab(244, 92, 60, 40, 4) + slab(244, 138, 60, 40, 5)} fill={shade.wood} />
        <Small x={274} y={66} scale={0.52}><Garment slot="hat" worn={{ style: 'crown', tint: 2 }} /></Small>
        <Small x={74} y={184} scale={0.36}><Garment slot="feet" worn={{ style: 'wellies', tint: 0 }} /></Small>
      </RoomBox>
      <RoomBox name="bed" lit>
        <Bedroom saved={saved} asleep={asleep} />
      </RoomBox>
      <RoomBox name="bath">
        <path d={disc(66, 66, 32, 3)} fill={palette.snow} />
        <path d={disc(66, 66, 25, 4)} fill={mix('dusk', 'haze', 0.3)} />
        <Paper d={blob([[74, 104], [170, 110], [274, 104], [262, 168], [214, 186], [130, 186], [86, 168]])} fill={palette.snow} lift={4} />
        <path d={disc(110, 100, 18, 1) + disc(140, 94, 22, 2) + disc(174, 98, 19, 3) + disc(204, 92, 21, 4) + disc(236, 100, 17, 5)} fill="#ffffff" />
        <Small x={150} y={78} scale={0.55}><Duck /></Small>
        <path d="M108 184L100 202M240 184L248 202" stroke={palette.honey} strokeWidth={10} strokeLinecap="round" />
        <path d="M270 108L270 72Q268 60 252 62L246 62L246 74" stroke={palette.honey} strokeWidth={9} fill="none" strokeLinecap="round" />
        {saved.hood && <Small x={304} y={92} scale={0.44}><HangingTowel hood={saved.hood} /></Small>}
      </RoomBox>
      <RoomBox name="nappy">
        <Paper d={slab(40, 134, 176, 16, 3)} fill={shade.woodLight} lift={3} />
        <Paper d={slab(52, 150, 12, 50, 4) + slab(192, 150, 12, 50, 5)} fill={shade.wood} lift={2} />
        <Paper d={blob([[54, 134], [60, 60], [128, 48], [196, 60], [202, 134], [128, 140]])} fill={mix('berry', 'snow', 0.5)} lift={3} />
        <Small x={128} y={100} scale={0.62}><Folded kind={saved.nappy} /></Small>
        <Paper d={cut([[244, 124], [306, 124], [298, 198], [252, 198]], 3)} fill={mix('dusk', 'haze', 0.25)} lift={3} />
        <Paper d={blob([[240, 124], [256, 108], [275, 104], [294, 108], [310, 124], [275, 130]])} fill={mix('dusk', 'night', 0.15)} lift={2} />
      </RoomBox>
      <RoomBox name="play">
        <Small x={72} y={164} scale={0.72}><Block size={90} tone={mix('berry', 'plum', 0.08)} mark="heart" /></Small>
        <Small x={138} y={166} scale={0.72}><Block size={84} tone={mix('dusk', 'night', 0.1)} mark="star" /></Small>
        <Small x={104} y={104} scale={0.72}><Block size={80} tone={mix('moss', 'pine', 0.45)} mark="moon" /></Small>
        <Small x={238} y={158} scale={0.95}><Ball tone={mix('berry', 'honey', 0.15)} /></Small>
        <circle cx={196} cy={70} r={20} fill={palette.snow} fillOpacity={0.6} stroke={palette.snow} strokeWidth={4} />
        <circle cx={262} cy={54} r={27} fill={palette.snow} fillOpacity={0.6} stroke={palette.snow} strokeWidth={4} />
        <circle cx={300} cy={98} r={14} fill={palette.snow} fillOpacity={0.6} stroke={palette.snow} strokeWidth={4} />
      </RoomBox>
      <RoomBox name="dinner">
        <Paper d={cut([[92, 118], [112, 118], [94, 212], [72, 212]], 3)} fill={shade.woodDark} lift={2} />
        <Paper d={cut([[208, 118], [188, 118], [206, 212], [228, 212]], 4)} fill={shade.woodDark} lift={2} />
        <Paper d={blob([[96, 122], [94, 44], [150, 28], [206, 44], [204, 122], [150, 130]])} fill={mix('berry', 'honey', 0.25)} lift={3} />
        <Paper d={slab(62, 112, 176, 20, 5)} fill={shade.woodLight} lift={4} />
        <Paper d="M112 92Q150 100 188 92Q186 116 164 116L136 116Q114 116 112 92Z" fill={mix('dusk', 'haze', 0.25)} lift={2} />
        <path d={blob([[118, 92], [134, 78], [152, 82], [170, 76], [184, 92], [150, 98]])} fill={mix('ginger', 'honey', 0.5)} />
        <Paper d={slab(248, 74, 70, 10, 3)} fill={shade.woodLight} lift={2} />
        <Paper d={disc(268, 58, 16, 3)} fill={palette.berry} lift={1.5} />
        <Paper d={blob([[290, 72], [286, 50], [298, 34], [310, 50], [308, 72]])} fill={mix('ginger', 'honey', 0.35)} lift={1.5} />
      </RoomBox>
      <RoomBox name="tidy">
        <Paper d={slab(30, 44, 118, 160, 3)} fill={shade.woodLight} lift={4} />
        <path d={slab(40, 54, 98, 66, 4) + slab(40, 128, 98, 66, 5)} fill={mix('ginger', 'plum', 0.42)} />
        {[palette.berry, palette.dusk, palette.honey, palette.pine].map((tone, i) => (
          <path key={tone} d={slab(46 + i * 17, 66 + (i % 2) * 7, 14, 53 - (i % 2) * 7, i + 1)} fill={tone} />
        ))}
        <Small x={88} y={164} scale={0.52}><Cuddly kind="elephant" /></Small>
        <Paper d={cut([[180, 126], [304, 126], [294, 206], [190, 206]], 3)} fill={mix('ginger', 'snow', 0.3)} lift={4} />
        <Small x={214} y={108} scale={0.6}><Sock kind={0} /></Small>
        <Small x={268} y={104} scale={0.56}><Garment slot="top" worn={{ style: 'jumper', tint: 1 }} /></Small>
        <path d={slab(188, 146, 108, 9, 3) + slab(190, 172, 104, 9, 4)} fill={mix('ginger', 'plum', 0.3)} />
        <Small x={164} y={210} scale={0.4} turn={-70}><Book tone={mix('moss', 'pine', 0.4)} mark="fish" /></Small>
      </RoomBox>
      <Hall name={name} photos={saved} asleep={asleep} />

      {/* The garden. */}
      <Paper d={blob([[1330, 900], [1440, 868], [1580, 874], [1680, 906], [1640, 950], [1400, 952]])} fill={mix('berry', 'snow', 0.42)} lift={2} />
      <path d="M1350 906Q1500 884 1660 910M1372 932Q1500 908 1650 934" stroke={mix('berry', 'snow', 0.75)} strokeWidth={6} fill="none" />
      <Paper d={slab(1566, 442, 16, 390, 3)} fill={shade.wood} lift={3} />
      <path d={`M${RIGHT + 24} 452Q1450 478 1574 452`} fill="none" stroke={shade.woodDark} strokeWidth={4} />
      {[[40, 912], [232, 938], [1240, 950], [1130, 916], [500, 930], [390, 958]].map(([x = 0, y = 0], i) => (
        <g key={x}>
          <path d={`M${x} ${y}L${x} ${y - 26}`} stroke={palette.pine} strokeWidth={4} />
          <path d={[0, 1, 2, 3, 4].map((n) => disc(x + Math.cos(n * 1.257) * 9, y - 32 + Math.sin(n * 1.257) * 9, 7, n + 1)).join('')} fill={[palette.snow, mix('berry', 'snow', 0.4), palette.honey][i % 3]} />
          <path d={disc(x, y - 32, 5, 2)} fill={palette.ginger} />
        </g>
      ))}
    </g>
  )
})

function Attic() {
  const tone = mix('berry', 'snow', 0.68)
  return (
    <g>
      <path d={cut([[LEFT + 18, 368], [LEFT + 158, 180], [LEFT + 158, 368]], 3, 0.003)} fill={tone} />
      <path d={cut([[RIGHT - 18, 368], [RIGHT - 146, 180], [RIGHT - 146, 368]], 4, 0.003)} fill={mix('plum', 'haze', 0.6)} />
    </g>
  )
}

const Small = ({ x, y, scale, turn = 0, children }: { x: number; y: number; scale: number; turn?: number; children: ReactNode }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`}>{children}</g>

function RoomBox({ name, lit = false, children }: { name: RoomName; lit?: boolean; children: ReactNode }) {
  const { x, y, width, height } = ROOMS[name]
  const { wall, floor, motif } = PAINTS[name]
  const deep = height - 34
  return (
    <g transform={`translate(${x} ${y})`} data-night={lit ? mix('honey', 'snow', 0.45) : undefined}>
      <rect width={width} height={height} fill={wall} />
      <path d={Array.from({ length: 18 }, (_, i) => disc(22 + (i % 6) * 58 + (i > 5 && i < 12 ? 29 : 0), 28 + Math.floor(i / 6) * 48, 4, i + 1)).join('')} fill={motif} />
      <rect y={deep} width={width} height={34} fill={floor} />
      <rect y={deep} width={width} height={4} fill={mix(floor, 'plum', 0.35)} />
      <path d={`M0 0H${width}V9H9V${height}H0Z`} fill={shade.shadow} opacity={0.16} />
      {children}
    </g>
  )
}

function Bedroom({ saved, asleep }: { saved: House; asleep: boolean }) {
  const wood = mix(shade.woodLight, 'snow', 0.25)
  return (
    <g>
      {asleep && <Halo x={150} y={90} r={230} strength={1.1} />}
      <Paper d={blob([[222, 60], [250, 40], [278, 60], [282, 76], [218, 76]])} fill={asleep ? palette.honey : mix('honey', 'snow', 0.4)} lift={2} />
      <Paper d={slab(244, 76, 12, 40, 3)} fill={shade.wood} lift={1} />
      <Paper d={slab(214, 114, 90, 72, 3)} fill={wood} lift={3} />
      <path d={slab(222, 122, 74, 24, 4) + slab(222, 152, 74, 24, 5)} fill={mix(wood, 'plum', 0.14)} />
      <Paper d={slab(26, 58, 14, 130, 3) + slab(184, 58, 14, 130, 4)} fill={wood} lift={3} />
      <Paper d={blob([[32, 84], [110, 66], [192, 84], [192, 98], [110, 82], [32, 98]])} fill={wood} lift={2} />
      <Paper d={blob([[42, 120], [110, 106], [184, 120], [184, 176], [42, 176]])} fill={palette.snow} lift={2} />
      {asleep && <Small x={92} y={188} scale={0.31}><Baby look={lookOf(saved)} mood="sleep" legs={false} outfit={{ top: { style: 'bear', tint: 4 } }} /></Small>}
      <Small x={asleep ? 156 : 112} y={122} scale={0.46}><Cuddly kind={saved.teddy ?? 'bunny'} asleep={asleep} /></Small>
      <Paper d={blob([[40, 150], [110, 134], [186, 150], [188, 186], [38, 186]])} fill={mix('dusk', 'haze', 0.3)} lift={2} />
      <Paper d={slab(24, 162, 176, 26, 5)} fill={wood} lift={2} />
      <path d="M110 0L110 14M76 18Q110 6 144 18M78 18L78 32M110 14L110 36M142 18L142 32" fill="none" stroke={shade.wood} strokeWidth={3} />
      <path d={disc(78, 38, 7, 1) + disc(142, 38, 7, 2)} fill={palette.berry} />
      <path d={disc(110, 42, 8, 3)} fill={palette.honey} />
    </g>
  )
}

function Folded({ kind }: { kind: number }) {
  const tint = NAPPIES[kind % 3]
  return tint ? <Cloth d={blob([[-78, -36], [0, -46], [78, -36], [60, 26], [0, 46], [-60, 26]])} tint={tint} box={[-84, -50, 84, 50]} lift={3} /> : null
}

/** The front door, the baby's name over it, and the photos she took. */
function Hall({ name, photos: saved, asleep }: { name: string; photos: House; asleep: boolean }) {
  const { x, y, width, height } = HALL
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height={height} fill={mix('dusk', 'snow', 0.5)} />
      <rect y={height - 34} width={width} height={34} fill={shade.woodLight} />
      <path d={`M0 0H${width}V9H9V${height}H0Z`} fill={shade.shadow} opacity={0.16} />
      <Paper d="M22 200L22 92Q24 42 72 40Q120 42 122 92L122 200Z" fill={mix('honey', 'ginger', 0.25)} lift={4} />
      <path d="M36 96Q38 56 72 54Q106 56 108 96Z" fill={asleep ? palette.honey : mix('haze', 'snow', 0.4)} data-night="lit" />
      <path d={disc(106, 134, 7, 2)} fill={palette.berry} />
      <Paper d={slab(12, 200, 120, 14, 3)} fill={palette.moss} lift={1} />
      <Paper d={slab(142, 16, 178, 50, 4, 0.01)} fill={palette.snow} lift={3} />
      {name ? (
        <text x={231} y={51} textAnchor="middle" fontSize={Math.min(34, 270 / name.length)} fontWeight={700} fill={palette.night} data-baby-name="">
          {name}
        </text>
      ) : (
        <Star x={231} y={42} r={18} />
      )}
      {[0, 1, 2].map((i) => {
        const photo = saved.photos[i]
        return (
          <g key={i} transform={`translate(${172 + i * 60} ${126 + (i % 2) * 8}) rotate(${i * 4 - 4})`}>
            <Paper d={slab(-27, -38, 54, 78, i + 2)} fill={palette.snow} lift={2.5} />
            <path d={slab(-22, -33, 44, 58, i + 4)} fill={[mix('honey', 'snow', 0.4), mix('berry', 'snow', 0.55), mix('moss', 'snow', 0.4)][i]} />
            {photo && (
              <g data-photo="" transform="translate(0 24) scale(0.115)">
                <Baby look={lookOf(saved)} mood="happy" outfit={photo} />
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
}

function Tree({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Paper d={slab(-13, -60, 26, 180, 3)} fill={shade.wood} lift={3} />
      <Paper d={blob([[-104, -110], [-84, -190], [-20, -230], [56, -212], [102, -150], [96, -76], [30, -36], [-60, -46]])} fill={mix('moss', 'pine', 0.3)} lift={5} />
      <path d={disc(-44, -120, 13, 1) + disc(20, -160, 13, 2) + disc(46, -92, 13, 3) + disc(-10, -78, 13, 4)} fill={palette.berry} />
    </g>
  )
}

/** Things she chose, out to dry: they move, so they aren't part of the still picture. */
export function Washing({ saved }: { saved: House }) {
  return (
    <g>
      <Small x={-58} y={38} scale={0.62}><HangingTowel hood={saved.hood ?? 'bear'} /></Small>
      <Small x={18} y={22} scale={0.62}><Sock kind={saved.nappy + 1} /></Small>
      <Small x={82} y={10} scale={0.55}><Folded kind={saved.nappy} /></Small>
      <path d="M-58 -46L-58 -24M10 -36L10 -14M56 -32L56 -10M104 -36L104 -14" stroke={palette.honey} strokeWidth={8} strokeLinecap="round" />
    </g>
  )
}

/** Holds the way back to choosing a baby. Stands on 0,100. */
export const Pram = memo(function Pram() {
  const tone = mix('dusk', 'night', 0.12)
  return (
    <g>
      <path d="M-76 6Q-116 -30 -122 -64L-134 -64" stroke={shade.woodDark} strokeWidth={9} fill="none" strokeLinecap="round" />
      <Paper d="M-88 -10L96 -10Q92 52 40 60L-34 60Q-84 52 -88 -10Z" fill={tone} lift={4} />
      <path d="M-84 8L93 8L90 22L-81 22Z" fill={palette.snow} />
      <Paper d="M10 -8L10 -104Q96 -96 100 -8Z" fill={mix(tone, 'haze', 0.25)} lift={4} />
      <path d="M10 -100Q46 -60 40 -10M10 -100Q80 -66 74 -10" stroke={tone} strokeWidth={5} fill="none" />
      <Paper d={blob([[-80, -8], [-60, -28], [-20, -32], [12, -20], [12, -6]])} fill={mix('berry', 'snow', 0.4)} lift={2} />
      {[-46, 54].map((x) => (
        <g key={x}>
          <Paper d={disc(x, 72, 30, 4, 0.01)} fill={shade.woodDark} lift={2} />
          <path d={disc(x, 72, 20, 5, 0.01)} fill={mix('honey', 'snow', 0.3)} />
          <path d={disc(x, 72, 6, 6)} fill={shade.woodDark} />
        </g>
      ))}
    </g>
  )
})
