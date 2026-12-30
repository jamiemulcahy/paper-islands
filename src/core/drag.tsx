import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Halo } from '../art/scenery.tsx'
import { burst } from './answers.tsx'
import { playSound } from './audio.ts'
import { clamp, distance, MIN_TARGET, type Point } from './geometry.ts'
import { jolt, prefersReducedMotion, tween, type JoltName } from './motion.ts'
import { claimPointer, releasePointer } from './pointer.ts'
import { useStage, type StageTools } from './stage.tsx'

/** Where a piece rests. The game owns this; the piece glides to it whenever it changes. */
export interface Pose extends Point {
  scale?: number
  rotate?: number
}

export interface DragOptions {
  /**
   * She has let go of piece `id` at `at`. If that's a good place, change the piece's pose in your state and
   * return true: it glides there. Otherwise return false: it drifts softly back to where it was.
   */
  onDrop(id: string, at: Point): boolean
  /** She has picked a piece up. */
  onPick?(id: string): void
  /** Called as the piece moves, and with null when it's let go. For lighting up the space underneath. */
  onMove?(id: string, at: Point | null): void
}

export interface Held {
  id: string
  /** 'drag': under her finger. 'carry': picked up with a tap, waiting for the second tap. */
  mode: 'drag' | 'carry'
}

export interface DragState {
  /** The piece in her hand, if any. */
  held: Held | null
  /** The last piece touched, once it has come to rest. `inFront` draws it last, so it lies on top of the others. */
  frontId: string | null
  /** In her hand or still gliding to rest: drawn on top of everything, in the order they were picked up. */
  raised: readonly string[]
}
const AT_REST: DragState = { held: null, frontId: null, raised: [] }

/** Milliseconds. */
const LONGEST_GLIDE = 600

/** A press that travels less than this is a tap. Small hands wobble. */
const TAP_SLOP = 26

interface Registered {
  moveTo(at: Point): void
  position(): Point
  /** False while the piece is `disabled`: it can't be picked up by any route. */
  ready(): boolean
  /** Half its width. */
  reach(): number
}

class DragController {
  private options: DragOptions = { onDrop: () => false }
  private onChange: (state: DragState) => void = () => undefined
  private frontId: string | null = null
  private raised: string[] = []
  private settled = new Set<string>()
  private pieces = new Map<string, Registered>()
  private stage: StageTools | null = null
  private held: Held | null = null
  /** Let go, but not yet at rest: whether it was taken where she put it, and where that was. */
  private falling = new Map<string, { taken: boolean; at: Point }>()
  private pointer: number | null = null
  private start: Point = { x: 0, y: 0 }
  private grip: Point = { x: 0, y: 0 }
  private travelled = false
  /** Pressing the piece she is already carrying: lifting off without moving puts it back. */
  private again = false
  /** A mouse has led the carried piece away from its resting place. */
  private led = false

  update(options: DragOptions, onChange: (state: DragState) => void): void {
    this.options = options
    this.onChange = onChange
  }

  register(id: string, piece: Registered): () => void {
    this.pieces.set(id, piece)
    return () => {
      this.pieces.delete(id)
      // The game took it away as she put it down, into a bowl or onto the baby. That shows where she let go.
      const fall = this.falling.get(id)
      this.falling.delete(id)
      if (fall?.taken) burst(fall.at, { r: piece.reach() })
      this.settled.delete(id)
      this.raised = this.raised.filter((other) => other !== id)
      if (this.held?.id === id) this.cancel()
    }
  }

  attach(): () => void {
    window.addEventListener('pointerdown', this.down, true)
    window.addEventListener('pointermove', this.move)
    window.addEventListener('pointerup', this.up)
    window.addEventListener('pointercancel', this.lost)
    window.addEventListener('blur', this.cancel)
    document.addEventListener('visibilitychange', this.cancel)
    return () => {
      window.removeEventListener('pointerdown', this.down, true)
      window.removeEventListener('pointermove', this.move)
      window.removeEventListener('pointerup', this.up)
      window.removeEventListener('pointercancel', this.lost)
      window.removeEventListener('blur', this.cancel)
      document.removeEventListener('visibilitychange', this.cancel)
      this.cancel()
    }
  }

