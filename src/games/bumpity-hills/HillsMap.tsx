import { memo, useEffect, useRef, useState } from 'react'
import { blob, disc, ridge, scallop, type XY } from '../../art/cut.ts'
import { mix, palette, shade } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { PaperArt } from '../../art/PaperArt.tsx'
import { Halo } from '../../art/scenery.tsx'
import { flat, light, line, paper, placed, type Art } from '../../art/sheets.ts'
import { BoatMark, CornerButton, SoundButton } from '../../core/frame.tsx'
import { HintHand, playNote, playSound, Tap, useGoHome, useHint, useStore, useTimeIsUp, type Point } from '../../core/index.ts'
import { prefersReducedMotion } from '../../core/motion.ts'
import { Stage } from '../../core/stage.tsx'
import { CAR_KINDS, PAINTS, parkedArt, type CarKind } from './art/cars.ts'
import { besides, bigCake, haystack, hut, lighthouse, moonRocket, PLACES, windmill } from './art/places.ts'
import { critterArt } from './art/props.ts'
import { PhotoCard } from './PhotoCard.tsx'
import { savedHills, touchCar } from './saved.ts'
import { TRACK_IDS, type TrackId } from './sim/track.ts'

const TITLES: Record<TrackId, string> = { farm: 'The farm race', beach: 'The beach race', cakes: 'The cake race', moon: 'The moon race' }
const CAR_TITLES: Record<CarKind, string> = { roadster: 'Racing car', strawberry: 'Strawberry car', teacup: 'Teacup car', boot: 'Boot car', ladybird: 'Ladybird car', rocket: 'Rocket car' }

/** The middle of each picture, and of the photo pinned under it. */
const SPOTS: Record<TrackId, XY> = { farm: [250, 370], beach: [617, 330], cakes: [983, 330], moon: [1350, 370] }
const CAR_Y = 878
const carX = (i: number) => 285 + i * 206

/** A window on to each place, cut like a cloud. Everything stays well inside the edge. */
const PICTURES: Record<TrackId, Art> = {
  farm: [
    ...placed(windmill(mix('snow', 'honey', 0.2), shade.woodDark, palette.snow), -92, 54, { scale: 0.62 }),
    ...placed(haystack(2), 104, 56, { scale: 0.6 }),
    ...placed(critterArt('cow', true), 26, 84, { scale: 0.72 }),
  ],
  beach: [
    flat('M-164 0Q0 -8 164 0L160 70L-160 70Z', mix('dusk', 'moss', 0.24)),
    ...placed(lighthouse(palette.berry, palette.snow), 100, 48, { scale: 0.5 }),
    ...placed(hut(palette.dusk, 1), -102, 72, { scale: 0.74 }),
    ...placed(hut(mix('honey', 'ginger', 0.2), 2), -12, 72, { scale: 0.74 }),
    ...placed(critterArt('crab', true), 86, 88, { scale: 0.7 }),
  ],
  cakes: [
    ...placed(bigCake([[110, 84], [76, 70], [44, 56]], mix('ginger', 'honey', 0.45), palette.snow, palette.dusk, 2), 0, 66, { scale: 0.76 }),
    ...placed(besides('cakes').back[0] ?? [], -118, 74, { scale: 0.58 }),
    ...placed(besides('cakes').back[3] ?? [], 122, 74, { scale: 0.5 }),
    ...placed(critterArt('mouse', true), 66, 92, { scale: 0.66 }),
  ],
  moon: [
    ...[[-120, -76], [-60, -112], [24, -124], [-14, -60], [132, -50], [-134, -20]].map(([x = 0, y = 0], i) => flat(disc(x, y, 3 + (i % 3), 3), i % 2 ? palette.honey : palette.snow)),
    light(92, -74, 90, 0.8), paper(disc(92, -74, 36, 3, 0.01), mix('dusk', 'haze', 0.3), 2), flat(blob([[66, -88], [84, -104], [98, -92], [86, -70], [72, -66]]), palette.moss), flat(blob([[96, -62], [116, -72], [118, -52], [102, -46]]), mix('moss', 'honey', 0.3)),
    ...placed(moonRocket(palette.berry, palette.snow), -88, 66, { scale: 0.56, turn: -4 }),
    ...placed(critterArt('moonling', true), 40, 86, { scale: 0.82 }),
  ],
}
const WINDOW = blob([[-168, 40], [-172, -50], [-126, -122], [-30, -146], [60, -146], [140, -112], [174, -40], [166, 50], [128, 112], [20, 126], [-100, 120]])
const vignette = (id: TrackId): Art => {
  const c = PLACES[id]
  return [
    ...placed([paper(WINDOW, palette.snow, 6)], 0, 0, { scale: 1.08 }),
    flat(WINDOW, c.sky[2] ?? palette.haze),
    ...PICTURES[id].slice(0, id === 'beach' ? 1 : 0),
    flat('M-169 34Q-60 6 40 26Q110 38 170 14L166 50C160 80 146 100 128 112C96 122 60 126 20 126C-20 126 -70 124 -100 120C-140 108 -162 76 -169 34Z', c.verge),
    flat('M-150 86Q0 66 152 86Q142 104 128 112Q74 126 20 126Q-50 126 -100 120Q-138 110 -150 86Z', c.road),
    line('M-96 104L-62 101M-24 99L12 99M50 101L86 104', c.dash, 7),
    ...PICTURES[id].slice(id === 'beach' ? 1 : 0),
  ]
}
const WINDOWS = Object.fromEntries(TRACK_IDS.map((id) => [id, vignette(id)])) as Record<TrackId, Art>

