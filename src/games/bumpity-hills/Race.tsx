import { useEffect, useRef, useState } from 'react'
import { useReducedMotion, type Point } from '../../core/index.ts'
import { Choices, Out, PressHand } from '../../core/moving.tsx'
import { Stage } from '../../core/stage.tsx'
import { PAINTS } from './art/cars.ts'
import { lines } from './lines.ts'
import { PhotoCard } from './PhotoCard.tsx'
import { keepPhoto, savedHills } from './saved.ts'
import { Sim, STEP, type Held } from './sim/sim.ts'
import type { TrackId } from './sim/track.ts'
import { trackOf } from './sim/tracks.ts'
import { callOf, quietly, sound } from './sound.ts'
import { Controls, type PadName } from './view/pads.ts'
import { Scene, type Size } from './view/scene.ts'

/** Sharp enough on a Retina screen, and little more than half the work of full sharpness. */
const SHARPEST = 1.5
/** Learnt as she plays: on an iPad that can't keep up, everything is drawn a little softer from then on. */
let density = SHARPEST
/** She has found the hop pad, so it needn't be pointed out again. */
let hopped = false

/** Seconds without a press before the go pad glows, and before the hand shows it. */
const GLOW = 5
const SHOW = 11
const NOTHING_HELD: Held = { go: false, hop: false }

/** For the browser tests: they look on through this, if they've put it there. */
interface Probe {
  sim: Sim
  scene: Scene
  controls: Controls
  costs: number[]
}

export function Race({ id, onHome, onAgain }: { id: TrackId; onHome(): void; onAgain(): void }) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()
  const [ended, setEnded] = useState(false)
  const [hand, setHand] = useState<Point | null>(null)

  useEffect(() => {
    const [box, surface] = [root.current, canvas.current]
    if (!box || !surface) return
    quietly()
    const { car, paints, pace } = savedHills.get()
    const track = trackOf(id)
    const size = (): Size => ({ w: Math.max(1, box.clientWidth), h: Math.max(1, box.clientHeight), density: Math.min(window.devicePixelRatio || 1, density) })
    const sim = new Sim(track, pace)
    const scene = new Scene(surface, track, { car, paint: PAINTS[paints[car]] ?? PAINTS[0] }, still, size())
    const controls = new Controls()
    controls.layout = scene.pads
    const detach = controls.attach(box)
    const probe = (window as unknown as { hillsProbe?: Partial<Probe> }).hillsProbe
    const costs: number[] = []
    if (probe) Object.assign(probe, { sim, scene, controls, costs })

    let [frame, last, owed, pads, slow, steady] = [0, 0, 0, 1, 16, 0]
    let [resized, over, kept] = [false, false, false]
    let showing: PadName | null = null
    let shownHop = false

    const show = (pad: PadName | null) => {
      if (showing === pad) return
      showing = pad
      setHand(pad && { ...scene.pads[pad] })
    }
    /** Which pad to point out, if she's waiting for something. */
    const help = (held: Held) => {
      const { her } = sim
      if (held.hop) hopped = true
      if (sim.mode === 'ready') {
        scene.glow = sim.idle > 0.7 ? 'go' : null
        if ((sim.idle > 1.6 && sim.idle < 5) || (sim.idle % SHOW > 0 && sim.idle > SHOW && sim.idle % SHOW < 3)) show('go')
        return
      }
      if (sim.idle > GLOW && her.vx < 40) {
        scene.glow = 'go'
        if (sim.idle > SHOW && sim.idle < SHOW + 1) show('go')
        return
      }
      const soon = !hopped && her.grounded && track.things.some((t) => (t.kind === 'block' || t.kind === 'puddle') && t.x - her.x > 40 && t.x - her.x < 640)
      scene.glow = soon ? 'hop' : null
      if (soon && !shownHop && track.things.some((t) => t.kind === 'block' && Math.abs(t.x - her.x) < 640)) {
        shownHop = true
        show('hop')
      }
    }
    controls.onPress = () => {
      if (showing === 'go' || hopped) show(null)
    }
    controls.onTouch = (x, y) => {
      const hit = scene.touch(x, y, sim)
      if (!hit || over) return false
      if ('car' in hit) {
        sim.toot(hit.car)
        return hit.car > 0 // Her own horn is on the way to going, so that press does both.
      }
      const thing = track.things[hit.critter]
      if (thing?.kind === 'critter') callOf(thing.who)
      scene.cheer(hit.critter)
      return true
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
      const held = sim.mode === 'finish' ? NOTHING_HELD : controls.read()
      owed += dt
      while (owed >= STEP) {
        owed -= STEP
        sim.step(held)
      }
      for (const event of sim.events) {
        const thing = event.kind === 'critter' ? track.things[event.n] : undefined
        sound(event, sim.time, thing?.kind === 'critter' ? thing.who : undefined)
        scene.react(event, sim)
      }
      sim.events.length = 0
      if (sim.mode === 'finish') {
        scene.glow = null
        show(null)
      } else help(held)
      if (sim.cheering >= 0 && !kept) {
        kept = true
        keepPhoto(id, sim.order, sim.dirt > 0)
      }
      pads += ((sim.mode === 'finish' ? 0 : 1) - pads) * (1 - Math.exp(-dt * 5))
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

  const photo = ended ? savedHills.get().photos[id] : null
  return (
    <>
      <div className="stage" data-stage="" data-race={id} ref={root}>
        <canvas ref={canvas} className="layer" />
      </div>
      {(hand || ended) && (
        <div style={{ pointerEvents: ended ? 'auto' : 'none' }}>
          <Stage>
            {hand && !ended && <PressHand at={hand} done={() => setHand(null)} />}
            {photo && (
              <g className="arrive" transform="translate(800 215) rotate(-3)">
                <PhotoCard id={id} photo={photo} />
              </g>
            )}
            {ended && <Choices goodbye={lines.goodbye} onAgain={onAgain} onHome={onHome} />}
          </Stage>
        </div>
      )}
      {!ended && <Out onHome={onHome} />}
    </>
  )
}