  begin(event: Pick<PointerEvent, 'pointerId' | 'isPrimary' | 'clientX' | 'clientY' | 'target'>, id: string, stage: StageTools): void {
    const piece = this.pieces.get(id)
    if (!piece?.ready() || !claimPointer(event)) return
    this.again = this.held?.id === id
    this.stage = stage
    this.pointer = event.pointerId
    this.start = stage.toStage(event.clientX, event.clientY)
    const at = piece.position()
    this.grip = { x: at.x - this.start.x, y: at.y - this.start.y }
    this.travelled = false
    this.led = false
    try {
      // Keeps a mouse drag alive outside the window.
      if (event.target instanceof Element) event.target.closest('svg')?.setPointerCapture(event.pointerId)
    } catch {
      // The pointer has already gone. The up or cancel event tidies up.
    }
    this.settled.delete(id)
    this.falling.delete(id)
    this.raised = [...this.raised.filter((other) => other !== id), id]
    this.setHeld({ id, mode: 'drag' })
    if (!this.again) {
      playSound('pick')
      this.options.onPick?.(id)
    }
  }

  private setHeld(held: Held | null): void {
    this.held = held
    this.tidy()
    this.onChange({ held, frontId: this.frontId, raised: this.raised })
  }

  /** It has arrived. True if this is where she put it, false if it came back, null if she never let go of it. */
  land(id: string): boolean | null {
    const fall = this.falling.get(id)
    this.falling.delete(id)
    return fall?.taken ?? null
  }

  /** A raised piece has finished its glide. */
  settle(id: string): void {
    if (this.held?.id === id || !this.raised.includes(id)) return
    this.settled.add(id)
    if (this.tidy()) this.onChange({ held: this.held, frontId: this.frontId, raised: this.raised })
  }

  /**
   * Puts settled pieces back among the others, the latest on top. That moves them in the page, and old iPadOS may
   * cancel a touch whose piece is moved, so it never happens while a finger is dragging.
   */
  private tidy(): boolean {
    if (this.held?.mode === 'drag' || this.settled.size === 0) return false
    this.frontId = [...this.raised].reverse().find((id) => this.settled.has(id)) ?? this.frontId
    this.raised = this.raised.filter((id) => !this.settled.has(id))
    this.settled.clear()
    return true
  }

  private place(event: PointerEvent): Point {
    return this.stage?.toStage(event.clientX, event.clientY) ?? { x: 0, y: 0 }
  }

  /** While a piece is carried, the next touch puts it down. */
  private down = (event: PointerEvent) => {
    if (this.held?.mode !== 'carry' || !(event.target instanceof Element)) return
    const target = event.target
    if (!target.closest('[data-stage]') || target.closest('[data-corner]')) return
    // A switch or a toy: put the piece back and let that have the touch. But the baby and the bin take what she's holding.
    if (target.closest('[data-tap=""][aria-disabled="false"]')) return this.cancel()
    const { id } = this.held
    const pieceAt = (element: Element) => element.closest('[data-piece]')?.getAttribute('data-piece')
    if (pieceAt(target) === id && !this.led) return // begin() takes over, so she can also drag it from here.
    // This touch is used up, unless it lands on a different piece: then it swaps to that one.
    event.stopPropagation()
    if (this.drop(id, this.place(event)) || !this.stage) return
    const other = document.elementsFromPoint(event.clientX, event.clientY).map(pieceAt).find((name) => name && name !== id && this.pieces.get(name)?.ready())
    if (other) this.begin(event, other, this.stage)
  }

  private move = (event: PointerEvent) => {
    if (!this.held) return
    const pointer = this.place(event)
    if (this.held.mode === 'carry') {
      // A mouse can lead a carried piece. A finger can't hover, so on the iPad it waits where it is.
      if (event.pointerType === 'mouse' && (this.led || distance(pointer, this.start) > TAP_SLOP)) {
        this.led = true
        this.moveTo(pointer)
      }
      return
    }
    if (event.pointerId !== this.pointer) return
    if (!this.travelled && distance(pointer, this.start) < TAP_SLOP) return
    this.travelled = true
    this.moveTo({ x: pointer.x + this.grip.x, y: pointer.y + this.grip.y })
  }

