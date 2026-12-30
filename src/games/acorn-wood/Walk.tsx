import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../core/index.ts'
import { Choices, Out, PressHand } from '../../core/moving.tsx'
import { Stage } from '../../core/stage.tsx'
import { lines } from './lines.ts'
import { findGolden, growTree, keepWalk, type PathId } from './saved.ts'
import { Sim, STEP } from './sim/sim.ts'
import type { Path } from './sim/trail.ts'
import { quietly, sound } from './sound.ts'
import { Controls, type PadName, type Spot } from './view/pads.ts'
import { Scene } from './view/scene.ts'

/** Sharp enough on a Retina screen, and little more than half the work of full sharpness. */
const SHARPEST = 1.5
/** Learnt as she plays: on an iPad that can't keep up, everything is drawn a little softer from then on. */
let density = SHARPEST

/** Seconds without a press before the right pad glows, and before the hand shows it. */
const GLOW = 6
const SHOW = 12

/** For the browser tests: they look on through this, if they've put it there. */
interface Probe {
  sim: Sim
  scene: Scene
  controls: Controls
  gaps: number[]
  costs: number[]
}

export interface WalkProps {
  id: PathId
  path: Path
  from?: number
  onHome(): void
  onAgain(): void
}

export function Walk({ id, path, from, onHome, onAgain }: WalkProps) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()
  const [ended, setEnded] = useState(false)
  const [hand, setHand] = useState<Spot & { pad: PadName } | null>(null)
  const [first] = useState(from)

  useEffect(() => {
    const [box, surface] = [root.current, canvas.current]
    if (!box || !surface) return
    quietly()
    const size = () => ({ w: Math.max(1, box.clientWidth), h: Math.max(1, box.clientHeight), density: Math.min(window.devicePixelRatio || 1, density) })
    const sim = new Sim(path, first)
    const scene = new Scene(surface, path, still, size())
    const controls = new Controls()
    controls.layout = scene.pads
    const detach = controls.attach(box)
    const probe = (window as unknown as { woodProbe?: Partial<Probe> }).woodProbe
    const gaps: number[] = []
    const costs: number[] = []
    if (probe) Object.assign(probe, { sim, scene, controls, gaps, costs })

    let frame = 0
    let last = 0
    let owed = 0
    let pads = 1
    let slow = 16
    let steady = 0
    let resized = false
    let kept = 0
    let showing = false
    let over = false
    let jumped = false
    let lesson: PadName | null = null
    /** Seconds she has held on to her leaf, or held the great leaf up. Once she knows how, nothing more is shown. */
    let floated = 0
    let sinking = 0

    const hideHand = () => {
      if (!showing) return
      showing = false
      setHand(null)
    }
    /** Which pad to point out, if she's waiting for something. */
    const help = (dt: number, held: boolean) => {
      const falling = sim.mode === 'free' && !sim.grounded && sim.vy > 0
      if (sim.mode === 'fly' || (falling && path.mood === 'treetops')) {
        if (held) floated += dt
        sinking = held ? 0 : sinking + dt
        // Hold on: the jump pad glows as she comes down, until she has the knack of it.
        if (floated < 1.2 && (falling || sinking > 0.7)) scene.glow = held ? null : 'jump'
        if (sim.mode === 'fly' && floated < 0.6 && sinking > 2 && !showing) {
          showing = true
          setHand({ ...scene.pads.jump, pad: 'jump' })
        }
        if (held) hideHand()
        return
      }
      if (sim.mode !== 'free' || !sim.grounded) return
      // Stopped by something she hasn't yet learnt to jump.
      const stuck = sim.pushing > 1.1 || (sim.idle > 2 && !jumped && sim.x > path.start.x + 1200)
      lesson = sim.idle > GLOW || stuck || (sim.x === sim.px && sim.time < 9 && sim.idle > 0.8 && sim.x < path.start.x + 40) ? (stuck || (sim.idle > GLOW && jumped === false && sim.x > path.start.x + 1200) ? 'jump' : 'right') : null
      scene.glow = lesson
      const show = sim.idle > SHOW || (stuck && sim.pushing > 2.4) || (lesson === 'right' && sim.time > 1.4 && sim.time < 6 && sim.x < path.start.x + 40)
      if (show && lesson && !showing) {
        showing = true
        const spot = scene.pads[lesson]
        setHand({ ...spot, pad: lesson })
      }
    }
    controls.onPress = () => {
      scene.glow = null
      hideHand()
    }

    const run = (now: number) => {
      frame = requestAnimationFrame(run)
      const gap = last ? now - last : 1000 / 60
      last = now
      if (resized) {
        resized = false
        scene.resize(size())
        controls.layout = scene.pads
      }
      // A long pause isn't play: carry on from where she was.
      const dt = Math.min(gap, 100) / 1000
      const held = controls.read(scene.onScreen(sim.x, sim.y - 60))
      owed += dt
      while (owed >= STEP) {
        owed -= STEP
        sim.step(over ? { dir: 0, jump: false } : held)
      }
      for (const event of sim.events) {
        const thing = event.kind === 'critter' ? path.things[event.n] : undefined
        sound(event.kind, event.n, sim.time, thing?.kind === 'critter' ? thing.note : undefined)
        scene.react(event, sim)
        if (event.kind === 'golden') findGolden(id, event.n)
        else if (event.kind === 'jump') jumped = true
        else if (event.kind === 'plant') growTree(id)
      }
      sim.events.length = 0
      if (sim.mode === 'plant') scene.glow = null
      else help(dt, held.jump)
      pads += ((sim.mode === 'plant' || sim.mode === 'ride' ? 0 : 1) - pads) * (1 - Math.exp(-dt * 5))
      scene.draw(sim, owed / STEP, dt, held, pads)

      if (sim.done && !over) {
        over = true
        setEnded(true)
      }
      if (sim.time - kept > 8 && sim.mode === 'free' && sim.grounded) {
        kept = sim.time
        keepWalk(id, sim.x)
      }
      // A second or two of dropped frames, well after the start: draw a little softer.
      if (gap < 250 && sim.time > 3) {
        slow += (gap - slow) * 0.03
        steady += gap
        if (steady > 1500 && slow > 21 && density > 1) {
          density = density > 1.25 ? 1.25 : 1
          steady = 0
          slow = 16
          resized = true
        }
      }
      if (probe && gaps.length < 40_000) {
        gaps.push(gap)
        costs.push(scene.cost)
      }
    }
    const start = () => {
      last = 0
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(run)
    }
    const away = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame)
        if (sim.mode !== 'plant') keepWalk(id, sim.x)
      } else {
        // iPadOS may have thrown the pictures away while she was elsewhere, without a word. So draw them all again.
        scene.build()
        start()
      }
    }
    const turned = () => {
      resized = true
    }
    const restored = () => scene.build()
    document.addEventListener('visibilitychange', away)
    window.addEventListener('pageshow', turned)
    window.addEventListener('resize', turned)
    window.addEventListener('orientationchange', turned)
    surface.addEventListener('contextrestored', restored)
    start()
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', away)
      window.removeEventListener('pageshow', turned)
      window.removeEventListener('resize', turned)
      window.removeEventListener('orientationchange', turned)
      surface.removeEventListener('contextrestored', restored)
      if (sim.mode !== 'plant') keepWalk(id, sim.x)
      detach()
      scene.dispose()
    }
  }, [id, path, still, first])

  return (
    <>
      <div className="stage" data-stage="" data-wood={id} ref={root}>
        <canvas ref={canvas} className="layer" />
      </div>
      {(hand || ended) && (
        <div style={{ pointerEvents: ended ? 'auto' : 'none' }}>
          <Stage>
            {hand && !ended && <PressHand at={hand} done={() => setHand(null)} />}
            {ended && <Choices goodbye={lines.goodbye} onAgain={onAgain} onHome={onHome} />}
          </Stage>
        </div>
      )}
      {!ended && <Out onHome={onHome} />}
    </>
  )
}
