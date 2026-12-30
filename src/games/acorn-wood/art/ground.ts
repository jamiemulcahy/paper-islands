/** What she stands on. All of it has the same bright mossy top, so she can see at a glance what will hold her. */
import { blob, cut, disc, random, slab, snowLine, scallop, type XY } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { GRID, type Mood, type Piece, type Water } from '../sim/trail.ts'
import { MOODS, type MoodColours } from './moods.ts'
import { flat, line, paper, placed, type Art } from '../../../art/sheets.ts'
import {  } from './wood.ts'

const DEEP = 1700

/** The top of a piece, measured from its own top left corner. */
function topLine(piece: Piece, every: number): XY[] {
  const [y0, last] = [piece.tops[0] ?? 0, piece.tops.length - 1]
  const line: XY[] = []
  for (let i = 0; i < last; i += Math.round(every / GRID)) line.push([i * GRID, (piece.tops[i] ?? 0) - y0])
  line.push([last * GRID, (piece.tops[last] ?? 0) - y0])
  return line
}

const poly = (points: readonly XY[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('') + 'Z'

/** Turf in two sheets, lapping over the ends. */
function turf(top: readonly XY[], c: MoodColours, seed: number, deep = 1): Art {
  const [first, last] = [top[0] ?? [0, 0], top[top.length - 1] ?? [0, 0]]
  const lapped: XY[] = [[first[0] - 9, first[1] + 5], ...top.slice(1, -1), [last[0] + 9, last[1] + 5]]
  return [paper(snowLine(lapped, 30 * deep, seed), c.turf, 2), paper(snowLine(lapped.map(([x, y]) => [x, y - 2]), 17 * deep, seed + 7), c.turfLight, 0.8)]
}

function strata(top: readonly XY[], depth: number, colour: string, seed: number): Art {
  const next = random(seed)
  const [a, b] = [next() * 6, 60 + next() * 40]
  const edge = top.map(([x, y], i): XY => [i === 0 ? x : i === top.length - 1 ? x : x, y + depth + Math.sin(x / b + a) * 13 + Math.sin(x / 41 + a * 2) * 5])
  return [flat(poly([...edge, [top[top.length - 1]?.[0] ?? 0, DEEP], [top[0]?.[0] ?? 0, DEEP]]), colour)]
}

function earth(piece: Piece, c: MoodColours): Art {
  const fine = topLine(piece, 20)
  const wide = piece.x1 - piece.x0
  return [
    { ...paper(poly([...fine, [wide, DEEP], [0, DEEP]]), c.earth[0], 4), edge: false },
    ...strata(fine, 84, c.earth[1], piece.seed),
    ...strata(fine, 205, c.earth[2], piece.seed + 1),
    ...strata(fine, 370, c.earth[3], piece.seed + 2),
    ...(piece.slick ? slipway(piece) : turf(topLine(piece, 60), c, piece.seed)),
  ]
}

/** Deep in fallen leaves: this is for sliding. */
function slipway(piece: Piece): Art {
  const top = topLine(piece, 60)
  const next = random(piece.seed)
  const colours = [mix('ginger', 'berry', 0.35), palette.honey, mix('honey', 'ginger', 0.45), mix('honey', 'snow', 0.3), mix('berry', 'plum', 0.2)]
  const art: Art[] = [[paper(snowLine(top, 40, piece.seed), mix('ginger', 'berry', 0.24), 2), paper(snowLine(top.map(([x, y]) => [x, y - 3]), 20, piece.seed + 3), mix('honey', 'ginger', 0.3), 0.8)]]
  const fine = topLine(piece, 40)
  fine.forEach(([x, y], i) => {
    const [ax, ay] = fine[i + 1] ?? [x + 1, y]
    const turn = (Math.atan2(ay - y, ax - x) * 180) / Math.PI
    for (let k = 0; k < 2; k++) {
      art.push(placed([paper('M0 0Q8 -10 22 -8Q31 -5 38 2Q30 9 20 10Q8 10 0 0Z', colours[Math.floor(next() * 5)] ?? palette.honey, 0.7)], x + next() * 30, y - 6 + next() * 26, { scale: 0.7 + next() * 0.45, turn: turn - 24 + next() * 48 }))
    }
  })
  return art.flat()
}

function roof(piece: Piece, c: MoodColours): Art {
  const fine = topLine(piece, 40)
  const next = random(piece.seed)
  const wide = piece.x1 - piece.x0
  const under = fine.map(([x, y], i): XY => [i === 0 ? x + 6 : i === fine.length - 1 ? x - 6 : x, y + piece.thick - 6 + (i % 2 ? 12 : -5) * next()]).reverse()
  const roots: Art = Array.from({ length: Math.round(wide / 150) }, (_, i) => {
    const x = 60 + i * 150 + next() * 60
    const long = 26 + next() * 34
    return line(`M${x} ${piece.thick - 8}Q${x + 14} ${piece.thick + long * 0.5} ${x - 6 + next() * 20} ${piece.thick + long}`, c.earth[0], 6)
  })
  return [
    ...roots,
    paper(poly([...fine, ...under]), c.earth[0], 5),
    flat(poly([...fine.map(([x, y], i): XY => [i === 0 ? 6 : i === fine.length - 1 ? wide - 6 : x, y + piece.thick * 0.6 + Math.sin(x / 60) * 6]), ...under]), c.earth[1]),
    ...turf(topLine(piece, 60), c, piece.seed),
  ]
}

function leafy(x: number, y: number, size: number, c: MoodColours, seed: number): Art {
  const [dark, middle, pale] = c.close.leaf
  return [
    paper(scallop(x - size * 0.25, y + size * 0.16, size * 0.62, size * 0.42, 9, seed), dark, 2),
    paper(scallop(x + size * 0.12, y, size * 0.62, size * 0.44, 9, seed + 1), middle, 2),
    paper(scallop(x - size * 0.1, y - size * 0.16, size * 0.28, size * 0.18, 7, seed + 2), pale, 1),
  ]
}

/** A branch, thick or thin, with leaves at the tips and moss along the top. */
function branch(piece: Piece, c: MoodColours, thick: number): Art {
  const top = topLine(piece, 60)
  const wide = piece.x1 - piece.x0
  const end = top[top.length - 1]?.[1] ?? 0
  const next = random(piece.seed)
  const under: XY[] = []
  for (let x = wide - 20; x > 10; x -= 90) {
    const y = top.reduce((best, [tx, ty]) => (Math.abs(tx - x) < Math.abs(best[0] - x) ? [tx, ty] : best), top[0] ?? [0, 0])[1]
    const middle = 1 - Math.abs(x / wide - 0.5) * 1.1
    under.push([x, y + thick * (0.5 + 0.5 * middle) + next() * 7])
  }
  const twigs: Art[] = []
  const count = Math.floor(wide / 260)
  for (let i = 0; i < count; i++) {
    const x = wide * ((i + 0.6) / (count + 0.3))
    const y = under.length ? (under[Math.min(under.length - 1, Math.max(0, Math.round((wide - 20 - x) / 90)))]?.[1] ?? thick) : thick
    twigs.push([line(`M${x} ${y - 14}Q${x + 18} ${y + 16} ${x + 12} ${y + 34}`, c.barkDark, 8), ...leafy(x + 12, y + 46, 54 + next() * 24, c, piece.seed + i * 5)])
  }
  return [
    ...twigs.flat(),
    ...leafy(-8, thick * 0.55, 74, c, piece.seed + 2),
    ...leafy(wide + 12, end + thick * 0.5, 84, c, piece.seed + 9),
    paper(blob([[-16, 12], ...top.map(([x, y]): XY => [x, y + 3]), [wide + 18, end + 13], ...under]), c.bark, 3.4),
    line(`M20 ${thick * 0.42}Q${wide * 0.3} ${thick * 0.62 + end * 0.3} ${wide * 0.6} ${thick * 0.44 + end * 0.6}`, c.barkDark, 4),
    line(`M${wide * 0.5} ${thick * 0.7 + end * 0.5}Q${wide * 0.7} ${thick * 0.6 + end * 0.7} ${wide * 0.9} ${thick * 0.42 + end * 0.9}`, c.barkDark, 4),
    ...turf(top, c, piece.seed, thick > 60 ? 0.86 : 0.7),
  ]
}

/** A great hollow log with its near side open: run through it or over it. */
function log(piece: Piece, c: MoodColours): Art {
  const wide = piece.x1 - piece.x0
  const tall = 134
  const next = random(piece.seed)
  return [
    paper(slab(-14, 4, wide + 28, tall, piece.seed, 0.004), c.barkDark, 5),
    flat(slab(4, 26, wide - 8, tall - 32, piece.seed + 1, 0.004), mix(c.barkDark, 'night', 0.45)),
    flat(slab(4, 26, wide - 8, 18, piece.seed + 1, 0.004), mix(c.barkDark, 'night', 0.62)),
    paper(slab(-16, 2, wide + 32, 34, piece.seed + 2, 0.005), c.bark, 2),
    paper(slab(-14, tall - 12, wide + 28, 22, piece.seed + 3, 0.005), c.bark, 2),
    ...Array.from({ length: Math.round(wide / 120) }, (_, i) => line(`M${20 + i * 120 + next() * 30} 26l${40 + next() * 30} 2`, c.barkDark, 3.6)),
    ...turf(topLine(piece, 60), c, piece.seed, 0.7),
  ]
}

function stump(piece: Piece, c: MoodColours): Art {
  const wide = piece.x1 - piece.x0
  const tall = piece.thick
  return [
    paper(tall > 260 ? cut([[0, 0], [wide, 0], [wide + 4, tall], [-4, tall]], piece.seed, 0.006) : blob([[2, 6], [wide / 2, 0], [wide - 2, 6], [wide + 2, tall * 0.6], [wide + 26, tall + 6], [wide / 2, tall + 10], [-26, tall + 6], [-2, tall * 0.6]]), c.bark, 4),
    ...Array.from({ length: Math.round(wide / 26) }, (_, i) => line(`M${16 + i * 26} ${30 + ((i * 37) % 50)}Q${12 + i * 26} ${tall * 0.5} ${15 + i * 26} ${tall * (0.72 + (i % 3) * 0.08)}`, c.barkDark, 4)),
    ...(tall > 260 ? [flat(disc(wide * 0.5, tall * 0.34, wide * 0.17, 4), c.barkDark), flat(disc(wide * 0.52, tall * 0.72, wide * 0.13, 5), c.barkDark)] : []),
    ...turf(topLine(piece, 30), c, piece.seed, 0.8),
  ]
}

function stone(piece: Piece, c: MoodColours): Art {
  const wide = piece.x1 - piece.x0
  const grey = mix(mix('dusk', 'plum', 0.35), 'haze', 0.3)
  return [
    paper(blob([[-8, 10], [wide * 0.3, 0], [wide * 0.75, 0], [wide + 8, 12], [wide + 2, 60], [wide * 0.7, 110], [wide * 0.2, 108], [-4, 56]]), grey, 2.6),
    flat(blob([[wide * 0.5, 50], [wide - 4, 30], [wide, 60], [wide * 0.7, 104], [wide * 0.4, 100]]), mix(grey, 'night', 0.22)),
    ...turf(topLine(piece, 30), c, piece.seed, 0.8),
  ]
}

function pad(piece: Piece): Art {
  const wide = piece.x1 - piece.x0
  const green = mix('moss', 'pine', 0.3)
  const flower: Art = piece.seed % 2 ? [-52, -26, 0, 26, 52].map((turn) => placed([paper('M0 0Q-11 -16 0 -34Q11 -16 0 0Z', mix('berry', 'snow', 0.68), 0.7)], wide - 32, 2, { turn }))
      .flat() : []
  return [
    paper(blob([[-10, 8], [wide * 0.2, -3], [wide * 0.6, -4], [wide + 8, 6], [wide * 0.86, 20], [wide * 0.45, 25], [wide * 0.08, 20]]), mix(green, 'pine', 0.5), 1.6),
    paper(blob([[-10, 5], [wide * 0.2, -5], [wide * 0.6, -6], [wide + 8, 3], [wide * 0.84, 13], [wide * 0.45, 16], [wide * 0.1, 13]]), mix(green, 'honey', 0.32), 0.6),
    line(`M${wide * 0.46} 5L${wide * 0.1} 4M${wide * 0.46} 5L${wide * 0.32} -2M${wide * 0.46} 5L${wide * 0.7} -2M${wide * 0.46} 5L${wide * 0.92} 5M${wide * 0.46} 5L${wide * 0.6} 13`, green, 3),
    ...flower,
  ]
}

/** A big leaf held up by the wind. */
function floatingLeaf(piece: Piece): Art {
  const wide = piece.x1 - piece.x0
  return [
    line(`M${wide - 6} 8Q${wide + 24} 6 ${wide + 38} -16`, shade.woodDark, 7),
    paper(`M-26 -8Q${wide * 0.1} 34 ${wide * 0.5} 34Q${wide * 0.86} 32 ${wide + 12} 4Q${wide * 0.5} -8 -26 -8Z`, mix('ginger', 'berry', 0.3), 3),
    paper(`M-26 -8Q${wide * 0.2} -10 ${wide * 0.5} -4Q${wide * 0.8} -6 ${wide + 12} 4Q${wide * 0.8} 14 ${wide * 0.5} 14Q${wide * 0.16} 12 -26 -8Z`, mix(mix('moss', 'honey', 0.55), 'snow', 0.08), 0.8),
    line(`M-16 -5Q${wide * 0.5} 10 ${wide + 6} 4`, mix('ginger', 'honey', 0.45), 3.4),
  ]
}

/** Pale poles lashed together, with a leaf for a sail. */
function raft(piece: Piece, c: MoodColours): Art {
  const wide = piece.x1 - piece.x0
  const wood = mix('honey', 'snow', 0.42)
  const ends = Array.from({ length: 7 }, (_, i) => 20 + (i * (wide - 40)) / 6)
  const sail = wide * 0.2
  return [
    line(`M${sail} 6L${sail + 4} -168`, c.barkDark, 9),
    paper(`M${sail + 8} -166Q${sail + 92} -132 ${sail + 98} -58Q${sail + 50} -30 ${sail + 6} -36Q${sail + 34} -100 ${sail + 8} -166Z`, mix('ginger', 'honey', 0.25), 3),
    line(`M${sail + 12} -156Q${sail + 58} -108 ${sail + 88} -58M${sail + 40} -118L${sail + 36} -74M${sail + 62} -92L${sail + 58} -52`, mix('ginger', 'plum', 0.3), 3.4),
    ...ends.map((x, i) => paper(disc(x, 34, 20, i + 2, 0.03), mix(wood, 'ginger', 0.5), 2)),
    ...ends.map((x, i) => flat(disc(x, 34, 11, i + 5, 0.03), mix(wood, 'ginger', 0.22))),
    paper(slab(-18, 0, wide + 36, 21, 4, 0.004), wood, 2.4),
    line(`M8 10L${wide * 0.42} 12M${wide * 0.5} 8L${wide - 20} 11`, mix(wood, 'ginger', 0.4), 3),
  ]
}

/** A plank bridge. */
function plank(piece: Piece, c: MoodColours): Art {
  const wide = piece.x1 - piece.x0
  const count = Math.round(wide / 52)
  const wood = mix('honey', 'ginger', 0.36)
  return [
    line(`M-10 26Q${wide / 2} 42 ${wide + 10} 26`, mix(wood, 'plum', 0.55), 9),
    ...Array.from({ length: count }, (_, i) => paper(slab((i * wide) / count + 2, 0, wide / count - 4, 22, i + 2, 0.01), i % 3 === 1 ? mix(wood, 'snow', 0.18) : wood, 2)),
    ...[0, wide].map((x) => paper(slab(x - 9, -30, 18, 62, 7, 0.02), c.barkDark, 2)),
  ]
}

/** In the way until a friend sees to it. Brambles in the meadow, Mole's front door by the stream. */
function door(piece: Piece, c: MoodColours, mood: Mood): Art {
  const tall = piece.thick
  if (mood === 'stream') {
    return [
      paper(`M-62 ${tall}L-62 74Q-62 0 16 0Q94 0 94 74L94 ${tall}Z`, mix(c.barkDark, 'night', 0.3), 3),
      paper(`M-46 ${tall}L-46 78Q-46 16 16 16Q78 16 78 78L78 ${tall}Z`, mix('berry', 'plum', 0.35), 2),
      line(`M-15 24L-15 ${tall - 4}M16 18L16 ${tall - 4}M47 24L47 ${tall - 4}`, mix('berry', 'plum', 0.6), 4),
      paper(disc(16, 74, 21, 3), shade.woodDark, 1),
      flat(disc(16, 74, 15, 4), shade.darkGlass),
      paper(disc(60, 126, 7, 2), palette.honey, 1),
    ]
  }
  const next = random(9)
  const stem = mix('plum', 'night', 0.25)
  const art: Art[] = []
  for (let i = 0; i < 7; i++) {
    const [x, bend] = [-46 + i * 20, 34 - next() * 90]
    art.push([line(`M${x} ${tall + 4}Q${x + bend} ${tall * 0.55} ${x + 16} ${10 + next() * 26}`, stem, 9)])
    for (let k = 0; k < 4; k++) art.push(placed([paper('M0 0Q10 -16 26 -12Q24 6 0 0Z', k % 2 ? mix('pine', 'moss', 0.3) : mix('pine', 'plum', 0.25), 0.8)], x + bend * 0.45 + next() * 16, 30 + k * (tall / 4.4) + next() * 20, { turn: next() * 360, scale: 1.25 }))
  }
  return [...art.flat(), ...[[-30, 60], [12, 110], [44, 50], [-8, 160], [40, 164]].map(([x = 0, y = 0]) => paper(scallop(x, y, 10, 10, 6, x + 60), mix('plum', 'night', 0.1), 0.8))]
}

/** A piece drawn from its own top left corner. */
export function pieceArt(piece: Piece, mood: Mood): Art {
  const c = MOODS[mood]
  switch (piece.look) {
    case 'earth': return earth(piece, c)
    case 'roof': return roof(piece, c)
    case 'bough': return branch(piece, c, 74)
    case 'branch': return branch(piece, c, 40)
    case 'log': return log(piece, c)
    case 'stump': return stump(piece, c)
    case 'stone': return stone(piece, c)
    case 'pad': return pad(piece)
    case 'leaf': return floatingLeaf(piece)
    case 'raft': return raft(piece, c)
    case 'plank': return plank(piece, c)
    case 'door': return door(piece, c, mood)
  }
}

/** The far bank or the leaves below, behind everything in the gap. World coordinates. */
export function gapArt(water: Water, mood: Mood): Art {
  const c = MOODS[mood]
  const { x0, x1, y } = water
  if (water.look === 'leaves') {
    const art: Art[] = []
    for (let x = x0 - 200; x < x1 + 200; x += 210) {
      const i = Math.round(x / 210)
      art.push([paper(scallop(x, y + 190, 190, 150, 14, i), mix(c.near.leaf[0], c.close.leaf[0], 0.35), 4)])
      art.push([paper(scallop(x + 100, y + 250, 190, 160, 14, i + 3), mix(c.near.leaf[1], c.close.leaf[1], 0.4), 4)])
    }
    return art.flat()
  }
  const bank: XY[] = []
  for (let x = x0 - 30; x <= x1 + 30; x += 40) bank.push([x, y - 34 + Math.sin(x / 70) * 10])
  bank.push([x1 + 30, y - 32])
  return [
    paper(poly([...bank, [x1 + 30, y + DEEP], [x0 - 30, y + DEEP]]), mix(c.earth[1], c.hills[1], 0.62), 3),
    paper(snowLine(bank.filter((_, i) => i % 2 === 0 || i === bank.length - 1), 22, Math.round(x0)), mix(c.turf, c.hills[1], 0.55), 1),
  ]
}

/** The dark inside of a tunnel, in world coordinates. */
export function hollowArt([x0, x1, top, bottom]: readonly [number, number, number, number], mood: Mood): Art {
  const c = MOODS[mood]
  const next = random(Math.round(x0))
  const count = Math.round((x1 - x0) / 170)
  return [
    flat(slab(x0, top, x1 - x0, bottom - top + 40, 3, 0.001), c.hollow),
    ...Array.from({ length: count }, (_, i): Art => {
      const x = x0 + 60 + i * 170 + next() * 60
      const y = top + 70 + next() * (bottom - top - 130)
      return i % 3 === 0
        ? [flat(disc(x, y, 26 + next() * 20, i + 2, 0.12), mix(c.hollow, c.hollowLit, 0.55))]
        : [line(`M${x} ${top + 20}Q${x + 30} ${top + 60} ${x + 6 + next() * 30} ${top + 90 + next() * 40}`, mix(c.hollow, c.hollowLit, 0.75), 7)]
    }).flat(),
  ]
}
