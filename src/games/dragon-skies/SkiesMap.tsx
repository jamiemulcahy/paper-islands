import { memo, useEffect, useRef, useState } from 'react'
import { blob, disc, ridge, type XY } from '../../art/cut.ts'
import { mix, palette } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { PaperArt } from '../../art/PaperArt.tsx'
import { Halo } from '../../art/scenery.tsx'
import { flat, light, paper, placed, type Art } from '../../art/sheets.ts'
import { BoatMark, CornerButton, SoundButton } from '../../core/frame.tsx'
import { HintHand, playNote, playSound, Tap, useGoHome, useHint, useStore, useTimeIsUp, type Point } from '../../core/index.ts'
import { prefersReducedMotion } from '../../core/motion.ts'
import { Stage } from '../../core/stage.tsx'
import { COATS, toastSitting, type Coat } from './art/dragon.ts'
import { besides, PLACES } from './art/places.ts'
import { balloonArt, cloudArt, cornArt, friendArt, iceArt, gemArt, lampArt, lanternArt, nestArt, rocketArt, bloomArt } from './art/toys.ts'
import { nextCoat, savedSkies } from './saved.ts'
import { FLIGHT_IDS, type FlightId } from './sim/flight.ts'
import { callOf } from './sound.ts'

const TITLES: Record<FlightId, string> = { valley: 'The lantern valley', peaks: 'The frosty peaks', stars: 'Above the clouds' }
/** The middle of each picture. The lantern she lit there stands at its lower corner. */
const SPOTS: Record<FlightId, XY> = { valley: [290, 390], peaks: [800, 340], stars: [1310, 390] }
const NEST = { x: 800, y: 830 } as const

/** A window on to each place, cut like a cloud. Everything stays well inside the edge. */
const WINDOW = blob([[-168, 40], [-172, -50], [-126, -122], [-30, -146], [60, -146], [140, -112], [174, -40], [166, 50], [128, 112], [20, 126], [-100, 120]])
const PICTURES: Record<FlightId, Art> = {
  valley: [
    ...placed(besides('valley').back[3] ?? [], -84, 62, { scale: 0.62 }),
    ...placed(besides('valley').back[0] ?? [], 112, 60, { scale: 0.5 }),
    ...placed(lanternArt(0, true), -20, -78, { scale: 0.62 }), ...placed(lanternArt(1, true), 58, -92, { scale: 0.62 }),
    ...placed(cornArt(true), 22, 92, { scale: 0.62 }), ...placed(friendArt('mouse', true), 84, 100, { scale: 0.72 }),
  ],
  peaks: [
    ...placed(besides('peaks').back[0] ?? [], -112, 62, { scale: 0.76 }), ...placed(besides('peaks').back[2] ?? [], -58, 58, { scale: 0.54 }),
    ...placed(cloudArt(false), 78, -84, { scale: 0.52 }),
    ...placed(gemArt(1), 18, 26, { scale: 1.1 }), ...placed(iceArt(), 18, 26, { scale: 0.74 }),
    ...placed(friendArt('penguin', true), 108, 98, { scale: 0.84 }),
  ],
  stars: [
    ...[[-130, -56], [-96, -104], [10, -120], [-30, -96], [140, -30], [-146, 4]].map(([x = 0, y = 0], i) => flat(disc(x, y, 3 + (i % 3), 3), i % 2 ? palette.honey : palette.snow)),
    ...placed(bloomArt(0), 88, -64, { scale: 0.42 }), ...placed(bloomArt(1), 8, -42, { scale: 0.26 }),
    ...placed(balloonArt(1, 'owl', true), -78, 60, { scale: 0.46 }),
    ...placed(rocketArt(0), 40, 78, { scale: 0.62, turn: 6 }), ...placed(friendArt('owl', true), 104, 98, { scale: 0.76 }),
  ],
}
const vignette = (id: FlightId): Art => {
  const c = PLACES[id]
  return [
    ...placed([paper(WINDOW, palette.snow, 6)], 0, 0, { scale: 1.08 }),
    flat(WINDOW, c.sky[id === 'stars' ? 1 : 2] ?? palette.haze),
    flat('M-171 -30Q-80 -58 20 -38Q110 -22 173 -36L166 50L20 80L-168 40Z', c.sky[3] ?? palette.haze),
    ...(id === 'valley' ? [light(-20, 10, 130, 1)] : []),
    flat('M-169 34Q-60 6 40 26Q110 38 170 14L166 50C160 80 146 100 128 112C96 122 60 126 20 126C-20 126 -70 124 -100 120C-140 108 -162 76 -169 34Z', c.land),
    flat('M-150 90Q0 72 150 90Q142 104 128 112Q74 126 20 126Q-50 126 -100 120Q-138 110 -150 90Z', c.near),
    ...PICTURES[id],
  ]
}
const WINDOWS = Object.fromEntries(FLIGHT_IDS.map((id) => [id, vignette(id)])) as Record<FlightId, Art>

