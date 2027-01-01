import { memo, useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { blob } from '../art/cut.ts'
import { MOONLIGHT } from '../art/night.ts'
import { palette, shade } from '../art/palette.ts'
import { Paper } from '../art/Paper.tsx'
import { Cutout } from '../core/cutout.tsx'
import { clamp, MIN_TARGET, STAGE, type Point } from '../core/geometry.ts'
import { prefersReducedMotion, useReducedMotion } from '../core/motion.ts'
import { useStage } from '../core/stage.tsx'
import { bandBox, Boat, BOAT_BOX, Island, ISLAND_BOX, MovingSea, REPEAT } from './Sea.tsx'
import { islandAt, seaBands, spotOf, wrap, type Layout, type SeaBand, type Spot } from './start-layout.ts'
import { restAfter, type Voyage } from './voyage.ts'
import type { World } from './worlds.ts'

/** Moves a layer from where it was drawn. In percentages of its own size, so it holds whatever the screen. */
function shift(box: { width: number; height: number }, scale: number, by: Point): string {
  return `translate3d(${((by.x / (box.width * scale)) * 100).toFixed(3)}%, ${((by.y / (box.height * scale)) * 100).toFixed(3)}%, 0)`
}

interface IslandLayerProps {
  world: World
  i: number
  count: number
  voyage: Voyage
  layout: Layout
  asleep: boolean
  /** Turns true: it springs up, like a page in a pop-up book. */
  hop: boolean
  wait: number
  /** Goes up each time she touches it. */
  touches: number
}

/** Drawn once at the size it has in front. Everywhere else it's the same picture, made smaller. */
export function IslandLayer({ world, i, count, voyage, layout, asleep, hop, wait, touches }: IslandLayerProps) {
  const mover = useRef<HTMLDivElement>(null)
  const { Picture } = world
  const { front } = layout
  useLayoutEffect(() => {
    const place = () => {
      const [layer, spot] = [mover.current, spotOf(i, voyage.turn, count, layout)]
      if (!layer?.parentElement) return
      layer.style.transform = `${shift(ISLAND_BOX, front.scale, { x: spot.x - front.x, y: spot.y - front.y })} scale(${(spot.scale / front.scale).toFixed(4)})`
      layer.parentElement.style.zIndex = String(2000 + Math.round(spot.y)) // Nearer ones in front.
    }
    place()
    return voyage.watch(place)
  }, [i, count, voyage, layout, front])
  useEffect(() => {
    if (!hop || prefersReducedMotion()) return
    const spring = drawingIn(mover.current)?.animate(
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
  useEffect(() => {
    if (touches === 0 || prefersReducedMotion()) return
    drawingIn(mover.current)?.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' })
  }, [touches])
  const drawing = useMemo(
    () => (
      <Island>
        <Picture asleep={asleep} />
      </Island>
    ),
    [Picture, asleep],
  )
  return (
    <Cutout {...front} box={ISLAND_BOX} night={asleep ? MOONLIGHT : undefined} ref={mover} className="island" over={!asleep && world.weather && <Weather kind={world.weather} />}>
      {drawing}
    </Cutout>
  )
}
/** The picture inside a layer, which can spring while the layer itself is sailing. */
const drawingIn = (layer: HTMLElement | null) => layer?.querySelector(':scope > .layer')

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

/** The sea that goes by. Without it, the islands would seem to be sailing and not the boat. */
export const SeaLayers = memo(function SeaLayers({ voyage, layout }: { voyage: Voyage; layout: Layout }) {
  const bands = useMemo(() => seaBands(layout), [layout])
  return bands.map((band, i) => <BandLayer key={`${layout.horizon} ${i}`} band={band} voyage={voyage} layout={layout} />)
})
function BandLayer({ band, voyage, layout }: { band: SeaBand; voyage: Voyage; layout: Layout }) {
  const mover = useRef<HTMLDivElement>(null)
  const box = useMemo(() => bandBox(band, layout), [band, layout])
  useLayoutEffect(() => {
    const place = () => {
      if (mover.current) mover.current.style.transform = shift(box, 1, { x: -wrap(voyage.turn * band.slide, REPEAT), y: 0 })
    }
    place()
    return voyage.watch(place)
  }, [band, box, voyage])
  return (
    <Cutout x={0} y={0} box={box} ref={mover}>
      <MovingSea band={band} layout={layout} />
    </Cutout>
  )
}

interface BoatLayerProps {
  at: Spot
  /** Where to put in. */
  to: Point
  sailMs: number
  voyage: Voyage
  night?: string
  children: ReactNode
}

/** Rocks on the water, leans as the islands go by, and sails off when `to` moves. */
export function BoatLayer({ at, to, sailMs, voyage, night, children }: BoatLayerProps) {
  const mover = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const layer = mover.current
    if (layer?.parentElement) layer.parentElement.style.zIndex = '5000'
    return voyage.watch(() => {
      if (layer) layer.style.transform = `rotate(${clamp(voyage.drive * 2.2, -6, 6).toFixed(2)}deg)`
    })
  }, [voyage])
  const [dx, dy] = [to.x - at.x, to.y - at.y]
  useEffect(() => {
    if ((dx === 0 && dy === 0) || prefersReducedMotion()) return
    const by = (part: number) => shift(BOAT_BOX, at.scale, { x: dx * part, y: dy * part })
    const lean = dx < 0 ? -4 : 4
    const sail = mover.current?.animate(
      [
        { transform: `${by(0)} rotate(0deg)` },
        { transform: `${by(0.45)} rotate(${lean}deg)`, offset: 0.45 },
        { transform: `${by(1)} rotate(0deg)` },
      ],
      { duration: sailMs, easing: 'cubic-bezier(.4,.05,.4,1)', fill: 'forwards' },
    )
    return () => sail?.cancel()
  }, [dx, dy, at.scale, sailMs])
  return (
    <Cutout {...at} box={BOAT_BOX} night={night} ref={mover} className={night ? undefined : 'afloat'}>
      <Boat />
      {children}
    </Cutout>
  )
}

interface Touch {
  start: Point
  /** The island under it when it landed, or -1. */
  on: number
  /** Where it has been lately, for how fast it was going when it lifted. */
  trail: { x: number; at: number }[]
}
/** Further than this, in stage units, is a swipe and not a touch. */
const SWIPE = 26
/** A swipe this long goes by one island. */
const STRIDE = 420
const TRAIL_MS = 110

interface WatersProps {
  voyage: Voyage
  layout: Layout
  count: number
  /** Something was touched, straight away: an island, or the sea at this place. */
  onPress(island: number, at: Point): void
  /** It was a touch and not a swipe. */
  onChoose(island: number): void
  onSwipe(): void
  /** Pip is on the way in, so nothing else moves. */
  frozen: boolean
  children: ReactNode
}

/**
 * Takes every touch on the sea, the sky and the islands, and tells a swipe from a touch. The islands are found by where
 * they are at that moment, since they may be on the move. A wrist resting on the sea gets in nobody's way: whichever
 * finger moves first is the one that swipes, and the others can still choose.
 */
export function Waters({ voyage, layout, count, onPress, onChoose, onSwipe, frozen, children }: WatersProps) {
  const { toStage } = useStage()
  const touches = useRef(new Map<number, Touch>())
  const swipe = useRef<{ id: number; x: number; turn: number; goal: number } | null>(null)

  const settle = (speed: number) => {
    const began = swipe.current
    swipe.current = null
    if (began) voyage.sailTo(restAfter(began.goal, voyage.turn, speed), { speed })
  }
  const down = (event: PointerEvent) => {
    if (event.isPrimary) {
      // No other finger is down, so anything left over is from a lost event.
      touches.current.clear()
      settle(0)
    }
    // A finger already belongs to what it landed on. A mouse doesn't.
    if (event.pointerType === 'mouse') event.currentTarget.setPointerCapture(event.pointerId)
    const at = toStage(event.clientX, event.clientY)
    const spots = Array.from({ length: count }, (_, i) => spotOf(i, voyage.turn, count, layout))
    const on = islandAt(at, spots, layout)
    touches.current.set(event.pointerId, { start: at, on, trail: [{ x: at.x, at: event.timeStamp }] })
    if (!swipe.current) onPress(on, at)
  }
  const move = (event: PointerEvent) => {
    const touch = touches.current.get(event.pointerId)
    if (!touch) return
    const { x } = toStage(event.clientX, event.clientY)
    if (!swipe.current && !frozen && Math.abs(x - touch.start.x) > SWIPE) {
      swipe.current = { id: event.pointerId, x, turn: voyage.turn, goal: Math.round(voyage.turn) }
      onSwipe()
    }
    if (swipe.current?.id !== event.pointerId) return
    touch.trail = [...touch.trail.filter(({ at }) => event.timeStamp - at < TRAIL_MS), { x, at: event.timeStamp }]
    voyage.drag(swipe.current.turn - (x - swipe.current.x) / STRIDE)
  }
  const up = (event: PointerEvent) => {
    const touch = touches.current.get(event.pointerId)
    touches.current.delete(event.pointerId)
    if (!touch) return
    if (swipe.current?.id === event.pointerId) {
      const [first] = touch.trail.filter(({ at }) => event.timeStamp - at < TRAIL_MS)
      const { x } = toStage(event.clientX, event.clientY)
      // Held still before lifting: put down here, not thrown.
      return settle(first && event.timeStamp > first.at && event.type === 'pointerup' ? (first.x - x) / STRIDE / (Math.max(16, event.timeStamp - first.at) / 1000) : 0)
    }
    if (event.type === 'pointerup' && !swipe.current && touch.on >= 0) onChoose(touch.on)
  }
  return (
    <g onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <rect x={-1000} y={-2000} width={STAGE.width + 2000} height={5000} fill="transparent" />
      {children}
    </g>
  )
}

const AGAIN_MS = 400
interface ArrowProps {
  way: -1 | 1
  layout: Layout
  onSail(way: -1 | 1): void
}

/** A paper arrow: on by one island for each touch, and held down, the boat keeps sailing. */
export function Arrow({ way, layout: { arrows }, onSail }: ArrowProps) {
  const inside = useRef<SVGGElement>(null)
  const letGo = useRef(() => {})
  const sail = useRef(onSail)
  useEffect(() => {
    sail.current = onSail
  })
  useEffect(() => () => letGo.current(), [])
  const answer = () => {
    const small = prefersReducedMotion()
    inside.current?.animate(small ? [{ opacity: 1 }, { opacity: 0.7 }, { opacity: 1 }] : ['scale(1)', 'scale(0.9)', 'scale(1.05)', 'scale(1)'].map((transform) => ({ transform })), { duration: 300, easing: 'ease-out' })
    sail.current(way)
  }
  const press = () => {
    letGo.current()
    answer()
    const again = window.setInterval(() => sail.current(way), AGAIN_MS)
    const ends = ['pointerup', 'pointercancel', 'blur']
    letGo.current = () => {
      window.clearInterval(again)
      ends.forEach((type) => window.removeEventListener(type, letGo.current))
      letGo.current = () => {}
    }
    ends.forEach((type) => window.addEventListener(type, letGo.current))
  }
  const key = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (!event.repeat) answer()
  }
  const size = MIN_TARGET * arrows.scale
  const x = way < 0 ? size / 2 + 12 : STAGE.width - size / 2 - 12
  return (
    <g className="tappable" transform={`translate(${x} ${arrows.y})`} role="button" aria-label={way < 0 ? 'Sail left' : 'Sail right'} aria-disabled={false} tabIndex={0} data-tap="" onPointerDown={press} onKeyDown={key}>
      <g ref={inside}>
        <ArrowArt way={way} scale={arrows.scale} />
      </g>
      <rect x={-size / 2} y={-size / 2} width={size} height={size} fill="transparent" />
    </g>
  )
}
const ArrowArt = memo(function ArrowArt({ way, scale }: { way: number; scale: number }) {
  return (
    <g transform={`scale(${way * scale} ${scale})`}>
      <path d={blob([[-76, 50], [0, 40], [80, 50], [60, 68], [0, 74], [-60, 68]])} fill={shade.shadow} opacity={0.16} />
      <Paper d="M-62 -22Q-66 -24 -62 22L0 24L-2 54Q40 30 74 0Q36 -34 -2 -56L0 -24Z" fill={palette.snow} lift={3} />
      <path d="M-46 -8L14 -7L13 -24Q34 -12 50 0Q34 14 13 24L14 8L-46 8Z" fill={palette.berry} />
    </g>
  )
})
