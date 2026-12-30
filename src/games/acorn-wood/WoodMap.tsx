import { memo, useEffect } from 'react'
import { blob, disc, ridge, scallop, type XY } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo } from '../../art/scenery.tsx'
import { BoatMark, CornerButton, SoundButton } from '../../core/frame.tsx'
import { HintHand, playSound, Tap, useGoHome, useHint, useStore, useTimeIsUp } from '../../core/index.ts'
import { Stage } from '../../core/stage.tsx'
import { chick, frog, mole, pigeon, snail } from './art/creatures.ts'
import { hazelStanding } from './art/hazel.ts'
import { MOODS } from './art/moods.ts'
import { PaperArt } from '../../art/PaperArt.tsx'
import { flat, line, paper, placed, type Art } from '../../art/sheets.ts'
import { acorn, bush, fern, goldenAcorn, nest, pile, planted, tree } from './art/wood.ts'
import { PATH_IDS, savedWood, type PathId, type Saved } from './saved.ts'
import { sound } from './sound.ts'

const c = MOODS.meadow
const TITLES: Record<PathId, string> = { meadow: 'The meadow', treetops: 'The treetops', stream: 'The stream' }

/** Where each path is on the map: the middle of its picture, its three golden acorns, and where her trees grow. */
const PLACES: Record<PathId, { x: number; y: number; golden: readonly [number, number]; trees: readonly XY[]; stand: XY }> = {
  meadow: { x: 330, y: 560, golden: [330, 716], trees: [[96, 640], [30, 760], [170, 800]], stand: [500, 690] },
  treetops: { x: 800, y: 330, golden: [800, 560], trees: [[1010, 540], [590, 540], [1096, 470]], stand: [676, 590] },
  stream: { x: 1270, y: 560, golden: [1270, 716], trees: [[1506, 640], [1572, 770], [1436, 800]], stand: [1096, 700] },
}
const START: XY = [800, 800]

const WIDE = [-1500, -900, -300, 200, 700, 1200, 1700, 2300, 3100]
const hill = (y: number, swing: number, seed: number) => ridge(WIDE.map((x, i): XY => [x, y + Math.sin(i * 1.7 + seed) * swing]), 2700)

const GRASS = mix(c.turfLight, 'snow', 0.12)
const TRAIL = mix('honey', 'snow', 0.5)
const trailTo = (id: PathId) => {
  const [x, y] = PLACES[id].golden
  return id === 'treetops' ? `M${START[0]} ${START[1]}Q760 700 ${x} ${y + 60}` : `M${START[0]} ${START[1]}Q${(START[0] + x) / 2 + (x < 800 ? 60 : -60)} 880 ${x + (x < 800 ? 90 : -90)} ${y + 60}`
}