const dusk = PLACES.valley
const WIDE = [-1500, -900, -300, 200, 700, 1200, 1700, 2300, 3100]
const hill = (y: number, swing: number, seed: number) => ridge(WIDE.map((x, i): XY => [x, y + Math.sin(i * 1.7 + seed) * swing]), 2700)

const Land = memo(function Land() {
  const { back, front } = besides('valley')
  const some = (list: readonly (readonly [number, number, number, number])[]) => list.flatMap(([i, x, y, scale]) => placed(back[i] ?? [], x, y, { scale }))
  return (
    <g>
      <rect x={-1400} y={-1500} width={4400} height={4000} fill={dusk.sky[0]} />
      {[-130, 40, 180, 310, 430].map((y, i) => <path key={y} d={hill(y, 17, i)} fill={dusk.sky[i + 1]} />)}
      <Halo x={800} y={520} r={560} strength={1.3} />
      <Paper d={disc(800, 560, 96, 3, 0.01)} fill={mix('snow', 'honey', 0.5)} lift={0} />
      <Paper d={hill(610, 34, 2)} fill={mix(dusk.underFar, 'snow', 0.1)} lift={5} />
      <Paper d={hill(676, 24, 4)} fill={dusk.underMiddle} lift={5} />
      <PaperArt art={some([[0, -260, 700, 0.7], [2, 40, 704, 0.62], [3, 452, 700, 0.5], [3, 1130, 694, 0.56], [0, 1330, 706, 0.6], [2, 1600, 712, 0.76], [0, 1900, 716, 0.8]])} />
      <Paper d={hill(770, 18, 1)} fill={dusk.land} lift={6} />
      <PaperArt art={some([[1, 190, 806, 1], [4, 1440, 812, 1.05], [1, -330, 800, 1.1], [4, 1980, 806, 1.1]])} />
      <Paper d={hill(960, 14, 5)} fill={dusk.near} lift={6} />
      <Paper d={hill(1130, 20, 2)} fill={dusk.deep} lift={6} />
      <Paper d={hill(1330, 26, 3)} fill={mix(dusk.deep, 'night', 0.3)} lift={6} />
      <PaperArt art={front.flatMap((art, i) => [...placed(art, 110 + i * 340, 1050 + (i % 2) * 24, { scale: 1.15 }), ...placed(art, -330 + i * 560, 1250, { scale: 1.4 })])} />
    </g>
  )
})

/** The most lanterns in the air at once. */
const MOST = 6
const LAMPS = [0, 1, 2].map((i) => lanternArt(i, true))

/** Rises from where she touched the hills, and is gone in the dusk. */
function Rising({ at, i, done }: { at: Point; i: number; done(): void }) {
  const lamp = useRef<SVGGElement>(null)
  const finished = useRef(done)
  useEffect(() => {
    finished.current = done
  })
  useEffect(() => {
    const calm = prefersReducedMotion()
    const rise = lamp.current?.animate(
      calm
        ? [{ transform: 'none', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 0 }]
        : [{ transform: 'translate(0px, 30px) scale(0.3)', opacity: 0 }, { transform: 'translate(8px, -30px) scale(1)', opacity: 1, offset: 0.12 }, { transform: 'translate(-14px, -300px) scale(0.9)', opacity: 1, offset: 0.6 }, { transform: 'translate(10px, -560px) scale(0.7)', opacity: 0 }],
      { duration: calm ? 1600 : 4600, easing: 'ease-out', fill: 'both' },
    )
    if (rise) rise.onfinish = () => finished.current()
    return () => rise?.cancel()
  }, [])
  return (
    <g transform={`translate(${at.x} ${at.y})`} pointerEvents="none" data-lantern="">
      <g ref={lamp}>
        <g transform="scale(0.62)">
          <PaperArt art={LAMPS[i % 3] ?? []} />
        </g>
      </g>
    </g>
  )
}