  private moveTo(at: Point): void {
    if (!this.held) return
    this.pieces.get(this.held.id)?.moveTo(at)
    this.options.onMove?.(this.held.id, at)
  }

  private up = (event: PointerEvent) => {
    if (!this.held || event.pointerId !== this.pointer) return
    this.pointer = null
    releasePointer(event.pointerId)
    const { id } = this.held
    if (this.travelled) {
      const pointer = this.place(event)
      this.drop(id, { x: pointer.x + this.grip.x, y: pointer.y + this.grip.y })
    } else if (this.again) this.cancel()
    else this.setHeld({ id, mode: 'carry' })
  }

  private lost = (event: PointerEvent) => {
    if (event.pointerId === this.pointer) this.cancel()
  }

  private drop(id: string, at: Point): boolean {
    this.options.onMove?.(id, null)
    const accepted = this.options.onDrop(id, at)
    playSound(accepted ? 'place' : 'drift')
    this.falling.set(id, { taken: accepted, at })
    this.setHeld(null)
    return accepted
  }

  /** Lets go without dropping: the piece drifts back. */
  cancel = () => {
    if (!this.held) return
    this.options.onMove?.(this.held.id, null)
    if (this.pointer !== null) releasePointer(this.pointer)
    this.pointer = null
    this.falling.set(this.held.id, { taken: false, at: this.start })
    this.setHeld(null)
  }
}

export interface Drag extends DragState {
  controller: DragController
}

/** Drag, or tap to pick up and tap to put down. Pair it with <Draggable>. */
export function useDrag(options: DragOptions): Drag {
  const [controller] = useState(() => new DragController())
  const [state, setState] = useState(AT_REST)
  useLayoutEffect(() => {
    controller.update(options, (next) => setState(next))
  })
  useEffect(() => controller.attach(), [controller])
  return { ...state, controller }
}

/** The same pieces, with the one last touched at the end, so it comes to rest on top. */
export function inFront<T extends { id: string }>(pieces: readonly T[], frontId: string | null): T[] {
  const front = pieces.find((piece) => piece.id === frontId)
  return front ? [...pieces.filter((piece) => piece !== front), front] : [...pieces]
}

export interface DraggableProps {
  drag: Drag
  id: string
  pose: Pose
  label: string
  /** Width of the touchable circle. Never smaller than MIN_TARGET unless pieces would overlap. */
  size?: number
  /** Scale while held, on top of the pose's own scale. */
  lift?: number
  /** Fade in when first drawn, for a piece that refills a tray. */
  arrive?: boolean
  /** How it comes to rest: a soft squash, or a swing for something hung up by its top. */
  rest?: 'land' | 'swing'
  disabled?: boolean
  /** The piece, drawn around 0,0. */
  children: ReactNode
}

