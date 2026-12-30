/** Things on the road, and everyone who lives beside it. Standing on 0,0. */
import { blob, cut, disc, random, scallop, slab } from '../../../art/cut.ts'
import { mix, palette, shade } from '../../../art/palette.ts'
import { flat, light, line, paper, placed, type Art } from '../../../art/sheets.ts'
import { PIP } from '../../../art/Pip.tsx'
import type { Critter, TrackId } from '../sim/track.ts'

const cream = mix('snow', 'honey', 0.2)
const pink = mix(mix('berry', 'snow', 0.6), 'plum', 0.08)
const sand = mix(mix('honey', 'snow', 0.4), 'ginger', 0.18)
const cheese = mix('honey', 'snow', 0.22)

/** Bursts when it's driven through. About 104 wide and 84 tall. */
export function blockArt(id: TrackId): Art {
  switch (id) {
    case 'farm': {
      const gold = mix('honey', 'ginger', 0.18)
      const next = random(3)
      return [
        paper(slab(-54, -80, 108, 86, 3, 0.02), gold, 4),
        ...Array.from({ length: 15 }, () => {
          const [x, y] = [-46 + next() * 86, -72 + next() * 62]
          return line(`M${x} ${y}l${10 + next() * 12} ${(next() - 0.5) * 8}`, next() < 0.5 ? mix(gold, 'ginger', 0.5) : mix(gold, 'snow', 0.5), 3.4)
        }),
        flat(slab(-28, -81, 8, 87, 2), mix('berry', 'plum', 0.2)), flat(slab(20, -81, 8, 87, 4), mix('berry', 'plum', 0.2)),
        line('M-54 -76L-66 -84M54 -70L68 -78M-54 -20L-66 -16M54 -12L66 -6', gold, 4),
      ]
    }
    case 'beach':
      return [
        paper(slab(-56, -50, 112, 56, 2, 0.02), sand, 4), paper(cut([[-62, -84], [-24, -84], [-28, 6], [-58, 6]], 3), sand, 3), paper(cut([[24, -84], [62, -84], [58, 6], [28, 6]], 4), sand, 3),
        ...[-58, -34, 28, 52].map((x, i) => paper(slab(x - 5, -96, 14, 16, i + 1), sand, 1)), flat('M-14 6L-14 -20Q-14 -36 0 -36Q14 -36 14 -20L14 6Z', mix(sand, 'plum', 0.45)),
        line('M0 -50L0 -112', shade.wood, 5), paper(cut([[2, -112], [40, -100], [2, -86]], 2, 0.04), palette.berry, 1.4), flat(disc(-43, -52, 7, 2), mix(sand, 'plum', 0.45)), flat(disc(43, -52, 7, 3), mix(sand, 'plum', 0.45)),
      ]
    case 'cakes':
      return [
        paper(blob([[-60, 4], [-62, -24], [-34, -34], [34, -34], [62, -24], [60, 4]]), mix('ginger', 'honey', 0.35), 3), paper(scallop(0, -40, 54, 14, 9, 3), palette.snow, 2),
        paper(blob([[-48, -44], [-44, -78], [0, -92], [44, -78], [48, -44]]), mix('ginger', 'honey', 0.35), 3), paper(blob([[-42, -66], [-32, -88], [0, -98], [32, -88], [42, -66], [24, -58], [8, -70], [-10, -56], [-26, -66]]), mix('ginger', 'plum', 0.72), 2),
        paper(disc(0, -104, 11, 3), palette.berry, 1.4),
      ]
    case 'moon':
      return [
        paper(cut([[-62, 6], [-62, -46], [44, -88], [62, -66], [62, 6]], 3), cheese, 4), flat(cut([[-62, -46], [44, -88], [62, -66], [-62, -34]], 2), mix(cheese, 'snow', 0.45)),
        ...[[-30, -14, 12], [6, -34, 14], [36, -12, 10], [40, -48, 8], [-46, -28, 6]].map(([x = 0, y = 0, r = 9], i) => flat(disc(x, y, r, i + 1, 0.05), mix(cheese, 'ginger', 0.4))),
      ]
  }
}

