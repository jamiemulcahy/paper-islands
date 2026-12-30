import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { blob } from '../art/cut.ts'
import { MOONLIGHT } from '../art/night.ts'
import { mix, palette } from '../art/palette.ts'
import { Paper } from '../art/Paper.tsx'
import { Pip } from '../art/Pip.tsx'
import { Halo, Lantern } from '../art/scenery.tsx'
import { playNote, playSound } from '../core/audio.ts'
import { Cutout } from '../core/cutout.tsx'
import { SoundButton } from '../core/frame.tsx'
import type { Point } from '../core/geometry.ts'
import { HintHand, useHint } from '../core/hints.tsx'
import { prefersReducedMotion, useReducedMotion } from '../core/motion.ts'
import { go } from '../core/route.ts'
import { Stage } from '../core/stage.tsx'
import { Tap } from '../core/tap.tsx'
import { markWelcomed, wasWelcomed } from '../core/welcome.ts'
import { useBedtime } from './bedtime.ts'
import { GrownUps } from './GrownUps.tsx'
import { Boat, BOAT_BOX, DECK, Fish, Island, ISLAND_BOX, Sea } from './Sea.tsx'
import { hitOf, landing, layoutFor, MOST_WORLDS } from './start-layout.ts'
import { WORLDS, type World } from './worlds.ts'

const SHOWN = WORLDS.slice(0, MOST_WORLDS)
/** Long enough to enjoy, short enough not to be a wait. */
const SAIL_MS = 1100

/**
 * The first page: a paper sea at sundown with every world an island in it. Touch one and Pip sails there. It has to
 * make sense with no words and no sound, so nothing here is spoken, except why everyone is asleep once playtime is up.
 */
export function Start() {
  const asleep = useBedtime()
  const night = asleep ? MOONLIGHT : undefined
  const layout = layoutFor(SHOWN.length, useUpright())
  const { boat } = layout
  const [chosen, setChosen] = useState<World | null>(null)
  const heading = asleep ? null : chosen
  const [hops, setHops] = useState(0)
  const [fish, setFish] = useState<(Point & { id: number }) | null>(null)
  /** Pip shows her how once. Coming back here is a good place to stop, so after that nothing nudges her. */
  const [firstVisit] = useState(() => !wasWelcomed('start'))
  /** The hand visits the islands in turn: Pip has no favourite. */
  const [turn, setTurn] = useState(0)
  const hint = useHint(asleep || heading ? null : 'start', undefined, { onlyWhenAsked: !firstVisit })
  const { finish } = hint
  const shown = useMemo(() => ({ ...hint, finish: () => (finish(), setTurn((n) => n + 1)) }), [hint, finish])
  const pointed = layout.islands[turn % SHOWN.length]

  useEffect(() => {
    markWelcomed('start')
  }, [])
  useEffect(() => {
    if (!heading) return
    const id = window.setTimeout(() => go(heading.door), prefersReducedMotion() ? 200 : SAIL_MS)
    return () => window.clearTimeout(id)
  }, [heading])

  const target = heading && layout.islands[SHOWN.indexOf(heading)]
  const berth = target ? landing(target, boat) : boat
  const pip = { x: boat.x + DECK.x * boat.scale, y: boat.y + DECK.y * boat.scale }
  const noPictures = <g />

  return (
    <>
      <Stage
        backdrop={<Sea layout={layout} />}
        night={night}
        cutouts={
          <>
            {SHOWN.map((world, i) => ({ world, i, spot: layout.islands[i] }))
              .sort((a, b) => (a.spot?.y ?? 0) - (b.spot?.y ?? 0)) // Nearer ones in front.
              .map(({ world, i, spot }) => spot && <IslandLayer key={world.id} world={world} spot={spot} asleep={asleep} hop={heading === world || (hint.phase === 'glow' && !heading)} wait={heading ? 0 : i * 260} />)}
            <BoatLayer at={boat} to={berth} night={night}>
              {asleep ? (
                <SleepingPip />
              ) : (
                <Pip {...DECK} scale={0.74} pose={heading ? 'happy' : hint.phase === 'show' ? 'point' : 'watch'} facing={pointsLeft((target ?? (hint.phase === 'show' ? pointed : undefined))?.x, pip.x) ? 'left' : 'right'} hops={hops} />
              )}
            </BoatLayer>
          </>
        }
      >
        {asleep ? (
          noPictures
        ) : (
          <>
            <Tap
              label="Sea"
              anyFinger
              hit={{ x: -600, y: layout.horizon + 40, width: 2800, height: layout.shore - layout.horizon - 40 }}
              onTap={(at) => {
                setFish((was) => ({ ...at, id: (was?.id ?? 0) + 1 }))
                playNote(NOTES[Math.min(NOTES.length - 1, Math.max(0, Math.floor((at.x / 1600) * NOTES.length)))] ?? 72)
              }}
            >
              {noPictures}
            </Tap>
            {SHOWN.map((world, i) => {
              const spot = layout.islands[i]
              return (
                spot && (
                  <Tap
                    key={world.id}
                    label={world.title}
                    anyFinger // A wrist resting on the sea mustn't stop her choosing.
                    hit={hitOf(spot)}
                    onTap={() => {
                      if (heading === world) return go(world.door) // Can't wait? Straight there.
                      if (heading) return
                      setChosen(world)
                      setHops((n) => n + 1)
                      playSound('page')
                    }}
                  >
                    {noPictures}
                  </Tap>
                )
              )
            })}
            <Tap
              label="Pip"
              hit={{ x: pip.x - 100, y: pip.y - 160, width: 200, height: 200 }}
              onTap={() => {
                if (heading) return
                setHops((n) => n + 1)
                playSound('chirp')
                hint.replay()
              }}
            >
              {noPictures}
            </Tap>
          </>
        )}
        {fish && !asleep && <Leap key={fish.id} at={fish} tone={FISH[fish.id % FISH.length] ?? palette.honey} done={() => setFish(null)} />}
        {pointed && <HintHand hint={shown} from={{ x: pointed.x + 20 * pointed.scale, y: pointed.y - 130 * pointed.scale }} />}
      </Stage>
      <GrownUps asleep={asleep} />
      {!asleep && <SoundButton quiet />}
    </>
  )
}

