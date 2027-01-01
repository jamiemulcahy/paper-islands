import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { blob } from '../art/cut.ts'
import { MOONLIGHT } from '../art/night.ts'
import { mix, palette } from '../art/palette.ts'
import { Paper } from '../art/Paper.tsx'
import { Pip } from '../art/Pip.tsx'
import { Halo, Lantern } from '../art/scenery.tsx'
import { playNote, playSound } from '../core/audio.ts'
import { SoundButton } from '../core/frame.tsx'
import type { Point } from '../core/geometry.ts'
import { HintHand, useHint } from '../core/hints.tsx'
import { prefersReducedMotion, useReducedMotion } from '../core/motion.ts'
import { go } from '../core/route.ts'
import { Stage } from '../core/stage.tsx'
import { createStore } from '../core/storage.ts'
import { Tap } from '../core/tap.tsx'
import { markWelcomed, wasWelcomed } from '../core/welcome.ts'
import { Arrow, BoatLayer, IslandLayer, SeaLayers, Waters } from './Bay.tsx'
import { useBedtime } from './bedtime.ts'
import { GrownUps } from './GrownUps.tsx'
import { DECK, Fish, Sea } from './Sea.tsx'
import { hitOf, isNear, landing, layoutFor, MOST_WORLDS, placesFrom, spotOf, wrap } from './start-layout.ts'
import { Voyage } from './voyage.ts'
import { WORLDS, type World } from './worlds.ts'

const SHOWN = WORLDS.slice(0, MOST_WORLDS)
const COUNT = SHOWN.length
/** Long enough to enjoy, short enough not to be a wait. */
const SAIL_MS = 1100
/** Left alone this long, the boat potters on to the next island. */
const DRIFT_MS = 7000
/** How long one takes to come round from the horizon, before it springs up to say hello. */
const COMING_MS = 900

/**
 * Which island is in front next time. One further on each time she opens the page, and the one after whichever she
 * last visited, so that none is always first. The order round the bay never changes.
 */
const nextInFront = createStore<number>('next-island', { kind: 'setting', fallback: 0, parse: (raw) => (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 ? raw : null) })

/**
 * The first page: a paper bay at sundown, with every world an island in it. Three are near enough to step on to, and
 * the rest wait along the horizon. Touch a near one and Pip sails in; touch a far one and it comes round to the front;
 * swipe, or use the arrows, to sail past them all. It has to make sense with no words and no sound, so nothing here is
 * spoken, except why everyone is asleep once playtime is up.
 */
