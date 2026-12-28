/** The colours of each path. Things to stand on keep strong colours and a bright mossy top; scenery behind is paler. */
import { mix, shade } from '../../../art/palette.ts'
import type { Mood } from '../sim/trail.ts'
import type { Tones } from './wood.ts'

export interface MoodColours {
  /** Bands of sky from the top down. */
  sky: readonly string[]
  sun: string
  hills: readonly [string, string]
  /** Trees by distance. */
  far: Tones
  middle: Tones
  /** For a change here and there among them. */
  other: Tones
  near: Tones
  /** Real leaves, on things she can touch. */
  close: Tones
  turf: string
  turfLight: string
  earth: readonly [string, string, string, string]
  bark: string
  barkDark: string
  hollow: string
  hollowLit: string
  water: string
  waterLight: string
}

const tones = (leaf: readonly [string, string, string], bark: string, into: string, amount: number): Tones => ({
  leaf: [mix(leaf[0], into, amount), mix(leaf[1], into, amount), mix(leaf[2], into, amount)],
  bark: mix(bark, into, amount),
})

const gold = [mix('ginger', 'honey', 0.45), mix('honey', 'ginger', 0.2), mix('honey', 'snow', 0.35)] as const
const russet = [mix('berry', 'plum', 0.35), mix('berry', 'ginger', 0.55), mix('honey', 'berry', 0.35)] as const
const green = [mix('pine', 'moss', 0.3), mix('moss', 'pine', 0.25), mix('moss', 'honey', 0.35)] as const
const bark = shade.woodDark

const meadowAir = mix(mix('haze', 'honey', 0.32), 'snow', 0.42)
const topsAir = mix(mix('haze', 'berry', 0.16), 'snow', 0.38)
const streamAir = mix(mix('haze', 'moss', 0.42), 'snow', 0.3)

export const MOODS: Record<Mood, MoodColours> = {
  meadow: {
    sky: [mix('haze', 'dusk', 0.18), mix('haze', 'snow', 0.2), mix('haze', 'snow', 0.5), mix(mix('honey', 'snow', 0.72), 'haze', 0.12), mix('honey', 'snow', 0.55)],
    sun: mix('snow', 'honey', 0.24),
    hills: [mix(meadowAir, 'moss', 0.3), mix(meadowAir, 'moss', 0.5)],
    far: tones(gold, bark, meadowAir, 0.74),
    middle: tones(gold, bark, meadowAir, 0.6),
    other: tones(green, bark, meadowAir, 0.62),
    near: tones(gold, bark, meadowAir, 0.38),
    close: tones(gold, bark, meadowAir, 0),
    turf: mix('moss', 'pine', 0.42),
    turfLight: mix(mix('moss', 'honey', 0.38), 'pine', 0.08),
    earth: [mix('ginger', 'plum', 0.42), mix('ginger', 'plum', 0.58), mix('ginger', 'plum', 0.74), mix('plum', 'night', 0.12)],
    bark: mix('ginger', 'plum', 0.5),
    barkDark: mix('ginger', 'plum', 0.78),
    hollow: mix('plum', 'night', 0.5),
    hollowLit: mix('plum', 'ginger', 0.3),
    water: mix('dusk', 'haze', 0.18),
    waterLight: mix('haze', 'snow', 0.4),
  },
  treetops: {
    sky: [mix('dusk', 'haze', 0.35), mix('dusk', 'haze', 0.68), mix('haze', 'snow', 0.18), mix(mix('berry', 'snow', 0.72), 'honey', 0.22), mix('honey', 'snow', 0.45)],
    sun: mix('snow', 'honey', 0.3),
    hills: [mix(topsAir, 'plum', 0.2), mix(topsAir, 'plum', 0.32)],
    far: tones(russet, bark, topsAir, 0.72),
    middle: tones(gold, bark, topsAir, 0.6),
    other: tones(russet, bark, topsAir, 0.62),
    near: tones(russet, bark, topsAir, 0.5),
    close: tones(gold, bark, topsAir, 0),
    turf: mix('moss', 'pine', 0.42),
    turfLight: mix(mix('moss', 'honey', 0.38), 'pine', 0.08),
    earth: [mix('ginger', 'plum', 0.5), mix('ginger', 'plum', 0.65), mix('ginger', 'plum', 0.8), mix('plum', 'night', 0.15)],
    bark: mix('ginger', 'plum', 0.55),
    barkDark: mix('ginger', 'plum', 0.84),
    hollow: mix('plum', 'night', 0.4),
    hollowLit: mix('plum', 'ginger', 0.3),
    water: mix('honey', 'ginger', 0.35),
    waterLight: mix('honey', 'snow', 0.3),
  },
  stream: {
    sky: [mix('dusk', 'moss', 0.3), mix('haze', 'moss', 0.32), mix(mix('haze', 'moss', 0.28), 'snow', 0.3), mix(mix('haze', 'moss', 0.2), 'snow', 0.55), mix('snow', 'moss', 0.2)],
    sun: mix('snow', 'honey', 0.12),
    hills: [mix(streamAir, 'dusk', 0.2), mix(streamAir, 'pine', 0.24)],
    far: tones(green, bark, streamAir, 0.7),
    middle: tones(green, bark, streamAir, 0.56),
    other: tones(gold, bark, streamAir, 0.6),
    near: tones(gold, bark, streamAir, 0.38),
    close: tones(gold, bark, streamAir, 0),
    turf: mix('pine', 'moss', 0.35),
    turfLight: mix(mix('moss', 'honey', 0.26), 'pine', 0.06),
    earth: [mix(mix('ginger', 'plum', 0.6), 'dusk', 0.12), mix('plum', 'ginger', 0.3), mix('plum', 'night', 0.12), mix('plum', 'night', 0.34)],
    bark: mix('ginger', 'plum', 0.62),
    barkDark: mix('ginger', 'plum', 0.86),
    hollow: mix('night', 'plum', 0.42),
    hollowLit: mix('plum', 'dusk', 0.22),
    water: mix('dusk', 'moss', 0.16),
    waterLight: mix('haze', 'snow', 0.45),
  },
}
