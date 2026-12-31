/** The sounds of the flight: soft wings, warm puffs, and gems that climb a scale. */
import { midiToHz } from '../../core/audio.ts'
import { playNote, playSound } from '../../core/index.ts'
import { addSounds, brush, together, tone } from '../../core/synth.ts'
import type { Friend } from './art/toys.ts'
import type { FlightEvent } from './sim/sim.ts'

/** Gems caught one after another climb a gentle scale, and lanterns ring a chord. */
const SCALE = [67, 69, 72, 74, 76, 79, 81, 84] as const
const CHORD = [60, 64, 67, 72, 76, 79] as const
const bell = (midi: number, delay = 0) => together(tone(midiToHz(midi), midiToHz(midi), 0.11, 0.9, { delay }), tone(midiToHz(midi) * 2, midiToHz(midi) * 2, 0.03, 0.5, { delay }))

const play = addSounds('skies', {
  flap: brush(300, 620, 0.09, 0.2),
  go: together(brush(300, 1100, 0.13, 0.5), tone(260, 480, 0.08, 0.3)),
  land: together(tone(150, 90, 0.14, 0.11), brush(600, 320, 0.06, 0.1)),
  puff: together(brush(420, 900, 0.17, 0.42), brush(180, 260, 0.12, 0.4)),
  fizzle: together(brush(3200, 4200, 0.08, 0.35), tone(300, 210, 0.07, 0.24)),
  toast: together(brush(900, 1500, 0.08, 0.25), tone(520, 780, 0.09, 0.14, { delay: 0.08 }), tone(780, 1040, 0.09, 0.2, { delay: 0.22 })),
  corn: together(...[0, 0.07, 0.12, 0.2, 0.25, 0.34, 0.45].map((delay, i) => tone(420 + (i % 3) * 130, 210, 0.14, 0.06, { type: 'triangle', delay }))),
  melt: together(...[0, 0.07, 0.15].map((delay, i) => tone(1500 + i * 260, 900 + i * 200, 0.07, 0.12, { delay })), brush(2600, 900, 0.12, 0.35)),
  lift: together(brush(240, 520, 0.12, 0.9), tone(240, 480, 0.08, 0.8)),
  rocket: together(tone(420, 1700, 0.07, 0.75), brush(900, 2600, 0.07, 0.7), brush(700, 260, 0.13, 0.5, 0.85), bell(76, 0.9), bell(83, 1.02)),
  dry: together(bell(67), bell(72, 0.1), bell(76, 0.2)),
  fluff: together(brush(500, 300, 0.11, 0.3), tone(300, 420, 0.07, 0.2)),
  wet: together(brush(1300, 480, 0.15, 0.4), tone(500, 330, 0.08, 0.2)),
  hoop: together(brush(420, 2300, 0.15, 0.7), tone(330, 760, 0.08, 0.5)),
  sneeze: together(tone(380, 620, 0.12, 0.28, { type: 'triangle' }), brush(1800, 700, 0.18, 0.3, 0.3)),
  glow: together(...[60, 67, 72, 76, 79].map((midi, i) => bell(midi, i * 0.13))),
  toastie: together(tone(330, 470, 0.13, 0.13, { type: 'triangle' }), tone(470, 390, 0.12, 0.2, { type: 'triangle', delay: 0.14 })),
  mouse: together(tone(1500, 1900, 0.07, 0.07), tone(1700, 1400, 0.07, 0.09, { delay: 0.11 })),
  penguin: together(...[0, 0.18].map((delay) => tone(420, 300, 0.12, 0.14, { type: 'triangle', delay }))),
  owl: together(tone(330, 310, 0.13, 0.16), tone(330, 280, 0.13, 0.42, { delay: 0.26 })),
})

let run = 0
let last = 0
let lit = 0

export const callOf = (who: Friend | 'toastie') => play(who)

/** Turns what happened into sound. */
export function sound({ kind, n }: FlightEvent, time: number, who: Friend): void {
  switch (kind) {
    case 'gem':
      run = time - last < 0.9 ? Math.min(SCALE.length - 1, run + 1) : 0
      last = time
      return playNote(SCALE[run] ?? 67)
    case 'light': return playNote(CHORD[lit++ % CHORD.length] ?? 60)
    case 'pane': return playNote(SCALE[Math.min(SCALE.length - 1, Math.floor(n / 1.6))] ?? 67)
    case 'land': return n > 120 ? play('land') : undefined
    case 'toast': play('toast'); return play(who)
    case 'lift': play('lift'); return play(who)
    case 'glow': play('glow'); return playSound('chime')
    case 'hop': return play('flap')
    default: return play(kind)
  }
}
/** A new flight starts its scales again. */
export function quietly(): void {
  run = last = lit = 0
}
