/** The sounds of the race: putters, boings and horns, all small and soft. */
import { midiToHz } from '../../core/audio.ts'
import { playNote, playSound } from '../../core/index.ts'
import { addSounds, brush, together, tone } from '../../core/synth.ts'
import type { Critter } from './sim/track.ts'
import type { RaceEvent } from './sim/sim.ts'

/** Two reedy notes, like a rubber bulb being squeezed. */
const horn = (midi: number, gap = 4) =>
  together(...[0, 0.17].map((delay, i) => together(tone(midiToHz(midi + i * gap), midiToHz(midi + i * gap) * 0.98, 0.13, 0.15, { type: 'triangle', delay }), tone(midiToHz(midi + i * gap) * 2, midiToHz(midi + i * gap) * 1.97, 0.04, 0.13, { type: 'triangle', delay }))))

/** Things popped one after another climb a gentle scale. */
const SCALE = [67, 69, 72, 74, 76, 79, 81, 84] as const

const play = addSounds('hills', {
  puttA: together(tone(104, 74, 0.075, 0.07, { type: 'triangle' }), brush(420, 260, 0.03, 0.05)),
  puttB: together(tone(118, 82, 0.065, 0.07, { type: 'triangle' }), brush(480, 300, 0.03, 0.05)),
  start: together(tone(90, 170, 0.14, 0.5, { type: 'triangle' }), brush(400, 1200, 0.1, 0.5)),
  hop: together(tone(250, 520, 0.15, 0.18), brush(900, 1700, 0.05, 0.12)),
  flip: together(tone(380, 760, 0.1, 0.3), brush(700, 2200, 0.1, 0.34)),
  flipped: together(tone(midiToHz(72), midiToHz(72), 0.1, 0.4), tone(midiToHz(79), midiToHz(79), 0.1, 0.6, { delay: 0.1 })),
  land: together(tone(150, 84, 0.18, 0.12), brush(700, 360, 0.08, 0.1)),
  boing: together(tone(160, 440, 0.22, 0.28), tone(320, 700, 0.07, 0.24)),
  splash: together(brush(1100, 380, 0.17, 0.36), tone(420, 720, 0.07, 0.12, { delay: 0.12 })),
  slosh: brush(700, 340, 0.09, 0.18),
  burst: together(brush(1900, 700, 0.18, 0.3), tone(240, 130, 0.14, 0.13, { type: 'triangle' })),
  whoosh: together(brush(500, 2400, 0.16, 0.6), tone(300, 620, 0.07, 0.5)),
  wash: together(brush(2200, 3200, 0.12, 0.5), tone(700, 1100, 0.06, 0.12, { delay: 0.1 }), tone(800, 1300, 0.06, 0.12, { delay: 0.26 })),
  snore: together(brush(260, 180, 0.13, 0.6), tone(130, 100, 0.06, 0.5)),
  horn0: horn(67),
  horn1: horn(74, 3),
  horn2: horn(55, 5),
  horn3: horn(63, -3),
  hen: together(tone(620, 700, 0.09, 0.07, { type: 'triangle' }), tone(640, 720, 0.09, 0.07, { type: 'triangle', delay: 0.12 }), tone(700, 1050, 0.11, 0.2, { type: 'triangle', delay: 0.25 })),
  cow: together(tone(150, 190, 0.17, 0.25, { type: 'triangle' }), tone(188, 128, 0.17, 0.6, { type: 'triangle', delay: 0.2 })),
  pig: together(...[0, 0.13, 0.3].map((delay) => together(tone(210, 150, 0.12, 0.08, { type: 'triangle', delay }), brush(500, 300, 0.09, 0.08, delay)))),
  crab: together(...[0, 0.1, 0.2, 0.3].map((delay) => tone(900, 700, 0.11, 0.05, { type: 'triangle', delay }))),
  seal: together(...[0, 0.2].map((delay) => tone(330, 230, 0.15, 0.15, { type: 'triangle', delay }))),
  mouse: together(tone(1500, 1900, 0.07, 0.07), tone(1700, 1400, 0.07, 0.09, { delay: 0.11 })),
  bee: together(...[0, 0.09, 0.18, 0.27].map((delay, i) => tone(230 + (i % 2) * 24, 236, 0.09, 0.1, { type: 'triangle', delay }))),
  moonling: together(tone(500, 900, 0.1, 0.14), tone(900, 640, 0.1, 0.16, { delay: 0.15 }), tone(700, 1200, 0.09, 0.14, { delay: 0.32 })),
  moonpup: together(tone(420, 620, 0.12, 0.09, { type: 'triangle' }), tone(440, 660, 0.12, 0.1, { type: 'triangle', delay: 0.17 })),
})

let left = false
let run = 0
let last = 0

export const callOf = (who: Critter) => play(who)

/** Turns what happened into sound. */
export function sound({ kind, n }: RaceEvent, time: number, who?: Critter): void {
  switch (kind) {
    case 'putt':
      left = !left
      return play(left ? 'puttA' : 'puttB')
    case 'go': return play('start')
    case 'land': return n > 260 ? play('land') : undefined
    case 'splash': return play(n ? 'splash' : 'slosh')
    case 'pinwheel': return play('whoosh')
    case 'pop':
      run = time - last < 1.4 ? Math.min(SCALE.length - 1, run + 1) : 0
      last = time
      playSound('pop')
      return playNote(SCALE[run] ?? 67)
    case 'critter': return who && play(who)
    case 'toot': return play(`horn${n}`)
    case 'nap': return play('snore')
    case 'wake': return play('horn1')
    case 'finish': return playSound('chime')
    case 'cheer': return playSound('chirp')
    case 'hop': case 'flip': case 'flipped': case 'boing': case 'burst': case 'wash': return play(kind)
  }
}
/** A new race starts its scale again. */
export function quietly(): void {
  run = last = 0
}
