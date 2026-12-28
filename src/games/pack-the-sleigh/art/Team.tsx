import { memo, useEffect, useRef } from 'react'
import { useReducedMotion, type Point } from '../../../core/index.ts'
import { mix, shade } from '../../../art/palette.ts'
import { Halo } from '../../../art/scenery.tsx'
import { LOADS, type Load } from '../logic.ts'
import { Head, NECK, ReindeerBody } from './Reindeer.tsx'
import { HeapRow, Holes, Hull, Inner, Runners, Settled, SNOW_AT } from './Sleigh.tsx'

export const REINDEER = { x: 1404, y: SNOW_AT, scale: 0.96 } as const

/** Where the sleigh stops, far off on the hill, and how small it has become: far enough to be off, near enough to see what she packed. */
const HILLTOP = { x: 1040, y: 484, scale: 0.56 } as const
export const JOURNEY = 5200

/** The whole layer moves, not the drawing inside it: the iPad slides one finished picture instead of redrawing it. */
function useJourney(away: boolean) {
  const inside = useRef<SVGGElement>(null)
  const still = useReducedMotion()
  useEffect(() => {
    const layer = inside.current?.ownerSVGElement
    if (!away || !layer) return
    let ride: Animation | undefined
    const setOff = (from: number) => {
      const { clientWidth, clientHeight } = layer.parentElement ?? { clientWidth: 1600, clientHeight: 1000 }
      const unit = Math.min(clientWidth / 1600, clientHeight / 1000)
      // Puts the point on the snow under the sleigh at `to`, for a layer that scales about its middle.
      const pose = (to: Point, scale: number, lean = 0) =>
        `translate3d(${((to.x - 800) * unit).toFixed(1)}px, ${((to.y - 500 - scale * (SNOW_AT - 500)) * unit).toFixed(1)}px, 0) rotate(${lean}deg) scale(${scale})`
      const [start, end] = [pose({ x: 800, y: SNOW_AT }, 1), pose(HILLTOP, HILLTOP.scale)]
      ride?.cancel()
      ride = layer.animate(
        still
          ? [{ transform: start, opacity: 1 }, { transform: start, opacity: 0, offset: 0.12, easing: 'step-end' }, { transform: end, opacity: 0, offset: 0.14 }, { transform: end, opacity: 1, offset: 0.3 }, { transform: end, opacity: 1 }]
          : [
              { transform: start, easing: 'cubic-bezier(.5,0,.7,.6)' },
              { transform: pose({ x: 890, y: 684 }, 0.92, -1), offset: 0.28, easing: 'linear' },
              { transform: pose({ x: 1010, y: 590 }, 0.75, -3), offset: 0.58, easing: 'cubic-bezier(.3,.4,.4,1)' },
              { transform: end },
            ],
        { duration: JOURNEY, fill: 'both' },
      )
      ride.currentTime = from
    }
    const began = Date.now()
    const again = () => setOff(Date.now() - began) // The iPad was turned round.
    setOff(0)
    window.addEventListener('resize', again)
    return () => {
      window.removeEventListener('resize', again)
      ride?.cancel()
    }
  }, [away, still])
  return inside
}

export interface TeamProps {
  loads: readonly Load[]
  /** The current load is going into the back. */
  stowing: boolean
  /** Everything is in: the last load is drawn here, in its spaces, so it travels with the sleigh. */
  full: boolean
  away: boolean
  /** Add one for a nod. */
  nods: number
  /** Lamplight behind the reindeer, when it's the thing to tap. */
  glow: boolean
}

/** Sleigh and reindeer, in the scenery layer: nothing here is redrawn while she drags. */
export const Team = memo(function Team({ loads, stowing, full, away, nods, glow }: TeamProps) {
  const inside = useJourney(away)
  const still = useReducedMotion()
  const head = useRef<SVGGElement>(null)
  const seen = useRef(nods)
  useEffect(() => {
    if (seen.current === nods) return
    seen.current = nods
    if (still) return
    head.current?.animate(
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(9deg)', offset: 0.35 }, { transform: 'rotate(-2deg)', offset: 0.75 }, { transform: 'rotate(0deg)' }],
      { duration: 700, easing: 'ease-out' },
    )
  }, [nods, still])

  const current = loads[loads.length - 1]
  return (
    <g ref={inside}>
      <g className="fade" style={{ opacity: glow ? 1 : 0 }}>
        <Halo x={REINDEER.x + 20} y={450} r={250} strength={1.9} />
      </g>
      <Runners />
      <Inner />
      {loads.slice(0, LOADS - 1).map((load, i) => {
        const up = i < loads.length - 1 || stowing
        return (
          <g key={i} style={{ transform: `translate(0px, ${up ? 0 : 130}px)`, opacity: up ? 1 : 0, transition: still ? 'opacity 400ms' : 'transform 800ms ease-out' }}>
            <HeapRow load={load} row={i} />
          </g>
        )
      })}
      <path d={`M1240 470Q1300 500 ${REINDEER.x - 10} ${SNOW_AT - 176}`} fill="none" stroke={shade.woodDark} strokeWidth={9} strokeLinecap="round" />
      <path d={`M1226 520Q1300 552 ${REINDEER.x - 20} ${SNOW_AT - 160}`} fill="none" stroke={mix('ginger', 'plum', 0.75)} strokeWidth={9} strokeLinecap="round" />
      <Hull />
      {current && (
        <g className="fade" style={{ opacity: stowing ? 0 : 1 }}>
          <g key={loads.length} className="arrive">
            <Holes load={current} />
          </g>
        </g>
      )}
      {full && current && <Settled load={current} />}
      <g transform={`translate(${REINDEER.x} ${REINDEER.y}) scale(${REINDEER.scale})`}>
        <ReindeerBody />
        <g transform={`translate(${NECK[0]} ${NECK[1]})`}>
          {/* Looks back at what she's doing, then round to the front when it's time to go. */}
          <g className="piece" style={{ transform: `scale(${away ? 1 : -1}, 1)` }}>
            <g ref={head}>
              <Head />
            </g>
          </g>
        </g>
      </g>
    </g>
  )
})