/** A sunny hill, a slide of leaves and a snail. */
const meadowPicture: Art = [
  paper(blob([[-210, 110], [-190, 20], [-110, -70], [-20, -96], [80, -40], [170, 60], [214, 112], [0, 134]]), c.turf, 5),
  paper(blob([[-200, 92], [-180, 14], [-108, -76], [-20, -104], [60, -62], [30, -30], [-40, -20], [-110, 40]]), c.turfLight, 1),
  line('M34 -70Q100 -10 176 78', mix('honey', 'ginger', 0.4), 40),
  line('M34 -78Q100 -20 176 66', mix('honey', 'ginger', 0.1), 18),
  ...placed(tree(2, c.close, 3), -104, -50, { scale: 0.42 }),
  ...placed(snail(), -74, 84, { scale: 0.8, scaleX: -0.8 }),
  ...placed(pile(true), 160, 104, { scale: 0.46 }),
]
/** High boughs, a nest and the pigeon. */
const treetopsPicture: Art = [
  paper(blob([[-46, 196], [-34, 60], [-30, -80], [26, -80], [34, 60], [52, 196], [0, 206]]), MOODS.treetops.bark, 4),
  line('M-10 60Q-90 40 -176 48M10 -10Q90 -30 180 -14', MOODS.treetops.bark, 26),
  line('M-20 46Q-90 30 -172 36M20 -26Q90 -44 176 -28', c.turfLight, 9),
  paper(scallop(-120, -96, 128, 78, 13, 3), MOODS.treetops.close.leaf[0], 4),
  paper(scallop(124, -120, 128, 82, 13, 5), MOODS.treetops.close.leaf[0], 4),
  paper(scallop(0, -166, 158, 92, 15, 7), MOODS.treetops.close.leaf[1], 5),
  paper(scallop(-56, -204, 76, 40, 9, 9), MOODS.treetops.close.leaf[2], 2),
  ...placed(nest(), -122, 18, { scale: 0.62 }),
  ...placed(chick(), -128, 12, { scale: 0.62 }),
  ...placed(pigeon(0), 110, -34, { scale: 0.62, scaleX: -0.62 }),
]
/** Lily pads, a frog and Mole's front door. */
const streamPicture: Art = [
  paper(blob([[-206, 110], [-196, 10], [-140, -76], [-40, -100], [50, -74], [80, 10], [90, 110]]), MOODS.stream.turf, 5),
  paper(blob([[-196, 40], [-188, 2], [-136, -84], [-40, -108], [44, -84], [66, -30], [10, -46], [-60, -40], [-130, -20]]), c.turfLight, 1),
  paper('M-106 112L-106 34Q-106 -22 -52 -22Q2 -22 2 34L2 112Z', mix(shade.woodDark, 'night', 0.25), 2),
  flat('M-92 112L-92 38Q-92 -8 -52 -8Q-12 -8 -12 38L-12 112Z', MOODS.stream.hollow),
  ...placed(mole(), -52, 108, { scale: 0.62 }),
  paper(blob([[-20, 112], [40, 84], [130, 78], [210, 92], [222, 124], [100, 140], [0, 134]]), mix('dusk', 'haze', 0.35), 1),
  line('M40 104q14 -8 28 0M150 98q14 -8 28 0M96 126q14 -8 28 0', palette.snow, 4),
  paper(blob([[70, 104], [104, 94], [146, 98], [142, 112], [100, 116]]), mix('moss', 'pine', 0.2), 1),
  ...placed(frog(), 106, 104, { scale: 0.66 }),
  ...placed(tree(3, MOODS.stream.close, 3), 172, 84, { scale: 0.36 }),
]
const PICTURES: Record<PathId, Art> = { meadow: meadowPicture, treetops: treetopsPicture, stream: streamPicture }

const Land = memo(function Land() {
  const far: Art = [
    ...[-1100, -700, -380, -130, 70, 230, 400, 1190, 1380, 1560, 1790, 2060, 2400].flatMap((x, i) => placed(tree(i % 4, c.far, i + 3), x, 402 + Math.sin(i * 2) * 24, { scale: 0.42 + (i % 3) * 0.06 })),
  ]
  const near: Art = [
    ...placed(tree(0, c.middle, 4), -170, 690, { scale: 0.8 }),
    ...placed(tree(1, c.middle, 6), 1770, 690, { scale: 0.86 }),
    ...placed(tree(2, c.near, 5), 560, 470, { scale: 0.42 }),
    ...placed(tree(3, c.near, 7), 1064, 452, { scale: 0.4 }),
    ...placed(bush(c.near, 3), 604, 520, { scale: 0.6 }),
    ...placed(bush(c.near, 8), 1010, 508, { scale: 0.6 }),
  ]
  const front: Art = [
    ...[40, 300, 1330, 1560, -300, 1960].flatMap((x, i) => placed(fern(mix(c.turf, 'pine', 0.2), i + 2), x, 1010 + (i % 2) * 40, { scale: 1.3 })),
    ...[-240, 1840].flatMap((x, i) => placed(bush(c.close, i + 5), x, 1060, { scale: 1.3 })),
  ]
  return (
    <g>
      <rect x={-1400} y={-1500} width={4400} height={4000} fill={c.sky[0]} />
      {[-140, 20, 150, 260].map((y, i) => <path key={y} d={hill(y, 16, i)} fill={c.sky[i + 1]} />)}
      <Halo x={1180} y={110} r={360} strength={1.1} />
      <path d={disc(1180, 110, 52, 3, 0.01)} fill={c.sun} />
      <Paper d={hill(392, 26, 2)} fill={c.hills[0]} lift={5} />
      <PaperArt art={far} />
      <Paper d={hill(470, 24, 4)} fill={mix(c.hills[1], c.turfLight, 0.35)} lift={5} />
      <PaperArt art={near} />
      <Paper d={hill(600, 26, 1)} fill={GRASS} lift={6} />
      {PATH_IDS.map((id) => (
        <g key={id} fill="none" strokeLinecap="round">
          <path d={trailTo(id)} stroke={mix(TRAIL, 'ginger', 0.3)} strokeWidth={46} transform="translate(3 5)" />
          <path d={trailTo(id)} stroke={TRAIL} strokeWidth={42} />
        </g>
      ))}
      <Paper d={hill(985, 18, 5)} fill={c.turf} lift={6} />
      <Paper d={hill(1130, 20, 2)} fill={mix(c.turf, 'pine', 0.35)} lift={6} />
      <Paper d={hill(1330, 26, 3)} fill={mix(c.turf, 'pine', 0.65)} lift={6} />
      <PaperArt art={front} />
    </g>
  )
})

