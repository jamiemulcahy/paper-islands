/** Everything in a path that never moves, from back to front, ready to be drawn into tiles. */
import { blob, random, scallop } from '../../../art/cut.ts'
import { mix } from '../../../art/palette.ts'
import { gapArt, hollowArt, pieceArt } from '../art/ground.ts'
import { MOODS } from '../art/moods.ts'
import { flat, line, paper, placed, type Art } from '../../../art/sheets.ts'
import { bush, fern, grass, litter, reeds, root, sign, stoneInEarth, tree } from '../art/wood.ts'
import { topAt, type Path, type Piece } from '../sim/trail.ts'
import { fixedArt, type Box, type Fixed } from '../../../core/bitmaps.ts'

/** Grass and ferns in front of her feet: [picture, x, y]. */
export type Front = readonly [string, number, number]

const TREE_ROOM: Box = { x0: -350, y0: -830, x1: 360, y1: 40 }

/** Pieces that move, come and go, or dip: these are drawn separately. */
export const moves = (piece: Piece) => piece.motion !== undefined || piece.help !== undefined || piece.look === 'pad' || piece.look === 'door'

function groundUnder(path: Path, x: number, below: number): number | null {
  let best: number | null = null
  for (const p of path.pieces) {
    if ((p.look !== 'earth' && p.look !== 'roof') || x < p.x0 || x > p.x1) continue
    const y = topAt(p, x)
    if (y > below && (best === null || y < best)) best = y
  }
  return best
}

export function fixedParts(path: Path): { fixed: Fixed[]; front: Front[] } {
  const c = MOODS[path.mood]
  const back: Fixed[] = []
  const middle: Fixed[] = []
  const pieces: Fixed[] = []
  const top: Fixed[] = []
  const front: Front[] = []

  for (const h of path.hollows) back.push(fixedArt(() => hollowArt(h, path.mood), 0, 0, { x0: h[0] - 10, y0: h[2] - 10, x1: h[1] + 10, y1: h[3] + 60 }))
  for (const w of path.waters) back.push(fixedArt(() => gapArt(w, path.mood), 0, 0, { x0: w.x0 - 420, y0: w.y - 110, x1: w.x1 + 420, y1: w.y + 1700 }))

  const inHollow = (x: number, y: number) => path.hollows.some(([x0, x1, a, b]) => x > x0 - 60 && x < x1 + 60 && y > a && y < b + 20)
  const trees = path.things.filter((t) => t.kind === 'tree')
  for (const t of trees) back.push(fixedArt(() => tree(t.type, c.near, Math.round(t.x)), t.x, t.y + 6, TREE_ROOM, t.scale))

  for (const p of path.pieces) {
    const next = random(p.id * 7 + 3)
    const wide = p.x1 - p.x0
    const y0 = p.tops[0] ?? 0
    let [high, low] = [0, 0]
    for (const y of p.tops) [high, low] = [Math.min(high, y - y0), Math.max(low, y - y0)]

    // Every branch over the ground belongs to a tree.
    if (p.look === 'branch') {
      const x = p.x0 + wide * (0.38 + next() * 0.24)
      const from = topAt(p, x)
      const ground = groundUnder(path, x, from + 60)
      const tall = (ground ?? from + 900) - from
      back.push(fixedArt(() => post(tall, c.near, p.seed), x, from + tall + 6, { x0: -230, y0: -tall - 330, x1: 230, y1: 30 }))
    }
    if (p.look === 'bough') {
      const x = p.x0 + wide * (0.3 + next() * 0.4)
      middle.push(fixedArt(() => column(c.near, p.seed), x, topAt(p, x), { x0: -330, y0: -960, x1: 330, y1: 1500 }))
    }
    if (!moves(p)) {
      const deep = p.thick ? p.thick + 170 : 1720
      pieces.push(fixedArt(() => pieceArt(p, path.mood), p.x0, y0, { x0: -70, y0: high - 40, x1: wide + 90, y1: low + deep }))
    }

    // Plants and stones.
    if (p.look !== 'earth' && p.look !== 'roof' && p.look !== 'bough') continue
    for (let x = p.x0 + 50 + next() * 60; x < p.x1 - 40; x += 84 + next() * 90) {
      const y = topAt(p, x) + 6
      const roll = next()
      const seed = Math.round(x)
      const dark = inHollow(x, y)
      if (p.slick) continue
      if (!dark && p.look !== 'bough') {
        if (roll < 0.2) middle.push(fixedArt(() => fern(mix(c.near.leaf[1], c.turf, 0.62), seed), x, y, { x0: -130, y0: -150, x1: 130, y1: 20 }, 0.8 + next() * 0.4))
        else if (roll < 0.3) middle.push(fixedArt(() => bush(c.near, seed), x, y, { x0: -160, y0: -150, x1: 170, y1: 30 }, 0.8 + next() * 0.3))
        else if (roll < 0.6) middle.push(fixedArt(() => grass(mix(c.turf, c.near.leaf[1], 0.25), seed), x, y, { x0: -70, y0: -80, x1: 70, y1: 16 }))
      }
      if (roll > 0.42 && roll < 0.8 && !dark) front.push([`front${seed % 4}`, x + 30, y + 6])
      if (roll > 0.55) top.push(fixedArt(() => litter(seed), x + 20, y + 5, { x0: -70, y0: -30, x1: 80, y1: 24 }))
      if (p.look === 'earth') {
        if (next() < 0.6) top.push(fixedArt(() => stoneInEarth(mix(c.earth[1], 'haze', 0.24 + next() * 0.12), seed), x, y + 90 + next() * 260, { x0: -60, y0: -50, x1: 70, y1: 50 }))
        if (next() < 0.3) top.push(fixedArt(() => root(mix(c.earth[0], 'honey', 0.18), seed), x + 40, y + 30, { x0: -110, y0: -20, x1: 130, y1: 170 }))
      }
    }
    // A tree every so often, where none was asked for.
    if (p.look === 'earth' && !p.slick) {
      for (let x = p.x0 + 200 + next() * 200; x < p.x1 - 120; x += 520 + next() * 260) {
        if (trees.some((t) => Math.abs(t.x - x) < 380) || inHollow(x, topAt(p, x))) continue
        const [type, seed, scale] = [Math.floor(next() * 4), Math.round(x), 0.78 + next() * 0.34]
        back.push(fixedArt(() => tree(type, c.near, seed), x, topAt(p, x) + 6, TREE_ROOM, scale))
      }
    }
  }
  for (const w of path.waters) {
    if (w.look !== 'brook') continue
    middle.push(fixedArt(() => reeds(Math.round(w.x0)), w.x0 + 26, w.y + 20, { x0: -60, y0: -200, x1: 60, y1: 20 }, 0.8))
    middle.push(fixedArt(() => reeds(Math.round(w.x1)), w.x1 - 24, w.y + 20, { x0: -60, y0: -200, x1: 60, y1: 20 }, 0.7))
  }
  for (const t of path.things) if (t.kind === 'sign') middle.push(fixedArt(() => sign(t.shows), t.x, t.y + 4, { x0: -120, y0: -240, x1: 130, y1: 20 }, 1.12))
  middle.push(fixedArt(soil, path.finish.x + 110, path.finish.y + 2, { x0: -110, y0: -40, x1: 110, y1: 40 }))
  return { fixed: [...back, ...middle, ...pieces, ...top], front: front.sort((a, b) => a[1] - b[1]) }
}