/** Bouncy. About 150 wide and 60 tall, so nobody drives past without noticing. */
export function springArt(id: TrackId): Art {
  switch (id) {
    case 'farm': // A trampoline.
      return [
        line('M-64 6L-52 -34M64 6L52 -34M-20 10L-16 -30M20 10L16 -30', shade.woodDark, 9),
        paper(blob([[-84, -40], [-40, -54], [40, -54], [84, -40], [40, -25], [-40, -25]]), mix('dusk', 'haze', 0.2), 4), paper(blob([[-62, -41], [-30, -49], [30, -49], [62, -41], [30, -32], [-30, -32]]), mix('night', 'dusk', 0.3), 0),
        ...[-70, -44, -15, 15, 44, 70].map((x, i) => flat(disc(x, -39 + (Math.abs(x) < 60 ? 8 : 0), 4.4, i + 1), palette.honey)),
      ]
    case 'beach': // A parasol, opened on its side.
      return [
        line('M0 6L0 -36', shade.wood, 9),
        paper('M-88 -24Q-76 -66 0 -72Q76 -66 88 -24Q66 -36 44 -24Q22 -36 0 -24Q-22 -36 -44 -24Q-66 -36 -88 -24Z', palette.berry, 4),
        flat('M-44 -25Q-40 -56 0 -71Q-14 -50 0 -25Q-22 -36 -44 -25Z', palette.snow), flat('M44 -25Q50 -52 32 -67Q80 -58 87 -26Q66 -36 44 -25Z', palette.snow), paper(disc(0, -74, 7, 3), palette.honey, 1),
      ]
    case 'cakes': // Jelly.
      return [
        paper(blob([[-88, 4], [0, -4], [88, 4], [60, 14], [-60, 14]]), palette.snow, 3),
        paper('M-66 4Q-72 -22 -52 -42Q-46 -62 -24 -54Q-10 -70 10 -58Q30 -68 42 -50Q62 -42 60 -18Q64 0 62 5Q0 14 -66 4Z', mix('berry', 'snow', 0.18), 3),
        flat(blob([[-46, -16], [-40, -38], [-22, -46], [-28, -22], [-38, -6]]), mix('berry', 'snow', 0.62), 0.8), line('M-14 -20Q-10 -36 -6 -44M20 -14Q24 -32 22 -44', mix('berry', 'plum', 0.3), 4, 0.7),
        paper(scallop(2, -64, 22, 11, 7, 3), palette.snow, 1.4),
      ]
    case 'moon': // Somebody round and squashy, who thinks this is hilarious.
      return [
        paper(blob([[-74, 8], [-78, -20], [-48, -50], [0, -60], [48, -50], [78, -20], [74, 8], [0, 12]]), mix('moss', 'honey', 0.24), 4), flat(blob([[-58, -22], [-40, -42], [-14, -50], [-30, -32], [-48, -14]]), mix('moss', 'snow', 0.6), 0.8),
        ...[-24, 0, 24].flatMap((x, i): Art => [flat(disc(x, -34 - (i === 1 ? 5 : 0), 9, i + 1, 0.02), palette.snow), flat(disc(x + 1, -33 - (i === 1 ? 5 : 0), 4.4, i + 1, 0.02), palette.night)]),
        line('M-22 -14Q0 2 22 -14', palette.night, 5), flat(disc(-46, -14, 7, 2), pink, 0.8), flat(disc(46, -14, 7, 3), pink, 0.8),
      ]
  }
}

