import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { nightfall } from '../art/night.ts'
import { screenToStage, STAGE, type Point } from './geometry.ts'

export interface StageTools {
  /** Turns a pointer position on the screen into stage units. */
  toStage(clientX: number, clientY: number): Point
  /** Above everything else on the stage. A piece she's holding is drawn here. */
  top: SVGGElement | null
}

const StageContext = createContext<StageTools>({ toStage: (x, y) => ({ x, y }), top: null })

/** For components inside a Stage. */
export const useStage = () => useContext(StageContext)

const VIEW_BOX = `0 0 ${STAGE.width} ${STAGE.height}`

function Layer({ still, children }: { still?: boolean; children: ReactNode }) {
  return (
    <svg className={still ? 'layer layer-still' : 'layer'} viewBox={VIEW_BOX} aria-hidden={still}>
      {children}
    </svg>
  )
}

/** The backdrop again, in the colours it has at night. Fades in over the daytime one, and out again. */
function NightLayer({ light, on, fadeIn, children }: { light: string; on: boolean; fadeIn: boolean; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const [done] = useState(() => new WeakSet<Element>())
  useLayoutEffect(() => {
    if (root.current) nightfall(root.current, light, done)
  }, [light, done, children])
  return (
    <div ref={root} className={fadeIn ? 'layer layer-still fade arrive' : 'layer layer-still fade'} style={{ opacity: on ? 1 : 0 }}>
      <Layer>{children}</Layer>
    </div>
  )
}

export interface StageProps {
  /** Still scenery at the back. Drawn once, then left alone, so detail here is cheap. Fill BLEED with it. */
  backdrop?: ReactNode
  /**
   * Night falls on the backdrop: every paper in it takes on this light (MOONLIGHT from art/night, or a warm dark
   * colour indoors). Lit windows and lamps stay bright. Leave out for day.
   */
  night?: string
  /** 0 to 1. A plain see-through shade over the backdrop. It greys cream paper, so for evening use `night`. */
  dim?: number
  /** The colour the light falls to. Night blue unless a warm room wants something softer. */
  dimTo?: string
  /** Still scenery in front of the dimming. */
  scenery?: ReactNode
  /** Whole pictures that move as one, as <Cutout>s: each is its own layer, so moving it costs almost nothing. */
  cutouts?: ReactNode
  /** Everything that moves or can be touched. Keep it light: Safari redraws it on every frame of movement. */
  children: ReactNode
}

/** A 1600 × 1000 scene fitted to the screen, painted past its edges so there are no bars. */
export function Stage({ backdrop, night, dim = 0, dimTo, scenery, cutouts, children }: StageProps) {
  const root = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState<SVGGElement | null>(null)
  const tools = useMemo<StageTools>(
    () => ({
      toStage(clientX, clientY) {
        const box = root.current?.getBoundingClientRect()
        return box ? screenToStage(clientX, clientY, box) : { x: clientX, y: clientY }
      },
      top,
    }),
    [top],
  )
  const [beganDark] = useState(night !== undefined)
  // Kept through the fade back to day, then thrown away.
  const [light, setLight] = useState(night)
  if (night && night !== light) setLight(night)
  useEffect(() => {
    if (night || !light) return
    const id = window.setTimeout(() => setLight(undefined), 700)
    return () => window.clearTimeout(id)
  }, [night, light])
  return (
    <div className="stage" data-stage="" ref={root}>
      {backdrop && !(night && beganDark) && <Layer still>{backdrop}</Layer>}
      {backdrop && light && (
        <NightLayer light={light} on={night !== undefined} fadeIn={!beganDark}>
          {backdrop}
        </NightLayer>
      )}
      <div className="stage-dim" style={{ opacity: dim, background: dimTo }} />
      {scenery && <Layer still>{scenery}</Layer>}
      {cutouts}
      <StageContext.Provider value={tools}>
        <Layer>
          {children}
          <g ref={setTop} pointerEvents="none" data-top="" />
        </Layer>
      </StageContext.Provider>
    </div>
  )
}
