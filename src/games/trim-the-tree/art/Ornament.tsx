import { memo } from 'react'
import { blob, cut, disc, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import type { Kind } from '../logic.ts'

/** Three colourings each. Shape and pattern differ between kinds, so colour is never the only clue. */
const pick = (tint: number, ...colours: [string, string, string]) => colours[tint % 3] ?? colours[0]

const warm = mix('berry', 'plum', 0.12)

const Loop = ({ top = -62, to = -44 }: { top?: number; to?: number }) => (
  <path d={`M0 ${to}C-12 ${top + 6} -7 ${top - 3} 0 ${top - 3}C7 ${top - 3} 12 ${top + 6} 0 ${to}`} fill="none" stroke={shade.woodDark} strokeWidth={3.5} />
)
const Cap = ({ y }: { y: number }) => <Paper d={slab(-11, y, 22, 13, 3)} fill={palette.honey} lift={1} />

const STAR = cut(
  Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const r = i % 2 ? 25 : 54
    return [Math.cos(angle) * r, 4 + Math.sin(angle) * r] as const
  }),
  4,
  0.05,
)
const HEART = 'M0 48C-20 32 -50 12 -49 -15C-48 -39 -17 -45 0 -20C18 -45 49 -38 49 -14C49 12 19 32 0 48Z'
const MITTEN = 'M-24 44L-27 -4C-28 -42 21 -46 24 -8L25 3C32 -12 51 -6 46 9C42 22 30 30 25 33L25 44Z'