/** Notes that sound well in any order, low to high across the sea. */
const NOTES = [67, 69, 72, 74, 76, 79, 81] as const
const FISH = [palette.honey, mix('berry', 'honey', 0.35), palette.haze] as const
const pointsLeft = (to: number | undefined, from: number) => to !== undefined && to < from

interface IslandLayerProps {
  world: World
  spot: { x: number; y: number; scale: number }
  asleep: boolean
  /** Turns true: it springs up, like a page in a pop-up book. */
  hop: boolean
  wait: number
}

function IslandLayer({ world, spot, asleep, hop, wait }: IslandLayerProps) {
  const mover = useRef<HTMLDivElement>(null)
  const { Picture } = world
  useEffect(() => {
    if (!hop || prefersReducedMotion()) return
    const spring = mover.current?.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.03, 0.95)', offset: 0.18 },
        { transform: 'scale(0.98, 1.06)', offset: 0.48 },
        { transform: 'scale(1.01, 0.985)', offset: 0.76 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 560, delay: wait, easing: 'ease-out' },
    )
    return () => spring?.cancel()
  }, [hop, wait])
  const drawing = useMemo(
    () => (
      <Island>
        <Picture asleep={asleep} />
      </Island>
    ),
    [Picture, asleep],
  )
  return (
    <Cutout {...spot} box={ISLAND_BOX} night={asleep ? MOONLIGHT : undefined} ref={mover} over={!asleep && world.weather && <Weather kind={world.weather} />}>
      {drawing}
    </Cutout>
  )
}

/** A few flakes or leaves, falling only over their own island. */
const FALLING = [[14, 0], [30, -5.2], [46, -9.1], [61, -2.6], [74, -7], [86, -11.4]] as const
function Weather({ kind }: { kind: 'snow' | 'leaves' }) {
  if (useReducedMotion()) return null
  return (
    <div className={`weather weather-${kind}`} aria-hidden>
      {FALLING.map(([left, delay], i) => (
        <i key={left} style={{ left: `${left}%`, animationDelay: `${delay}s`, animationDuration: `${11 + (i % 3) * 2}s` }} />
      ))}
    </div>
  )
}

interface BoatLayerProps {
  at: { x: number; y: number; scale: number }
  to: Point
  night?: string
  children: ReactNode
}