const HERO = hazelStanding()
const TREE = planted(2)
const GOLD = goldenAcorn()
const HIDDEN = acorn()

/** Three pictures of golden acorns: a pale shape until each is found. */
function Golden({ found }: { found: readonly boolean[] }) {
  return (
    <g>
      <Paper d={blob([[-116, -6], [-104, -40], [0, -46], [104, -40], [116, -4], [100, 38], [0, 44], [-104, 38]])} fill={palette.snow} lift={3} />
      {found.map((had, i) => (
        <g key={i} transform={`translate(${(i - 1) * 68} 0)`} data-golden={had ? 'found' : 'hidden'}>
          {had ? (
            <PaperArt art={placed(GOLD, 0, 0, { scale: 0.86 })} />
          ) : (
            <g opacity={0.24}>
              {HIDDEN.map((sheet, k) => sheet.line === 0 && <path key={k} d={sheet.d} fill={palette.dusk} transform="translate(0 2) scale(1.34)" />)}
            </g>
          )}
        </g>
      ))}
    </g>
  )
}

/** Where Hazel waits: by the walk she left half way, or at her own front door. */
const waiting = (saved: Saved): XY => (saved.walk ? PLACES[saved.walk.path].stand : START)

export function WoodMap({ onChoose }: { onChoose(id: PathId): void }) {
  const saved = useStore(savedWood)
  const leave = useGoHome()
  // The map is a place to choose, so once playtime is up it goes to sleep with everywhere else. A path never does.
  const timeUp = useTimeIsUp()
  useEffect(() => {
    if (timeUp) leave()
  }, [timeUp, leave])
  const [hx, hy] = waiting(saved)
  const suggested = saved.walk?.path ?? PATH_IDS.find((id) => !saved.trees[id]) ?? 'meadow'
  const hint = useHint('choose')
  return (
    <>
      <Stage backdrop={<Land />}>
        {PATH_IDS.map((id) => {
          const { x, y, golden, trees } = PLACES[id]
          return (
            <g key={id} data-place={id} data-trees={saved.trees[id]}>
              {trees.slice(0, saved.trees[id]).map(([tx, ty], i) => (
                <g key={i} className="arrive">
                  <PaperArt art={placed(TREE, tx, ty, { scale: 0.44 })} />
                </g>
              ))}
              <Tap
                label={TITLES[id]}
                hit={{ x: x - 210, y: y - 210, width: 420, height: golden[1] - y + 260 }}
                onTap={() => {
                  sound('jump', 0, 0)
                  if (!timeUp) onChoose(id)
                }}
              >
                <g className="fade" style={{ opacity: hint.phase === 'glow' && suggested === id ? 1 : 0 }}>
                  <Halo x={x} y={y} r={300} strength={2} />
                </g>
                <g transform={`translate(${x} ${y})`}>
                  <PaperArt art={PICTURES[id]} />
                </g>
                <g transform={`translate(${golden[0]} ${golden[1]})`}>
                  <Golden found={saved.golden[id]} />
                </g>
              </Tap>
            </g>
          )
        })}
        <g transform={`translate(${hx} ${hy})`} pointerEvents="none">
          <PaperArt art={placed(HERO, 0, 0, { scale: 1.15 })} />
        </g>
        <HintHand hint={hint} from={{ x: PLACES[suggested].x + 20, y: PLACES[suggested].y + 20 }} />
      </Stage>
      <CornerButton side="left" label="All the worlds" onPress={() => { playSound('page'); leave() }}>
        <Paper d={disc(0, 0, 41, 4, 0.02)} fill={palette.snow} lift={2} />
        <g transform="translate(0 2) scale(0.56)">
          <BoatMark />
        </g>
      </CornerButton>
      <SoundButton />
    </>
  )
}