/** Popped in the air. Centred, about 60 across. */
export function popArt(id: TrackId, i: number): Art {
  const c = [palette.berry, palette.honey, mix('dusk', 'haze', 0.2), mix('moss', 'pine', 0.2)][i % 4] ?? palette.berry
  switch (id) {
    case 'farm':
      return [line('M0 30Q8 44 0 60', palette.snow, 2.6), paper('M-6 34L6 34L0 25Z', mix(c, 'plum', 0.2), 0), paper(blob([[0, -32], [23, -24], [27, -2], [14, 20], [0, 29], [-14, 20], [-27, -2], [-23, -24]]), c, 2), flat(blob([[-15, -10], [-12, -20], [-3, -24], [-6, -12]]), mix(c, 'snow', 0.65), 0.9)]
    case 'beach':
      return [flat(disc(0, 0, 29, 3, 0.012), mix('haze', 'snow', 0.5), 0.5), line(disc(0, 0, 28, 3, 0.012), palette.snow, 4, 0.95), line('M-17 -9Q-13 -19 -3 -21', palette.snow, 6), line('M10 19Q18 14 20 6', mix(c, 'snow', 0.3), 4, 0.8)]
    case 'cakes':
      return [paper(`${disc(0, 0, 30, 3, 0.02)}M11 0A11 11 0 1 0 -11 0A11 11 0 1 0 11 0Z`, mix('ginger', 'honey', 0.4), 2), line(disc(0, 0, 20, 5, 0.05), i % 2 ? mix(c, 'snow', 0.35) : c, 14), line('M-18 -10l5 4M-4 -22l6 1M16 -13l-2 6M20 6l-6 1M4 21l-5 -3M-17 10l5 -3', i % 2 ? palette.snow : palette.honey, 3.6)]
    case 'moon': // Little planets.
      return [light(0, 0, 60, 0.7), line('M-40 10Q-20 -4 0 -4', mix(c, 'snow', 0.55), 6), paper(disc(0, 0, 23, 3, 0.02), c, 1.6), flat(blob([[-20, -5], [0, -10], [20, -8], [21, -1], [0, -3], [-22, 2]]), mix(c, 'snow', 0.35)), line('M-40 10Q-30 20 0 12Q34 2 40 -10Q40 -16 24 -12', mix(c, 'snow', 0.55), 6)]
  }
}

export const pinwheelPost = (): Art => [paper(slab(-7, -150, 14, 158, 3), palette.snow, 2.4), line('M-5 -120L5 -132M-5 -86L5 -98M-5 -52L5 -64M-5 -18L5 -30', palette.berry, 7)]
/** Centred, so it can spin. */
export const pinwheelTop = (): Art => [
  ...[0, 90, 180, 270].flatMap((turn, i) => placed([paper('M0 0L0 -66Q34 -62 46 -34Q26 -10 0 0Z', [palette.berry, palette.honey, mix('dusk', 'haze', 0.2), mix('moss', 'pine', 0.2)][i] ?? palette.berry, 2), flat('M0 0L0 -34Q20 -30 30 -21Z', palette.snow, 0.35)], 0, 0, { turn })),
  paper(disc(0, 0, 9, 3), palette.snow, 1),
]