export function Draggable(props: DraggableProps) {
  const { drag, id, pose, label, size = MIN_TARGET, lift = 1.14, arrive, rest = 'land', disabled = false, children } = props
  const { controller } = drag
  const stage = useStage()
  const element = useRef<SVGGElement>(null)
  /** The copy drawn on top while it's raised. */
  const copy = useRef<SVGGElement>(null)
  const at = useRef<Point | null>(null)
  const stopGlide = useRef<() => void>(() => undefined)
  const ready = useRef(!disabled)
  const reach = useRef(size / 2)
  /** The drawing, once in its place and once in the copy on top: whichever shows, she sees it move. */
  const drawn = useRef(new Set<SVGGElement>())
  const held = drag.held?.id === id
  const raised = stage.top !== null && drag.raised.includes(id)
  const { x, y, scale = 1, rotate = 0 } = pose

  const put = useCallback((point: Point) => {
    at.current = point
    const place = `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`
    element.current?.setAttribute('transform', place)
    copy.current?.setAttribute('transform', place)
  }, [])
  useLayoutEffect(() => {
    if (raised && at.current) put(at.current) // The copy has just been made.
  }, [raised, put])
  useLayoutEffect(() => {
    ready.current = !disabled
    reach.current = size / 2
  }, [disabled, size])
  useLayoutEffect(() => {
    const moveTo = (point: Point) => {
      stopGlide.current()
      put(point)
    }
    return controller.register(id, { moveTo, position: () => at.current ?? { x: 0, y: 0 }, ready: () => ready.current, reach: () => reach.current })
  }, [controller, id, put])

  const collect = useCallback((element: SVGGElement | null) => {
    const all = drawn.current
    if (!element) return
    all.add(element)
    return () => void all.delete(element)
  }, [])
  const move = useCallback((name: JoltName) => drawn.current.forEach((element) => jolt(element, name)), [])
  const carried = held && drag.held?.mode === 'carry'
  useEffect(() => {
    if (carried) move('ready')
  }, [carried, move])

  useLayoutEffect(() => {
    if (held) return stopGlide.current()
    const show = put
    const from = at.current
    if (!from) {
      // Done here rather than with a CSS class: being moved to the front would replay a CSS animation.
      if (arrive) element.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' })
      return show({ x, y })
    }
    const arrived = () => {
      const taken = controller.land(id)
      if (taken === null) return
      if (taken) burst({ x, y }, { r: reach.current })
      move(taken || rest === 'swing' ? rest : 'rock')
    }
    const gap = distance(from, { x, y })
    if (gap < 1) {
      show({ x, y })
      return arrived()
    }
    const ms = prefersReducedMotion() ? 160 : clamp(260 + gap * 0.4, 260, LONGEST_GLIDE)
    stopGlide.current = tween(ms, (t) => show({ x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t }), arrived)
    return () => stopGlide.current()
  }, [held, x, y, arrive, rest, put, move, controller, id])
  useEffect(() => {
    if (held || !raised) return
    const id2 = window.setTimeout(() => controller.settle(id), LONGEST_GLIDE + 20)
    return () => window.clearTimeout(id2)
  }, [held, raised, x, y, controller, id])

  const size2 = Math.max(size, 1) / 2
  const resting = `rotate(${rotate}deg) scale(${scale})`
  const look = (
    <>
      <g className="fade" style={{ opacity: carried ? 1 : 0 }}>
        <Halo x={0} y={0} r={size2 * 1.35} strength={1.4} />
      </g>
      <Lifting from={resting} to={held ? `rotate(0deg) scale(${scale * lift})` : resting} rises={raised}>
        <g ref={collect}>{children}</g>
      </Lifting>
    </>
  )
  return (
    <g ref={element}>
      <g
        className={disabled ? undefined : 'tappable'}
        data-piece={id}
        data-held={held ? drag.held?.mode : undefined}
        role="button"
        aria-label={label}
        aria-disabled={disabled}
        onPointerDown={disabled ? () => move('rock') : (event) => controller.begin(event, id, stage)}
      >
        {/* Kept here, unseen, while the copy is on top: this is what her finger landed on, so it must stay put. */}
        <g opacity={raised ? 0 : undefined}>{look}</g>
        <circle r={size2} fill="transparent" />
      </g>
      {raised &&
        stage.top &&
        createPortal(
          <g ref={copy} data-raised={id}>
            {look}
          </g>,
          stage.top,
        )}
    </g>
  )
}

/** The part that grows as it's lifted. A copy made at that moment starts from how the piece was lying. */
function Lifting({ from, to, rises, children }: { from: string; to: string; rises: boolean; children: ReactNode }) {
  const element = useRef<SVGGElement>(null)
  const [start] = useState(rises ? { from, to } : null)
  useLayoutEffect(() => {
    if (start === null || prefersReducedMotion()) return
    const rise = element.current?.animate([{ transform: start.from }, { transform: start.to }], { duration: 260, easing: 'ease-out' })
    return () => rise?.cancel()
  }, [start])
  return (
    <g ref={element} className="piece" style={{ transform: to }}>
      {children}
    </g>
  )
}