const Toast = memo(function Toast({ coat }: { coat: Coat }) {
  return <PaperArt art={toastSitting(coat, 'happy')} />
})
const NESTED = nestArt()

export function SkiesMap({ onChoose }: { onChoose(id: FlightId): void }) {
  const saved = useStore(savedSkies)
  const leave = useGoHome()
  // The map is a place to choose, so once playtime is up it goes to sleep with everywhere else. A flight never does.
  const timeUp = useTimeIsUp()
  useEffect(() => {
    if (timeUp) leave()
  }, [timeUp, leave])
  const [lanterns, setLanterns] = useState<(Point & { id: number })[]>([])
  const suggested = FLIGHT_IDS.find((id) => !saved.lamps[id]) ?? 'valley'
  const hint = useHint('choose')
  const body = useRef<SVGGElement>(null)
  return (
    <>
      <Stage backdrop={<Land />}>
        <Tap
          label="Hills"
          hit={{ x: -1400, y: 600, width: 4400, height: 2100 }}
          onTap={(at) => {
            setLanterns((was) => [...was.slice(1 - MOST), { ...at, id: (was[was.length - 1]?.id ?? 0) + 1 }])
            playNote([67, 69, 72, 74, 76][Math.abs(Math.round(at.x / 90)) % 5] ?? 72)
          }}
        >
          <g />
        </Tap>
        {FLIGHT_IDS.map((id) => {
          const [x, y] = SPOTS[id]
          const panes = saved.lamps[id]
          return (
            <Tap
              key={id}
              label={TITLES[id]}
              hit={{ x: x - 225, y: y - 195, width: 450, height: 375 }}
              onTap={() => {
                playSound('page')
                if (!timeUp) onChoose(id)
              }}
            >
              <g className="fade" style={{ opacity: hint.phase === 'glow' && suggested === id ? 1 : 0 }}>
                <Halo x={x} y={y} r={360} strength={2} />
              </g>
              <g transform={`translate(${x} ${y}) scale(1.24)`}>
                <PaperArt art={WINDOWS[id]} />
              </g>
              {panes && (
                <g transform={`translate(${x - 178} ${y + 176}) scale(0.44)`} data-lamp={id}>
                  <PaperArt art={lampArt(panes)} />
                </g>
              )}
            </Tap>
          )
        })}
        <Tap
          label="Toast the dragon"
          hit={{ x: NEST.x - 190, y: NEST.y - 200, width: 380, height: 270 }}
          onTap={() => {
            callOf('toastie')
            nextCoat()
            if (!prefersReducedMotion())
              body.current?.animate(
                [{ transform: 'translate(0px, 0px) scale(1, 1)' }, { transform: 'translate(0px, 0px) scale(1.08, 0.88)', offset: 0.2 }, { transform: 'translate(0px, -50px) scale(0.96, 1.06)', offset: 0.55 }, { transform: 'translate(0px, 0px) scale(1, 1)' }],
                { duration: 520, easing: 'ease-out' },
              )
          }}
        >
          <g transform={`translate(${NEST.x} ${NEST.y}) scale(1.5)`} data-coat={saved.coat}>
            <g ref={body}>
              <g transform="translate(4 -48)">
                <Toast coat={COATS[saved.coat] ?? COATS[0]} />
              </g>
            </g>
            <g transform="translate(0 18) scale(1.12)">
              <PaperArt art={NESTED} />
            </g>
          </g>
        </Tap>
        {lanterns.map((lantern) => <Rising key={lantern.id} at={lantern} i={lantern.id} done={() => setLanterns((was) => was.filter((each) => each.id !== lantern.id))} />)}
        <HintHand hint={hint} from={{ x: SPOTS[suggested][0] + 20, y: SPOTS[suggested][1] + 30 }} />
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
