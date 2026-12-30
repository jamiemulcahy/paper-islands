import { memo, type ReactNode } from 'react'
import { blob, disc } from '../../../art/cut.ts'
import { mix, palette } from '../../../art/palette.ts'
import { Paper } from '../../../art/Paper.tsx'
import { both } from './clothes.tsx'
import type { Hood } from './saved.ts'

const TONES: Record<Hood, string> = { bear: mix('ginger', 'snow', 0.28), frog: mix('moss', 'pine', 0.12), duck: mix('honey', 'snow', 0.14) }

/** Ears, eyes or a beak, round a hood whose top is at 0,-410. */
function Topping({ hood }: { hood: Hood }): ReactNode {
  const tone = TONES[hood]
  if (hood === 'bear')
    return [-1, 1].map((side) => (
      <g key={side}>
        <Paper d={disc(side * 84, -400, 32, 4)} fill={tone} lift={2.5} />
        <path d={disc(side * 85, -398, 17, 5)} fill={mix(tone, 'snow', 0.5)} />
      </g>
    ))
  if (hood === 'frog')
    return [-1, 1].map((side) => (
      <g key={side}>
        <Paper d={disc(side * 56, -412, 32, 4)} fill={tone} lift={2.5} />
        <path d={disc(side * 56, -414, 20, 5)} fill={palette.snow} />
        <circle cx={side * 56 + 2} cy={-412} r={10} fill={palette.night} />
      </g>
    ))
  return (
    <g>
      <Paper d={blob([[-6, -404], [-28, -444], [-4, -436], [6, -462], [16, -436], [38, -440], [16, -404]])} fill={tone} lift={2} />
    </g>
  )
}
const Beak = () => <Paper d={blob([[-44, -374], [0, -392], [44, -374], [30, -350], [0, -340], [-30, -350]])} fill={mix('ginger', 'berry', 0.35)} lift={2.5} />

/** Snuggled round the baby. Give the first to the baby's `over`, the second to its `front`. */
export function HoodOn({ hood }: { hood: Hood }) {
  return (
    <g>
      <Topping hood={hood} />
      <Paper
        d="M0 -438C88 -438 146 -368 146 -272C146 -224 122 -188 92 -178L72 -196C100 -220 110 -250 106 -284C98 -340 54 -358 0 -358C-54 -358 -98 -340 -106 -284C-110 -250 -100 -220 -72 -196L-92 -178C-122 -188 -146 -224 -146 -272C-146 -368 -88 -438 0 -438Z"
        fill={TONES[hood]}
        lift={3}
      />
      {hood === 'duck' && <Beak />}
      {hood === 'duck' && <path d={disc(-60, -384, 8, 2) + disc(60, -384, 8, 3)} fill={palette.night} />}
      {hood === 'bear' && <path d={disc(-30, -390, 7, 2) + disc(30, -390, 7, 3) + blob([[-10, -376], [10, -376], [0, -364]])} fill={palette.night} />}
    </g>
  )
}
export function WrapOn({ hood }: { hood: Hood }) {
  const tone = TONES[hood]
  return (
    <g>
      <Paper d={blob(both([[0, -186], [78, -194], [128, -128], [148, -46], [118, 6], [0, 20]]))} fill={tone} lift={4} />
      <Paper d={blob([[-84, -192], [-20, -150], [60, -92], [134, -72], [122, -96], [60, -130], [20, -176], [-30, -194]])} fill={mix(tone, 'snow', 0.32)} lift={2} />
      <path d="M-92 -40Q-40 -12 30 -14" fill="none" stroke={mix(tone, 'plum', 0.22)} strokeWidth={5} strokeLinecap="round" />
    </g>
  )
}

/** Hanging from a peg at 0,-110, about 170 wide. */
export const HangingTowel = memo(function HangingTowel({ hood }: { hood: Hood }) {
  const tone = TONES[hood]
  return (
    <g transform="scale(0.62)">
      <g transform="translate(0 300)">
        <Paper d={blob([[0, -426], [76, -396], [106, -330], [118, -200], [128, -70], [60, -58], [0, -66], [-60, -58], [-128, -70], [-118, -200], [-106, -330], [-76, -396]])} fill={tone} lift={4} />
        <path d="M-118 -112Q0 -96 120 -112" fill="none" stroke={mix(tone, 'snow', 0.6)} strokeWidth={14} />
        <path d={blob(both([[0, -330], [54, -318], [72, -270], [44, -230], [0, -220]]))} fill={mix(tone, 'plum', 0.3)} />
        <Topping hood={hood} />
        {hood === 'duck' && <Beak />}
        {hood !== 'frog' && <path d={hood === 'duck' ? disc(-60, -384, 8, 2) + disc(60, -384, 8, 3) : disc(-30, -376, 8, 2) + disc(30, -376, 8, 3) + blob([[-10, -362], [10, -362], [0, -350]])} fill={palette.night} />}
      </g>
    </g>
  )
})
