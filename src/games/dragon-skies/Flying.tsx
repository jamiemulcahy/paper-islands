import { useEffect, useRef, useState } from 'react'
import { useReducedMotion, type Point } from '../../core/index.ts'
import { Choices, Out, PressHand } from '../../core/moving.tsx'
import { Stage } from '../../core/stage.tsx'
import { COATS } from './art/dragon.ts'
import { FRIEND } from './art/toys.ts'
import { lines } from './lines.ts'
import { keepLamp, savedSkies } from './saved.ts'
import type { FlightId } from './sim/flight.ts'
import { flightOf } from './sim/flights.ts'
import { Sim, STEP, type Held } from './sim/sim.ts'
import { callOf, quietly, sound } from './sound.ts'
import { Controls, type PadName } from './view/pads.ts'
import { Scene, type Size } from './view/scene.ts'

/** Sharp enough on a Retina screen, and little more than half the work of full sharpness. */
const SHARPEST = 1.5
/** Learnt as she plays: on an iPad that can't keep up, everything is drawn a little softer from then on. */
let density = SHARPEST
/** She has found the flame pad, so it needn't be pointed out again. */
let puffed = false

const NOTHING_HELD: Held = { wing: false, flame: false }
/** Seconds without a press before the wing pad glows, and before the hand shows it again. */
const GLOW = 4
const SHOW = 11

/** For the browser tests: they look on through this, if they've put it there. */
interface Probe {
  sim: Sim
  scene: Scene
  controls: Controls
  costs: number[]
}

export function Flying({ id, onHome, onAgain }: { id: FlightId; onHome(): void; onAgain(): void }) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()
  const [ended, setEnded] = useState(false)
  const [hand, setHand] = useState<Point | null>(null)

  useEffect(() => {
    const [box, surface] = [root.current, canvas.current]
    if (!box || !surface) return
    quietly()
    const flight = flightOf(id)
    const size = (): Size => ({ w: Math.max(1, box.clientWidth), h: Math.max(1, box.clientHeight), density: Math.min(window.devicePixelRatio || 1, density) })
    const sim = new Sim(flight)
    const scene = new Scene(surface, flight, COATS[savedSkies.get().coat] ?? COATS[0], still, size())
    const controls = new Controls()
    controls.layout = scene.pads
    const detach = controls.attach(box)
    const probe = (window as unknown as { skiesProbe?: Partial<Probe> }).skiesProbe
    const costs: number[] = []
    if (probe) Object.assign(probe, { sim, scene, controls, costs })

    let [frame, last, owed, pads, slow, steady] = [0, 0, 0, 1, 16, 0]
    let [resized, over, kept, shownFlame] = [false, false, false, false]
    let showing: PadName | null = null

    const show = (pad: PadName | null) => {
      if (showing === pad) return
      showing = pad
      setHand(pad && { ...scene.pads[pad] })
    }
    /** Which pad to point out, if she's waiting for something. */
    const help = () => {
      const { mode, idle, since } = sim
      if (mode === 'ready') {
        scene.glow = idle > 0.7 ? 'wing' : null
        if ((idle > 1.6 && idle < 5) || (idle > SHOW && idle % SHOW < 3)) show('wing')
      } else if (mode === 'wait') {
        scene.glow = 'flame'
        if (since > 1.6) show('flame')
      } else if (mode === 'fly' && idle > GLOW && sim.vx < 40) {
        scene.glow = 'wing'
        if (idle > SHOW && idle < SHOW + 1) show('wing')
      } else {
        // The first time there's something ahead worth puffing at.
        const soon = mode === 'fly' && !puffed && flight.things.some((t, i) => t.kind !== 'gem' && t.kind !== 'hoop' && t.kind !== 'cloud' && (sim.touched[i] ?? -1) < 0 && t.x - sim.x > 60 && t.x - sim.x < 700)
        scene.glow = soon ? 'flame' : null
        if (soon && !shownFlame) {
          shownFlame = true
          show('flame')
        }
      }
    }
    controls.onPress = (pad) => {
      if (pad === 'flame') puffed = true
      if (showing === 'wing' || showing === pad) show(null)
    }
    controls.onTouch = (x, y) => {
      const hit = over ? null : scene.touch(x, y, sim)
      if (hit === 'toast') callOf('toastie')
      else if (hit !== null && ['mallow', 'balloon'].includes(flight.things[hit]?.kind ?? '')) callOf(FRIEND[id])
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
      const read = controls.read()
      const held = sim.steering || sim.mode === 'wait' ? read : NOTHING_HELD
      owed += dt
      while (owed >= STEP) {
        owed -= STEP
        sim.step(held)
      }
      for (const event of sim.events) {
        sound(event, sim.time, FRIEND[id])
        scene.react(event, sim)
      }
      sim.events.length = 0
      // The moment it's lit it's hers, even if she leaves before the end.
      if (sim.mode === 'lit' && !kept) {
        kept = true
        show(null)
        keepLamp(id, sim.panes)
      }
      help()
      const shown = sim.steering || sim.mode === 'wait' ? 1 : 0
      pads += (shown - pads) * (1 - Math.exp(-dt * 5))
      scene.draw(sim, owed / STEP, dt, held, pads)
      if (sim.done && !over) {
        over = true
        setEnded(true)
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
      if (probe && costs.length < 40_000) costs.push(scene.cost)
    }
    const start = () => {
      last = 0
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(run)
    }
    const away = () => {
      if (document.hidden) cancelAnimationFrame(frame)
      else {
        // iPadOS may have thrown the pictures away while she was elsewhere, without a word. So draw them all again.
        scene.build(size())
        start()
      }
    }
    const turned = () => {
      resized = true
    }
    const restored = () => scene.build(size())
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
      detach()
      scene.dispose()
    }
  }, [id, still])

  return (
    <>
      <div className="stage" data-stage="" data-flight={id} ref={root}>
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