/** From its bottom left corner. The deck is a little wider than the road, seen from just above. */
export function rampArt(id: TrackId, long: number, high: number): Art {
  const deck = { farm: shade.woodLight, beach: mix(shade.woodLight, 'haze', 0.3), cakes: mix('honey', 'snow', 0.35), moon: palette.haze }[id]
  const side = mix(deck, 'plum', 0.4)
  const at = (t: number, off = 0) => `${(long * t).toFixed(1)} ${(-high * Math.pow(t, 1.35) + off).toFixed(1)}`
  const along = (off: number) => [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((t) => at(t, off))
  const top = `M${along(-46).join('L')}L${along(26).reverse().join('L')}Z`
  return [
    paper(`M${along(26).join('L')}L${long} 34L0 30Z`, side, 3),
    line([0.4, 0.62, 0.84].map((t) => `M${at(t, 30)}L${long * t} 32`).join(''), mix(side, 'plum', 0.35), 6),
    paper(top, deck, 2),
    line([0.2, 0.36, 0.52, 0.68].map((t) => `M${at(t, -40)}L${at(t + 0.1, -10)}L${at(t, 20)}`).join(''), palette.berry, 10),
    line(`M${at(0.985, -45)}L${at(0.985, 25)}`, palette.snow, 9),
  ]
}

/** Two posts and a curtain of sponges. */
export function washArt(): Art {
  const c = [palette.berry, palette.honey, mix('dusk', 'haze', 0.2), mix('moss', 'pine', 0.2)]
  return [
    paper(slab(-92, -262, 16, 270, 3), shade.woodLight, 3), paper(slab(76, -262, 16, 270, 4), shade.woodLight, 3), paper(slab(-108, -280, 216, 28, 5), mix('dusk', 'haze', 0.25), 3),
    ...[-56, -20, 18, 55].map((x, i) => paper(scallop(x, -292, 26, 15, 7, i + 2), palette.snow, 1)),
    ...[-54, -18, 18, 54].flatMap((x, i): Art => [line(`M${x} -254L${x} -150`, palette.snow, 5), paper(blob([[x - 17, -156], [x + 15, -158], [x + 18, -96], [x - 15, -92]]), c[i] ?? palette.berry, 2), flat(disc(x - 5, -138, 3.6, 2), mix(c[i] ?? palette.berry, 'plum', 0.35)), flat(disc(x + 6, -116, 4.4, 3), mix(c[i] ?? palette.berry, 'plum', 0.35))]),
  ]
}

/** Over the start and the finish. */
export function archArt(end: boolean): Art {
  const bar = end ? palette.berry : mix('pine', 'moss', 0.4)
  return [
    ...[-190, 190].flatMap((x): Art => [paper(slab(x - 11, -330, 22, 338, 3), palette.snow, 3), line([0, 1, 2, 3, 4].map((i) => `M${x - 9} ${-40 - i * 62}L${x + 9} ${-58 - i * 62}`).join(''), bar, 10), paper(disc(x, -344, 17, 4), palette.honey, 2)]),
    paper(cut([[-206, -322], [0, -344], [206, -322], [206, -238], [0, -258], [-206, -238]], 3, 0.004), bar, 4),
    // Two rows of squares for the finish, a big arrow for the start.
    ...(end
      ? Array.from({ length: 24 }, (_, i) => {
          const [col, r] = [Math.floor(i / 2), i % 2]
          const x = -186 + col * 31
          const y = -322 - (1 - Math.abs(x + 15) / 206) * 19 + 13 + ((col + r) % 2 ? 29 : 0)
          return r ? null : flat(slab(x, y, 30, 28, i + 1), palette.snow)
        }).filter((s) => s !== null)
      : [line('M-96 -288L-60 -288M-20 -290L16 -290M56 -288L92 -286', palette.snow, 14), line('M-66 -304L-50 -288L-66 -272M10 -306L26 -290L10 -274M86 -302L102 -287L86 -271', palette.snow, 12)]),
    ...Array.from({ length: 11 }, (_, i) => {
      const x = -170 + i * 34
      const y = -238 - (1 - Math.abs(x) / 206) * 19
      return paper(cut([[x - 14, y], [x + 14, y], [x, y + 27]], i + 1, 0.03), [palette.honey, mix('dusk', 'haze', 0.2), palette.snow, pink][i % 4] ?? palette.honey, 1.4)
    }),
  ]
}

/** Pieces that fly: straw, sand, crumbs and cheese. */
export function bitArt(id: TrackId, i: number): Art {
  switch (id) {
    case 'farm': return [line('M-15 -2L15 3', i % 2 ? mix('honey', 'ginger', 0.2) : mix('honey', 'snow', 0.4), 5)]
    case 'beach': return [flat(disc(0, 0, 5 + i * 2, i + 1, 0.12), i % 2 ? sand : mix(sand, 'snow', 0.4))]
    case 'cakes': return i % 2 ? [flat(scallop(0, 0, 13, 11, 6, i + 1), palette.snow)] : [flat(slab(-9, -9, 18, 17, i + 1, 0.06), mix('ginger', 'honey', 0.35))]
    case 'moon': return [flat(cut([[-10, 7], [0, -11], [12, 6]], i + 1, 0.1), i % 2 ? cheese : mix(cheese, 'ginger', 0.3))]
  }
}

const dot = (x: number, y: number, r = 5): Art => [flat(disc(x, y, r, 2, 0.02), palette.night), flat(disc(x - r * 0.3, y - r * 0.4, r * 0.32, 2), palette.snow)]
const glad = (x: number, y: number): Art => [line(`M${x - 7} ${y + 3}Q${x} ${y - 7} ${x + 7} ${y + 3}`, palette.night, 4)]

/** `up`: she has just come by, and they're delighted. They face the way she comes from. */
export function critterArt(who: Critter, up: boolean): Art {
  const see = (x: number, y: number, r = 5) => (up ? glad(x, y) : dot(x, y, r))
  switch (who) {
    case 'hen': {
      const body = cream
      return [
        line('M-6 -22L-10 2M10 -22L10 2', mix('ginger', 'honey', 0.3), 5),
        paper(blob([[34, -62], [52, -88], [64, -66], [48, -28], [10, -14], [-26, -24], [-36, -52], [-40, -86], [-24, -102], [-8, -92], [2, -62]]), body, 3),
        paper(blob([[-34, -100], [-34, -116], [-24, -108], [-18, -120], [-12, -106], [-4, -110], [-10, -94], [-24, -96]]), palette.berry, 1), paper(cut([[-40, -86], [-60, -78], [-38, -74]], 2, 0.04), mix('ginger', 'honey', 0.4), 1), flat(blob([[-38, -72], [-30, -72], [-31, -56], [-38, -58]]), palette.berry),
        paper(up ? blob([[0, -58], [26, -104], [46, -112], [44, -78], [24, -48]]) : blob([[-4, -56], [24, -60], [42, -48], [24, -34], [4, -38]]), mix(body, 'ginger', 0.24), 2), ...see(-25, -86, 4.6),
      ]
    }
    case 'cow':
      return [
        ...[-52, -28, 46, 68].map((x, i) => paper(slab(x - 8, -52, 17, 56, i + 1), i % 2 ? palette.snow : mix('snow', 'haze', 0.4), 1.4)), line('M84 -108Q108 -96 100 -52', palette.snow, 6), flat(disc(100, -46, 9, 3), shade.woodDark),
        paper(blob([[-72, -110], [-30, -124], [50, -124], [88, -112], [92, -66], [70, -42], [-50, -42], [-76, -64]]), palette.snow, 4),
        flat(blob([[0, -122], [44, -122], [52, -92], [22, -78], [-4, -94]]), mix('plum', 'night', 0.4)), flat(blob([[60, -84], [86, -92], [88, -62], [68, -50]]), mix('plum', 'night', 0.4)), flat(blob([[-40, -74], [-20, -78], [-16, -54], [-38, -48]]), mix('plum', 'night', 0.4)), paper(blob([[34, -46], [58, -46], [54, -30], [38, -30]]), pink, 1),
        ...placed([
          line('M-32 -34Q-42 -48 -34 -56M20 -36Q32 -46 26 -56', mix('honey', 'snow', 0.5), 7), paper(blob([[-30, -30], [-56, -32], [-50, -14], [-30, -16]]), mix('plum', 'night', 0.4), 1), paper(blob([[22, -30], [46, -34], [42, -16], [22, -16]]), palette.snow, 1),
          paper(blob([[-34, -30], [-6, -42], [24, -32], [28, 0], [20, 30], [-28, 30], [-36, 2]]), palette.snow, 3), flat(blob([[4, -40], [24, -32], [27, -4], [10, -8]]), mix('plum', 'night', 0.4)), paper(blob([[-38, 14], [-4, 4], [30, 14], [28, 36], [-4, 44], [-36, 36]]), pink, 1.4),
          flat(disc(-16, 22, 4, 1), mix('berry', 'plum', 0.5)), flat(disc(10, 22, 4, 2), mix('berry', 'plum', 0.5)), ...see(-18, -8, 5.5), ...(up ? glad(14, -8) : [flat(disc(14, -8, 7.4, 2), palette.snow), ...dot(14, -8, 5.5)]), ...(up ? [flat('M-14 32Q-4 36 8 32Q6 46 -3 46Q-12 46 -14 32Z', mix('berry', 'plum', 0.5))] : []),
          ...placed([line('M0 0L18 14', mix('pine', 'moss', 0.4), 4), paper(scallop(22, 18, 10, 10, 6, 3), palette.honey, 1)], 24, 32),
        ], -84, up ? -130 : -112),
      ]
    case 'pig':
      return [
        ...[-32, -10, 26, 44].map((x, i) => paper(slab(x - 7, -28, 15, 32, i + 1), mix(pink, 'plum', 0.14), 1)), line('M62 -62Q80 -76 74 -56Q66 -46 82 -46', pink, 5),
        paper(blob([[-50, -78], [10, -92], [56, -78], [66, -48], [44, -20], [-34, -18], [-60, -44]]), pink, 3), paper(blob([[-70, -92], [-38, -104], [-8, -90], [-4, -58], [-26, -40], [-58, -44], [-74, -64]]), mix(pink, 'snow', 0.18), 3),
        paper('M-58 -94Q-72 -112 -64 -120Q-46 -112 -40 -98Z', mix(pink, 'plum', 0.14), 1), paper('M-24 -98Q-18 -118 -6 -118Q-4 -100 -10 -88Z', mix(pink, 'plum', 0.14), 1), paper(blob([[-76, -72], [-50, -76], [-44, -60], [-54, -50], [-76, -54]]), mix(pink, 'berry', 0.28), 1.4),
        flat(disc(-66, -63, 3.6, 1), mix('berry', 'plum', 0.6)), flat(disc(-55, -63, 3.6, 2), mix('berry', 'plum', 0.6)), ...see(-56, -84), ...see(-28, -82), line('M-46 -48Q-36 -42 -28 -52', mix('berry', 'plum', 0.6), 3.4),
        ...[[18, -58, 13], [40, -40, 9], [2, -34, 8]].map(([x = 0, y = 0, r = 9], i) => flat(scallop(x, y, r, r * 0.8, 6, i + 1), mix('ginger', 'plum', 0.6), 0.9)),
      ]
    case 'crab': {
      const c = mix('berry', 'honey', 0.26)
      const lift = up ? -36 : 0
      return [
        line('M-34 -20L-54 2M-24 -14L-36 6M34 -20L54 2M24 -14L36 6', c, 7), line(`M-40 -36Q-66 -46 -62 ${-66 + lift}M40 -36Q66 -46 62 ${-66 + lift}`, c, 9),
        ...[-1, 1].flatMap((s) => placed([paper('M0 0Q-24 -4 -22 -28Q-8 -34 -2 -20Q6 -36 20 -26Q20 -4 0 0Z', c, 2)], s * 62, -62 + lift, { scaleX: s, scaleY: 1 })), line('M-13 -50L-15 -70M13 -50L15 -70', c, 6),
        paper(blob([[-48, -30], [-34, -52], [0, -60], [34, -52], [48, -30], [28, -10], [-28, -10]]), c, 3), flat(disc(-15, -76, 9.4, 2), palette.snow), flat(disc(15, -76, 9.4, 3), palette.snow), ...dot(-16, -76), ...dot(14, -76),
        up ? flat('M-14 -34Q0 -30 14 -34Q10 -18 0 -18Q-10 -18 -14 -34Z', mix('berry', 'plum', 0.6)) : line('M-12 -32Q0 -22 12 -32', mix('berry', 'plum', 0.6), 4),
      ]
    }
    case 'seal': {
      const c = mix('dusk', 'haze', 0.3)
      return [
        paper(blob([[44, -22], [90, -32], [104, -48], [110, -24], [102, -2], [70, 0]]), mix(c, 'plum', 0.16), 2), paper(blob([[-42, -86], [-20, -70], [20, -46], [72, -26], [74, 0], [-6, 6], [-46, 2], [-56, -34]]), c, 3), flat(blob([[-46, -60], [-28, -52], [-20, -8], [-42, -2], [-52, -30]]), mix(c, 'snow', 0.5)),
        paper(blob([[-70, -98], [-48, -118], [-20, -112], [-10, -88], [-26, -66], [-56, -68]]), c, 2.4), paper(up ? blob([[-16, -36], [8, -84], [24, -86], [14, -40], [-2, -22]]) : blob([[-20, -34], [4, -30], [12, 2], [-10, 6], [-24, -10]]), mix(c, 'plum', 0.16), 2),
        flat(blob([[-74, -90], [-58, -96], [-46, -86], [-54, -74], [-70, -76]]), mix(c, 'snow', 0.55)), flat(disc(-70, -92, 5.5, 2), palette.night), ...see(-44, -98, 5.6), line('M-52 -80L-34 -76M-54 -76L-38 -70', palette.snow, 2),
        ...placed([paper(disc(0, 0, 25, 3, 0.012), palette.snow, 2), flat('M0 0L-9 -23A25 25 0 0 1 14 -20Z', palette.berry), flat('M0 0L24 -5A25 25 0 0 1 14 20Z', palette.honey), flat('M0 0L-4 25A25 25 0 0 1 -23 9Z', palette.dusk)], -62, up ? -196 : -134),
      ]
    }
    case 'mouse': {
      const c = mix('haze', 'plum', 0.2)
      return [
        line('M26 -10Q64 -4 60 -34', mix(c, 'berry', 0.3), 5), paper(blob([[-24, -56], [16, -58], [34, -24], [26, 2], [-26, 2], [-34, -22]]), c, 2.6), flat(blob([[-22, -48], [6, -46], [10, -8], [-18, -4], [-28, -22]]), palette.snow),
        paper(disc(-28, -96, 16, 2, 0.04), c, 1.6), paper(disc(18, -98, 17, 3, 0.04), c, 1.6), flat(disc(-28, -95, 9.5, 2), pink), flat(disc(18, -97, 10, 3), pink), paper(blob([[-46, -66], [-28, -92], [6, -94], [24, -74], [14, -52], [-18, -46]]), c, 2.4),
        flat(disc(-47, -65, 5.6, 2), mix('berry', 'plum', 0.2)), ...see(-26, -74), ...see(-2, -74), line('M-38 -58Q-30 -52 -24 -58', palette.night, 3),
        paper(blob([[-26, -92], [-34, -114], [-16, -124], [0, -130], [16, -124], [26, -110], [14, -94], [-6, -98]]), palette.snow, 2), line(up ? 'M-28 -40L-52 -72M26 -40L46 -72' : 'M-28 -40L-46 -24M26 -40L38 -20', c, 8), ...(up ? placed([line('M0 0L-6 -34', shade.wood, 6), paper(blob([[-16, -34], [-6, -56], [6, -38], [-2, -28]]), palette.snow, 1)], -52, -72) : []),
      ]
    }
    case 'bee': {
      const y = up ? -30 : 0
      return placed([
        paper(blob([[2, -112], [-6, -150], [16, -164], [30, -146], [18, -112]]), mix('haze', 'snow', 0.55), 1.4), paper(blob([[16, -110], [30, -144], [52, -142], [50, -122], [30, -104]]), mix('haze', 'snow', 0.35), 1.4), paper(cut([[46, -90], [70, -84], [46, -76]], 2, 0.05), palette.night, 0),
        paper(blob([[-40, -84], [-26, -110], [6, -116], [38, -106], [52, -84], [36, -60], [2, -54], [-28, -60]]), palette.honey, 3), flat('M-4 -115Q8 -86 -2 -55L14 -55Q24 -86 12 -116Z', mix('night', 'plum', 0.4)), flat('M28 -110Q38 -86 28 -57L40 -64Q50 -86 40 -104Z', mix('night', 'plum', 0.4)),
        line('M-30 -106Q-40 -126 -50 -124M-20 -112Q-24 -132 -34 -134', mix('night', 'plum', 0.4), 3.6), ...see(-24, -86, 5.4), line('M-32 -70Q-24 -64 -16 -70', palette.night, 3), flat(disc(-10, -74, 5.4, 2), pink),
      ], 0, y)
    }
    case 'moonling': {
      const c = mix('moss', 'honey', 0.34)
      return [
        line('M-14 -92Q-18 -118 -30 -122M12 -92Q16 -118 28 -122', c, 5), flat(disc(-32, -124, 7.4, 2), palette.honey), flat(disc(30, -124, 7.4, 3), palette.honey), line(up ? 'M-30 -52Q-56 -66 -56 -92M30 -52Q56 -66 56 -92' : 'M-30 -48Q-52 -40 -50 -18M30 -48Q52 -40 50 -18', c, 10), line('M-14 -12L-18 2M14 -12L18 2', c, 11),
        paper(blob([[-34, -66], [-20, -94], [20, -94], [34, -66], [36, -26], [18, -6], [-18, -6], [-36, -26]]), c, 3), flat(blob([[-20, -34], [0, -40], [20, -34], [16, -14], [-16, -14]]), mix(c, 'snow', 0.45)), flat(disc(-1, -68, 18, 3, 0.02), palette.snow), ...(up ? glad(-2, -67) : dot(-5, -67, 8.4)), up ? flat('M-12 -46Q0 -43 12 -46Q8 -32 0 -32Q-8 -32 -12 -46Z', mix('plum', 'night', 0.3)) : line('M-9 -44Q0 -37 9 -44', mix('plum', 'night', 0.3), 4),
      ]
    }
    case 'moonpup': {
      const c = mix(mix('plum', 'haze', 0.4), 'snow', 0.08)
      return [
        line(up ? 'M40 -44Q66 -66 58 -88' : 'M40 -44Q68 -46 72 -66', c, 10), ...[-30, -10, 20, 36].map((x, i) => paper(slab(x - 7, -28, 14, 32, i + 1), mix(c, 'night', 0.14), 1)), paper(blob([[-40, -58], [10, -64], [46, -56], [50, -30], [30, -18], [-34, -18], [-46, -36]]), c, 3), flat(disc(18, -48, 8, 2), mix(c, 'snow', 0.35)), flat(disc(36, -36, 5.6, 3), mix(c, 'snow', 0.35)),
        // In a glass helmet.
        paper(blob([[-68, -84], [-46, -102], [-16, -94], [-10, -66], [-28, -48], [-62, -54]]), c, 2), paper(blob([[-22, -96], [-2, -90], [4, -62], [-14, -62]]), mix(c, 'night', 0.24), 1.4), flat(blob([[-72, -76], [-54, -80], [-44, -66], [-56, -54], [-70, -58]]), mix(c, 'snow', 0.5)), flat(disc(-70, -76, 6, 2), palette.night), ...see(-40, -82), line('M-62 -60Q-52 -56 -46 -64', palette.night, 3),
        flat(disc(-38, -76, 45, 3, 0.012), palette.snow, 0.2), line(disc(-38, -76, 45, 3, 0.012), palette.snow, 4, 0.9), line('M-66 -92Q-58 -108 -42 -110', palette.snow, 6, 0.9),
      ]
    }
  }
}

/** The robin who starts the race, and a flag: 0 up and waiting, 1 swept down. */
export const flagArt = (): Art => [line('M0 0L0 -112', shade.wood, 7), paper('M4 -112Q34 -126 58 -112Q80 -102 100 -112L98 -58Q78 -48 56 -58Q34 -70 4 -58Z', mix('pine', 'moss', 0.45), 2), line('M34 -90L62 -88M52 -100L64 -88L52 -76', palette.snow, 7)]

export function pipArt(happy: boolean): Art {
  return placed([
    flat(PIP.FOOT, PIP.brownDark), ...placed([flat(PIP.FOOT, PIP.brownDark)], 30, 0), paper(PIP.TAIL, PIP.brownDark, 2), paper(PIP.BODY, PIP.brown, 3), flat(PIP.BELLY, palette.snow), flat(PIP.COLLAR, mix('haze', 'snow', 0.15)), paper(PIP.BREAST, PIP.breast, 1),
    paper(cut([[70, -127], [103, -112], [70, -101]], 2, 0.05), mix('honey', 'plum', 0.3), 1),
    ...(happy ? [line('M30 -114Q41 -130 52 -114', palette.night, 6)] : dot(41, -118, 10)),
    ...placed([paper(PIP.WING, PIP.brownDark, 2), flat(PIP.FEATHERS, mix(PIP.brownDark, shade.shadow, 0.18))], 0, 0, happy ? { turn: 24 } : {}),
  ], 0, 0, { scale: 0.62 })
}