const farm = PLACES.farm
const WIDE = [-1500, -900, -300, 200, 700, 1200, 1700, 2300, 3100]
const hill = (y: number, swing: number, seed: number) => ridge(WIDE.map((x, i): XY => [x, y + Math.sin(i * 1.7 + seed) * swing]), 2700)

const Land = memo(function Land() {
  const trees = besides('farm').back
  const some = (list: readonly (readonly [number, number, number, number])[]) => list.flatMap(([i, x, y, scale]) => placed(trees[i] ?? [], x, y, { scale }))
  return (
    <g>
      <rect x={-1400} y={-1500} width={4400} height={4000} fill={farm.sky[0]} />
      {[-160, 0, 120, 230].map((y, i) => <path key={y} d={hill(y, 15, i)} fill={farm.sky[i + 1]} />)}
      <Halo x={800} y={70} r={360} strength={1.1} />
      <Paper d={hill(400, 40, 2)} fill={mix(farm.underFar, 'snow', 0.18)} lift={5} />
      <PaperArt art={some([[1, -190, 470, 0.7], [5, 60, 440, 0.6], [1, 432, 420, 0.5], [6, 800, 400, 0.56], [5, 1168, 420, 0.6], [1, 1560, 430, 0.62], [6, 1790, 470, 0.8]])} />
      <Paper d={hill(520, 30, 4)} fill={farm.underFar} lift={5} />
      <Paper d={hill(640, 24, 1)} fill={farm.vergeLight} lift={6} />
      <PaperArt art={some([[2, -120, 730, 0.8], [2, 1730, 730, 0.8]])} />
      <Paper d="M-1400 770Q0 744 800 750Q1600 744 3000 770L3000 930Q1600 904 800 912Q0 904 -1400 930Z" fill={farm.edge} lift={3} />
      <path d="M-1400 780Q0 754 800 760Q1600 754 3000 780L3000 920Q1600 894 800 902Q0 894 -1400 920Z" fill={farm.road} />
      <Paper d={hill(980, 14, 5)} fill={farm.bank} lift={6} />
      <Paper d={hill(1130, 20, 2)} fill={farm.deep} lift={6} />
      <Paper d={hill(1330, 26, 3)} fill={mix(farm.deep, 'pine', 0.6)} lift={6} />
      <PaperArt art={besides('farm').front.flatMap((art, i) => [...placed(art, 110 + i * 330, 1060 + (i % 2) * 24, { scale: 1.2 }), ...placed(art, -330 + i * 560, 1240, { scale: 1.4 })])} />
    </g>
  )
})

const PETALS = [palette.berry, palette.snow, palette.honey, mix('dusk', 'haze', 0.3)] as const
/** The most flowers at once. The oldest makes way. */
const MOST = 12

