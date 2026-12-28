/** The ten colours from docs/SPEC.md. Anything else is a mix of two of these. */
export const palette = {
  night: '#27395c',
  dusk: '#5d7ba6',
  haze: '#b9c9dd',
  snow: '#f6f1e7',
  pine: '#2f5d50',
  moss: '#7fa08a',
  berry: '#b8443f',
  honey: '#f0b75a',
  ginger: '#b87333',
  plum: '#6b4a6b',
} as const

export type Colour = keyof typeof palette

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** `amount` 0 is all `a`, 1 is all `b`. Takes token names or hex colours. */
export function mix(a: Colour | (string & {}), b: Colour | (string & {}), amount: number): string {
  const from = channels(a in palette ? palette[a as Colour] : a)
  const to = channels(b in palette ? palette[b as Colour] : b)
  return '#' + from.map((v, i) => Math.round(v + ((to[i] ?? v) - v) * amount).toString(16).padStart(2, '0')).join('')
}

/** Mixes used all over, so scenes match. */
export const shade = {
  shadow: '#16223a',
  /** Snow in shadow, and its lit top. */
  snowShade: mix('snow', 'haze', 0.55),
  snowDeep: mix('snow', 'haze', 0.95),
  /** Warm paper wall, inside and out. */
  plaster: mix('snow', 'ginger', 0.22),
  plasterShade: mix('snow', 'ginger', 0.4),
  wood: mix('ginger', 'plum', 0.25),
  woodDark: mix('ginger', 'plum', 0.62),
  woodLight: mix('ginger', 'snow', 0.35),
  /** A window with nobody home. */
  darkGlass: mix('night', 'dusk', 0.28),
  lamplight: mix('honey', 'snow', 0.3),
} as const
