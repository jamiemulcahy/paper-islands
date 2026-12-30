/**
 * The sounds of the wood: small, soft and wooden. They're added to the shared set, so they're played by the shared
 * code: the same volume cap, the same mute, the same waking after the iPad has been locked.
 */
import { playNote, playSound } from '../../core/index.ts'
import { midiToHz } from '../../core/audio.ts'
import { addSounds, brush, tone, together } from '../../core/synth.ts'

/** Acorns found one after another climb a gentle scale. */
const SCALE = [64, 67, 69, 72, 74, 76] as const
const knock = (midi: number) => together(tone(midiToHz(midi), midiToHz(midi) * 0.985, 0.15, 0.24, { type: 'triangle' }), brush(2600, 1600, 0.05, 0.04))

const WOOD = {
  stepA: together(brush(900, 500, 0.05, 0.07), tone(150, 100, 0.05, 0.06)),
  stepB: together(brush(1200, 650, 0.045, 0.07), tone(170, 115, 0.045, 0.06)),
  jump: together(tone(290, 520, 0.15, 0.17), brush(900, 1900, 0.06, 0.14)),
  glide: brush(500, 1100, 0.1, 0.5),
  land: together(tone(170, 92, 0.2, 0.11), brush(900, 420, 0.08, 0.09)),
  boing: together(tone(170, 430, 0.22, 0.26), tone(340, 640, 0.07, 0.22)),
  bonk: together(tone(280, 165, 0.2, 0.14, { type: 'triangle' }), brush(700, 380, 0.08, 0.12)),
  leaves: together(brush(1700, 800, 0.17, 0.34), brush(2600, 1300, 0.09, 0.3, 0.09)),
  splash: together(brush(1200, 380, 0.17, 0.4), tone(520, 880, 0.08, 0.12, { delay: 0.16 })),
  float: together(tone(420, 700, 0.07, 0.22), tone(560, 900, 0.05, 0.2, { delay: 0.14 })),
  golden: together(tone(midiToHz(72), midiToHz(72), 0.12, 0.7), tone(midiToHz(76), midiToHz(76), 0.12, 0.7, { delay: 0.12 }), tone(midiToHz(81), midiToHz(81), 0.13, 1.1, { delay: 0.24 })),
  door: together(tone(210, 130, 0.16, 0.3, { type: 'triangle' }), brush(500, 300, 0.12, 0.45)),
  creak: tone(240, 190, 0.09, 0.22, { type: 'triangle' }),
  wings: together(brush(420, 900, 0.14, 0.3), brush(420, 900, 0.1, 0.3, 0.34)),
  ...Object.fromEntries(SCALE.map((midi, i) => [`acorn${i}`, knock(midi)])),
}
export type WoodSound = 'stepA' | 'stepB' | 'jump' | 'glide' | 'land' | 'boing' | 'bonk' | 'leaves' | 'splash' | 'float' | 'golden' | 'door' | 'creak' | 'wings' | `acorn${number}`

export const woodSound: (name: WoodSound) => void = addSounds('wood', WOOD)

let left = false
let run = 0
let lastAcorn = 0

/** Turns what happened into sound. */
export function sound(kind: string, n: number, time: number, note?: number): void {
  switch (kind) {
    case 'step':
      left = !left
      return woodSound(left ? 'stepA' : 'stepB')
    case 'jump': return woodSound('jump')
    case 'glide': return woodSound('glide')
    case 'land': return n > 160 ? woodSound('land') : woodSound('stepA')
    case 'acorn':
      run = time - lastAcorn < 1.6 ? Math.min(SCALE.length - 1, run + 1) : 0
      lastAcorn = time
      return woodSound(`acorn${run}`)
    case 'golden': return woodSound('golden')
    case 'snail': case 'conker': return woodSound('boing')
    case 'bump': return woodSound('bonk')
    case 'pile': return woodSound('leaves')
    case 'splash': return woodSound(n === 1 ? 'leaves' : 'splash')
    case 'back': return woodSound('float')
    case 'help': return playNote(67)
    case 'critter': return playNote(note ?? 76)
    case 'gift': return playSound('pick')
    case 'thanks': case 'grown': return playSound('chime')
    case 'open': return woodSound('door')
    case 'creak': return woodSound('creak')
    case 'ride': case 'fly': return woodSound('wings')
    case 'chase': return playSound('chirp')
    case 'plant': return playSound('place')
    case 'grow': return playNote([60, 64, 67][n] ?? 60)
  }
}
/** A new walk starts its scale again. */
export function quietly(): void {
  run = 0
  lastAcorn = 0
}