function Shape({ kind, tint, loop }: Required<OrnamentProps>) {
  switch (kind) {
    case 'bauble': {
      const base = pick(tint, warm, palette.dusk, palette.plum)
      return (
        <>
          <Loop />
          <Cap y={-50} />
          <Paper d={disc(0, 6, 45, 3, 0.015)} fill={base} lift={3} />
          <path d="M-44 -1Q0 14 44 -2L45 10Q0 28 -45 11Z" fill={palette.snow} />
          <path d="M-39 -17Q0 -4 38 -19L41 -13Q0 3 -42 -11Z" fill={mix(base, 'snow', 0.5)} />
          <path d="M-41 22Q0 38 41 21L38 27Q0 45 -38 29Z" fill={mix(base, 'snow', 0.5)} />
        </>
      )
    }
    case 'drop': {
      const base = pick(tint, palette.plum, mix('pine', 'moss', 0.55), palette.honey)
      return (
        <>
          <Loop />
          <Cap y={-52} />
          <Paper d={blob([[0, -42], [22, -26], [35, 0], [24, 28], [0, 56], [-24, 28], [-35, 0], [-22, -26]])} fill={base} lift={3} />
          <g fill={mix(base, 'snow', 0.75)}>
            {([[-14, -14], [12, -16], [0, 2], [-20, 8], [20, 8], [-8, 24], [10, 24], [0, 40]] as const).map(([x, y], i) => (
              <path key={i} d={disc(x, y, 5, i + 1)} />
            ))}
          </g>
        </>
      )
    }
    case 'star':
      return (
        <>
          {loop && <Loop />}
          <Paper d={STAR} fill={pick(tint, palette.snow, palette.honey, mix('honey', 'berry', 0.35))} lift={3} />
          <path d={STAR} transform="translate(0 2) scale(0.55)" fill={pick(tint, palette.haze, mix('honey', 'snow', 0.45), mix('honey', 'berry', 0.1))} />
        </>
      )
    case 'cane': {
      const stripe = pick(tint, palette.pine, palette.plum, warm)
      const line = 'M-19 -14C-20 -50 24 -52 24 -14L22 50'
      return (
        <>
          <Loop top={-66} to={-40} />
          <g transform="translate(4 -1)" fill="none" strokeLinecap="round" strokeWidth={24} stroke={shade.shadow}>
            <path d={line} opacity={0.12} transform="translate(5 8)" />
            <path d={line} opacity={0.16} transform="translate(2.5 4)" />
          </g>
          <g transform="translate(0 -1)" fill="none">
            <path d={line} stroke={palette.snow} strokeWidth={24} strokeLinecap="round" />
            <path d={line} stroke={stripe} strokeWidth={24} strokeDasharray="13 15" strokeDashoffset={-9} />
          </g>
        </>
      )
    }
    case 'mitten': {
      const base = pick(tint, palette.dusk, warm, palette.moss)
      return (
        <>
          <Loop top={-60} to={-28} />
          <g transform="rotate(-7) translate(-4 4)">
            <Paper d={MITTEN} fill={base} lift={3} />
            <path d="M-26 6L-17 -4L-8 6L1 -4L10 6L19 -4L25 3L25 11L19 5L10 15L1 5L-8 15L-17 5L-25 14Z" fill={palette.snow} />
            <Paper d={slab(-32, 36, 64, 21, 4)} fill={palette.snow} lift={1.5} />
          </g>
        </>
      )
    }
    case 'snowflake': {
      const base = pick(tint, palette.haze, palette.snow, mix('honey', 'snow', 0.35))
      const arm = 'M-4.5 0L-4.5 -20L-17 -31L-12 -37L-4.5 -31L-4.5 -37L-11 -44L0 -55L11 -44L4.5 -37L4.5 -31L12 -37L17 -31L4.5 -20L4.5 0Z'
      const arms = [0, 60, 120, 180, 240, 300]
      return (
        <g transform="translate(0 3)">
          <Loop top={-66} to={-48} />
          <g fill={shade.shadow} opacity={0.2} transform="translate(4 6)">
            {arms.map((a) => (
              <path key={a} d={arm} transform={`rotate(${a})`} />
            ))}
          </g>
          <g fill={base}>
            {arms.map((a) => (
              <path key={a} d={arm} transform={`rotate(${a})`} />
            ))}
          </g>
          <path d={disc(0, 0, 13, 4)} fill={palette.dusk} />
          <path d={disc(0, 0, 6, 5)} fill={base} />
        </g>
      )
    }
    case 'cone': {
      const base = pick(tint, shade.wood, mix('ginger', 'plum', 0.5), palette.ginger)
      // Overlapping scales, laid from the bottom row up like roof tiles.
      const rows: [y: number, half: number, scales: number][] = [[40, 5, 2], [26, 15, 3], [11, 22, 4], [-5, 24, 4], [-20, 19, 3]]
      return (
        <>
          <Loop to={-36} />
          <Paper d={blob([[0, -40], [22, -32], [33, -8], [27, 20], [13, 42], [0, 56], [-13, 42], [-27, 20], [-33, -8], [-22, -32]])} fill={mix(base, 'night', 0.4)} lift={3} />
          {rows.map(([y, half, scales], r) =>
            Array.from({ length: scales }, (_, i) => {
              const x = -half + (i * half * 2) / (scales - 1)
              return (
                <path key={`${r}-${i}`} d={`M${x - 10} ${y - 9}Q${x - 10} ${y + 4} ${x} ${y + 12}Q${x + 10} ${y + 4} ${x + 10} ${y - 9}Q${x} ${y - 15} ${x - 10} ${y - 9}Z`} fill={mix(base, 'snow', 0.06 + ((i + r) % 2) * 0.16)} />
              )
            }),
          )}
          <Paper d={blob([[-27, -30], [-14, -45], [4, -46], [22, -40], [28, -28], [16, -23], [4, -30], [-10, -22], [-20, -27]])} fill={palette.snow} lift={1} />
        </>
      )
    }
    case 'heart': {
      const base = pick(tint, palette.ginger, mix('ginger', 'plum', 0.35), mix('ginger', 'honey', 0.35))
      return (
        <>
          <Loop to={-20} />
          <Paper d={HEART} fill={base} lift={3} />
          <path d={HEART} transform="translate(0 1) scale(0.78)" fill="none" stroke={palette.snow} strokeWidth={5} strokeDasharray="0.1 11" strokeLinecap="round" />
          <path d={disc(0, 2, 8, 3)} fill={warm} />
        </>
      )
    }
    case 'bell': {
      const base = pick(tint, palette.honey, mix('haze', 'dusk', 0.3), mix('honey', 'ginger', 0.6))
      return (
        <>
          <Loop to={-34} />
          <Paper d={disc(0, 44, 10, 2)} fill={shade.woodDark} lift={2} />
          <Paper d={blob([[0, -42], [20, -34], [29, -8], [34, 18], [48, 36], [0, 43], [-48, 36], [-34, 18], [-29, -8], [-20, -34]])} fill={base} lift={3} />
          <path d="M-35 16Q0 28 35 16L38 24Q0 36 -38 24Z" fill={mix(base, 'plum', 0.45)} />
        </>
      )
    }
  }
}

interface OrnamentProps {
  kind: Kind
  tint: number
  /** The star at the very top needs no string. */
  loop?: boolean
}

/** One decoration, about 100 wide, drawn around 0,0 with its loop 62 above. */
export const Ornament = memo(function Ornament({ kind, tint, loop = true }: OrnamentProps) {
  return <Shape kind={kind} tint={tint} loop={loop} />
})