/** The slim tree that a branch grows from. */
function post(tall: number, tones: { leaf: readonly [string, string, string]; bark: string }, seed: number): Art {
  const [dark, middle, pale] = tones.leaf
  return [
    paper(blob([[-30, 6], [-17, -30], [-13, -tall * 0.6], [-10, -tall - 90], [10, -tall - 90], [13, -tall * 0.6], [18, -30], [32, 6]]), tones.bark, 3),
    line(`M-3 -40Q-6 ${-tall * 0.4} -1 ${-tall * 0.8}`, mix(tones.bark, 'plum', 0.3), 4),
    paper(scallop(-62, -tall - 118, 104, 70, 11, seed), dark, 3),
    paper(scallop(70, -tall - 130, 106, 74, 11, seed + 1), dark, 3),
    paper(scallop(4, -tall - 196, 138, 92, 14, seed + 2), middle, 4),
    paper(scallop(-34, -tall - 232, 74, 40, 9, seed + 3), pale, 2),
  ]
}

/** A great trunk going up and down out of sight, behind the boughs. */
function column(tones: { leaf: readonly [string, string, string]; bark: string }, seed: number): Art {
  const [dark, middle, pale] = tones.leaf
  const next = random(seed)
  const slit = mix(tones.bark, 'plum', 0.22)
  return [
    paper(blob([[-74, 1500], [-62, 600], [-52, 0], [-44, -600], [-30, -760], [30, -760], [42, -600], [54, 0], [66, 600], [80, 1500]]), tones.bark, 4),
    ...Array.from({ length: 11 }, (_, i) => {
      const [x, y] = [-34 + next() * 66, -520 + i * 150 + next() * 60]
      return line(`M${x} ${y}q${next() * 14 - 7} 46 2 ${70 + next() * 50}`, slit, 6)
    }),
    paper(scallop(-128, -610, 160, 104, 14, seed), dark, 4),
    paper(scallop(140, -640, 170, 110, 14, seed + 1), dark, 4),
    paper(scallop(6, -740, 214, 140, 17, seed + 2), middle, 4),
    paper(scallop(-70, -790, 110, 60, 11, seed + 3), pale, 2),
  ]
}

/** Soft earth, waiting for an acorn. */
function soil(): Art {
  return [
    paper(blob([[-92, 10], [-60, -12], [-10, -20], [44, -14], [90, 8], [30, 20], [-40, 20]]), mix('ginger', 'plum', 0.6), 1.6),
    flat(blob([[-58, 2], [-20, -10], [30, -8], [58, 4], [0, 12]]), mix('ginger', 'plum', 0.78)),
  ]
}

/** Tufts that stand in front of her. */
export function frontArt(i: number, mood: Path['mood']): Art {
  const c = MOODS[mood]
  if (i === 3) return placed(litter(9), 0, 0, { scale: 1.1 })
  return placed(grass(mix(c.turf, 'pine', 0.25 + i * 0.1), i + 4), 0, 8, { scale: 0.82 + i * 0.1 })
}