export function Start() {
  const asleep = useBedtime()
  const night = asleep ? MOONLIGHT : undefined
  const layout = layoutFor(useUpright())
  const { boat } = layout
  const still = useReducedMotion()
  const [voyage] = useState(() => new Voyage(wrap(nextInFront.get(), COUNT)))
  const goal = useSyncExternalStore(voyage.subscribe, voyage.getGoal)
  const way = useSyncExternalStore(voyage.subscribe, voyage.getHeading)
  const [chosen, setChosen] = useState<World | null>(null)
  const heading = asleep ? null : chosen
  const [coming, setComing] = useState<number | null>(null)
  const [pressed, setPressed] = useState<{ i: number; times: number }>({ i: -1, times: 0 })
  const [hops, setHops] = useState(0)
  const [fish, setFish] = useState<(Point & { id: number }) | null>(null)
  /** It was asleep when she came, so the moving sea fades in with the morning. */
  const [beganAsleep] = useState(asleep)
  /** Pip shows her how once. Coming back here is a good place to stop, so after that nothing nudges her. */
  const [shownHow, setShownHow] = useState(() => wasWelcomed('start'))
  /** When she asks again, Pip shows the swipe, then the touch, in turn. */
  const [lesson, setLesson] = useState(0)
  const hint = useHint(asleep || heading ? null : 'start', undefined, { onlyWhenAsked: shownHow })
  const { finish } = hint
  const shown = useMemo(() => ({ ...hint, finish: () => (finish(), setShownHow(true), setLesson((n) => n + 1)) }), [hint, finish])
  const showing = hint.phase === 'show'

  useEffect(() => {
    markWelcomed('start')
    nextInFront.set(wrap(voyage.goal + 1, COUNT))
    return () => voyage.stop()
  }, [voyage])
  useEffect(() => {
    if (!heading) return
    const id = window.setTimeout(() => go(heading.door), prefersReducedMotion() ? 200 : SAIL_MS)
    return () => window.clearTimeout(id)
  }, [heading])
  useDrift(voyage, !asleep && !heading && !still && !showing)

  const sail = (to: number) => {
    setShownHow(true)
    setComing(null)
    voyage.sailTo(to)
  }
  const onward = (by: -1 | 1) => {
    if (!heading) sail(voyage.goal + by)
  }
  const choose = (i: number) => {
    const world = SHOWN[i]
    if (!world) return
    if (heading) return heading === world ? go(world.door) : undefined // Can't wait? Straight there.
    if (!isNear(i, voyage.turn, COUNT) && placesFrom(i, voyage.goal, COUNT) !== 0) {
      sail(voyage.goal + Math.round(placesFrom(i, voyage.goal, COUNT)))
      setComing(i)
      return playSound('page')
    }
    // It may have been caught passing by.
    if (!isNear(i, voyage.goal, COUNT)) voyage.sailTo(voyage.goal + Math.round(placesFrom(i, voyage.goal, COUNT)))
    nextInFront.set(wrap(i + 1, COUNT))
    setChosen(world)
    setHops((n) => n + 1)
    playSound('page')
  }
  const press = (i: number, at: Point) => {
    setShownHow(true)
    if (i >= 0) return setPressed((was) => ({ i, times: was.times + 1 }))
    if (heading || at.y < layout.horizon + 40) return
    setFish((was) => ({ ...at, id: (was?.id ?? 0) + 1 }))
    playNote(NOTES[Math.min(NOTES.length - 1, Math.max(0, Math.floor((at.x / 1600) * NOTES.length)))] ?? 72)
  }
  useArrowKeys(onward, !asleep)

  const target = heading && spotOf(SHOWN.indexOf(heading), goal, COUNT, layout)
  const berth = target ? landing(target, boat) : boat
  const pip = { x: boat.x + DECK.x * boat.scale, y: boat.y + DECK.y * boat.scale }
  const looksLeft = target ? target.x < pip.x : way < 0
  const swiping = lesson % 2 === 1
  const { front } = layout
  const middle = front.y - 225 * front.scale // High enough that the hand isn’t lost against snow.

  return (
    <>
      <Stage
        backdrop={<Sea layout={layout} />}
        night={night}
        cutouts={
          <div className="bay" data-sailing={way !== 0 || undefined}>
            {!asleep && (
              <div className={beganAsleep ? 'arrive' : undefined}>
                <SeaLayers voyage={voyage} layout={layout} />
              </div>
            )}
            {SHOWN.map((world, i) => (
              <IslandLayer
                key={world.id}
                world={world}
                i={i}
                count={COUNT}
                voyage={voyage}
                layout={layout}
                asleep={asleep}
                hop={heading === world || coming === i}
                wait={heading ? 0 : COMING_MS}
                touches={pressed.i === i ? pressed.times : 0}
              />
            ))}
            <BoatLayer at={boat} to={berth} sailMs={SAIL_MS - 100} voyage={voyage} night={night}>
              {asleep ? <SleepingPip /> : <Pip {...DECK} scale={0.74} pose={heading ? 'happy' : showing ? 'point' : 'watch'} facing={looksLeft ? 'left' : 'right'} hops={hops} />}
            </BoatLayer>
          </div>
        }
      >
        {!asleep && (
          <>
            <Waters voyage={voyage} layout={layout} count={COUNT} onPress={press} onChoose={choose} onSwipe={() => setComing(null)} frozen={heading !== null}>
              {SHOWN.map((world, i) => (
                // The touch itself is found by Waters, wherever the island has got to. This says what's there, and takes keys.
                <g
                  key={world.id}
                  className="tappable"
                  data-tap=""
                  role="button"
                  aria-label={world.title}
                  aria-disabled={false}
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return
                    event.preventDefault()
                    choose(i)
                  }}
                >
                  <rect {...hitOf(spotOf(i, goal, COUNT, layout))} fill="transparent" />
                </g>
              ))}
            </Waters>
            <Arrow way={-1} layout={layout} onSail={onward} />
            <Arrow way={1} layout={layout} onSail={onward} />
            <Tap
              label="Pip"
              hit={{ x: pip.x - 90, y: pip.y - 140, width: 180, height: 180 }}
              onTap={() => {
                if (heading) return
                setHops((n) => n + 1)
                playSound('chirp')
                hint.replay()
              }}
            >
              <g />
            </Tap>
          </>
        )}
        {fish && !asleep && <Leap key={fish.id} at={fish} tone={FISH[fish.id % FISH.length] ?? palette.honey} done={() => setFish(null)} />}
        <HintHand hint={shown} from={{ x: front.x + (swiping ? 330 : 20) * front.scale, y: middle }} to={swiping ? { x: front.x - 330 * front.scale, y: middle } : undefined} />
      </Stage>
      <GrownUps asleep={asleep} />
      {!asleep && <SoundButton quiet />}
    </>
  )
}

/** Notes that sound well in any order, low to high across the sea. */
const NOTES = [67, 69, 72, 74, 76, 79, 81] as const
const FISH = [palette.honey, mix('berry', 'honey', 0.35), palette.haze] as const

/** Nobody is touching anything, so the boat potters on, and every island has its turn in front. Once round, then it drops anchor. */
function useDrift(voyage: Voyage, free: boolean) {
  const may = useRef(free)
  useEffect(() => {
    may.current = free // Read as it goes, so a finger that's already down is never forgotten.
  }, [free])
  useEffect(() => {
    const fingers = new Set<number>()
    let since = performance.now()
    let passed = 0
    const busy = (event: Event) => {
      const { type } = event
      const { pointerId: id, buttons } = event as globalThis.PointerEvent
      if (type === 'pointermove' && !buttons) return // A mouse resting on the sea.
      if (type === 'pointerdown') fingers.add(id)
      if (type === 'pointerup' || type === 'pointercancel') fingers.delete(id)
      since = performance.now()
      passed = 0
    }
    const look = window.setInterval(() => {
      const now = performance.now()
      if (!may.current || document.hidden || fingers.size > 0 || document.querySelector('[role="dialog"]')) since = now
      if (now - since < DRIFT_MS || passed >= COUNT) return
      since = now
      passed++
      voyage.sailTo(voyage.goal + 1, { gentle: true })
    }, 500)
    const events = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'keydown']
    events.forEach((type) => window.addEventListener(type, busy, true))
    return () => {
      window.clearInterval(look)
      events.forEach((type) => window.removeEventListener(type, busy, true))
    }
  }, [voyage])
}

/** Left and right on a laptop. */
function useArrowKeys(onward: (by: -1 | 1) => void, on: boolean) {
  const act = useRef(onward)
  useEffect(() => {
    act.current = onward
  })
  useEffect(() => {
    if (!on) return
    const key = (event: globalThis.KeyboardEvent) => {
      if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      act.current(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [on])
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