/** Springs up where she touches the grass. */
function Flower({ at, i }: { at: Point; i: number }) {
  const stem = useRef<SVGGElement>(null)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const grow = stem.current?.animate([{ transform: 'scale(0.1)' }, { transform: 'scale(1.18)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' })
    return () => grow?.cancel()
  }, [])
  return (
    <g transform={`translate(${at.x} ${at.y})`} pointerEvents="none" data-flower="">
      <g ref={stem}>
        <path d="M0 4Q-6 -24 0 -50" fill="none" stroke={mix('pine', 'moss', 0.3)} strokeWidth={6} strokeLinecap="round" />
        <Paper d={scallop(0, -58, 24, 23, 7, i + 1)} fill={PETALS[i % 4] ?? palette.berry} lift={1.4} />
        <circle cy={-58} r={8} fill={i % 4 === 2 ? shade.woodDark : palette.honey} />
      </g>
    </g>
  )
}

function ParkedCar({ kind, paint, mine }: { kind: CarKind; paint: number; mine: boolean }) {
  const body = useRef<SVGGElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!mine || prefersReducedMotion()) return
    const hop = body.current?.animate(
      [{ transform: 'translate(0px, 0px)', easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: 'translate(0px, -34px)', easing: 'cubic-bezier(.6,0,.8,.3)' }, { transform: 'translate(0px, 0px)' }],
      { duration: 440 },
    )
    return () => hop?.cancel()
  }, [mine, paint])
  return (
    <g ref={body}>
      <PaperArt art={parkedArt(kind, PAINTS[paint] ?? palette.berry, mine ? 'drive' : undefined)} />
    </g>
  )
}

export function HillsMap({ onChoose }: { onChoose(id: TrackId): void }) {
  const saved = useStore(savedHills)
  const leave = useGoHome()
  // The map is a place to choose, so once playtime is up it goes to sleep with everywhere else. A race never does.
  const timeUp = useTimeIsUp()
  useEffect(() => {
    if (timeUp) leave()
  }, [timeUp, leave])
  const [flowers, setFlowers] = useState<(Point & { id: number })[]>([])
  const suggested = TRACK_IDS.find((id) => !saved.photos[id]) ?? 'farm'
  const hint = useHint('choose')
  return (
    <>
      <Stage backdrop={<Land />}>
        <Tap
          label="Grass"
          hit={{ x: -1400, y: 500, width: 4400, height: 2200 }}
          onTap={(at) => {
            setFlowers((was) => [...was.slice(1 - MOST), { ...at, id: (was[was.length - 1]?.id ?? 0) + 1 }])
            playNote([72, 74, 76, 79, 81][Math.abs(Math.round(at.x / 90)) % 5] ?? 72)
          }}
        >
          <g />
        </Tap>
        {flowers.map((flower) => <Flower key={flower.id} at={flower} i={flower.id} />)}
        {TRACK_IDS.map((id) => {
          const [x, y] = SPOTS[id]
          const photo = saved.photos[id]
          return (
            <Tap
              key={id}
              label={TITLES[id]}
              hit={{ x: x - 180, y: y - 160, width: 360, height: photo ? 350 : 300 }}
              onTap={() => {
                playSound('page')
                if (!timeUp) onChoose(id)
              }}
            >
              <g className="fade" style={{ opacity: hint.phase === 'glow' && suggested === id ? 1 : 0 }}>
                <Halo x={x} y={y} r={300} strength={2} />
              </g>
              <g transform={`translate(${x} ${y})`}>
                <PaperArt art={WINDOWS[id]} />
              </g>
              {photo && (
                <g transform={`translate(${x + 92} ${y + 146}) rotate(5) scale(0.5)`}>
                  <PhotoCard id={id} photo={photo} />
                </g>
              )}
            </Tap>
          )
        })}
        {CAR_KINDS.map((kind, i) => (
          <Tap
            key={kind}
            label={CAR_TITLES[kind]}
            hit={{ x: carX(i) - 100, y: CAR_Y - 180, width: 200, height: 210 }}
            onTap={() => {
              playSound(saved.car === kind ? 'squish' : 'pick')
              touchCar(kind)
            }}
          >
            <g transform={`translate(${carX(i)} ${CAR_Y}) scale(0.84)`} data-car={kind} data-mine={saved.car === kind || undefined} data-paint={saved.paints[kind]}>
              <ParkedCar kind={kind} paint={saved.paints[kind]} mine={saved.car === kind} />
            </g>
          </Tap>
        ))}
        <HintHand hint={hint} from={{ x: SPOTS[suggested][0] + 20, y: SPOTS[suggested][1] + 20 }} />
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