/** Rocks at its mooring, and sails off when `to` moves. */
function BoatLayer({ at, to, night, children }: BoatLayerProps) {
  const mover = useRef<HTMLDivElement>(null)
  const [dx, dy] = [to.x - at.x, to.y - at.y]
  useEffect(() => {
    if ((dx === 0 && dy === 0) || prefersReducedMotion()) return
    // Percentages of its own size, so it holds whatever the screen.
    const by = (part: number) => `translate(${((dx * part) / (BOAT_BOX.width * at.scale)) * 100}%, ${((dy * part) / (BOAT_BOX.height * at.scale)) * 100}%)`
    const lean = dx < 0 ? -4 : 4
    const sail = mover.current?.animate(
      [
        { transform: `${by(0)} rotate(0deg)` },
        { transform: `${by(0.45)} rotate(${lean}deg)`, offset: 0.45 },
        { transform: `${by(1)} rotate(0deg)` },
      ],
      { duration: SAIL_MS - 100, easing: 'cubic-bezier(.4,.05,.4,1)', fill: 'forwards' },
    )
    return () => sail?.cancel()
  }, [dx, dy, at.scale])
  return (
    <Cutout {...at} box={BOAT_BOX} night={night} ref={mover} className={night ? undefined : 'afloat'}>
      <Boat />
      {children}
    </Cutout>
  )
}

/** Tucked up on the bow with a lantern left on. */
function SleepingPip() {
  return (
    <g transform={`translate(${DECK.x} ${DECK.y}) scale(0.8)`}>
      <Halo x={10} y={-50} r={190} strength={0.95} />
      <g data-night={mix('honey', 'snow', 0.55)}>
        <Pip x={0} y={2} pose="sleep" facing="left" />
        <Paper d={blob([[-92, -34], [-50, -62], [16, -66], [74, -50], [92, -22], [70, 2], [0, 8], [-70, 2]])} fill={mix('dusk', 'haze', 0.25)} lift={2} />
        <Lantern x={112} y={-112} scale={0.9} />
      </g>
    </g>
  )
}

/** Up out of the sea where she touched it, over, and back in. */
function Leap({ at, tone, done }: { at: Point; tone: string; done(): void }) {
  const fish = useRef<SVGGElement>(null)
  const rings = useRef<SVGGElement>(null)
  const finished = useRef(done)
  useEffect(() => {
    finished.current = done
  })
  useEffect(() => {
    const still = prefersReducedMotion()
    const on = (x: number, y: number, turn: number) => `translate(${x}px, ${y}px) rotate(${turn}deg)`
    const leap = still
      ? null
      : fish.current?.animate(
          [
            { transform: on(-90, 40, -62), opacity: 0 },
            { transform: on(-66, -20, -54), opacity: 1, offset: 0.12 },
            { transform: on(0, -120, 0), opacity: 1, offset: 0.5 },
            { transform: on(66, -20, 54), opacity: 1, offset: 0.88 },
            { transform: on(90, 40, 62), opacity: 0 },
          ],
          { duration: 900, fill: 'both' },
        )
    const spread = rings.current?.animate(
      [{ transform: still ? 'scale(1)' : 'scale(0.4)', opacity: 0.9 }, { transform: 'scale(1)', opacity: 0 }],
      { duration: 1000, easing: 'ease-out', fill: 'both' },
    )
    if (spread) spread.onfinish = () => finished.current()
    return () => {
      leap?.cancel()
      spread?.cancel()
    }
  }, [])
  return (
    <g transform={`translate(${at.x} ${at.y})`} pointerEvents="none" data-fish="">
      <g ref={rings}>
        <ellipse rx={120} ry={26} fill="none" stroke={palette.snow} strokeWidth={6} />
        <ellipse rx={74} ry={15} fill="none" stroke={palette.snow} strokeWidth={5} />
      </g>
      <g ref={fish} style={{ opacity: 0 }}>
        <Fish tone={tone} />
      </g>
    </g>
  )
}

const upright = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(orientation: portrait)') : null
function onTurn(changed: () => void) {
  upright?.addEventListener('change', changed)
  return () => upright?.removeEventListener('change', changed)
}
const useUpright = () => useSyncExternalStore(onTurn, () => upright?.matches ?? false)
