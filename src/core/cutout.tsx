import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { nightfall } from '../art/night.ts'
import { STAGE } from './geometry.ts'

/** Stage units to pixels, for things laid over the stage as their own layers. */
interface Fit {
  scale: number
  left: number
  top: number
}

export interface CutoutProps {
  x: number
  y: number
  scale?: number
  /** What to show of the drawing, around its own 0,0. Keep it snug: this is how much memory the layer takes. */
  box: { x: number; y: number; width: number; height: number }
  /** As for Stage. Changes at once, so do it behind a curtain. */
  night?: string
  /** On the element that moves, which turns and grows about the drawing's 0,0. */
  ref?: Ref<HTMLDivElement>
  className?: string
  /** Plain elements laid over the drawing. In them 1em is 100 of its units. */
  over?: ReactNode
  children: ReactNode
}

/**
 * A finished drawing that moves as one piece. The graphics chip slides it about without drawing it again, so it can
 * be as detailed as it likes. It catches no touches: put a <Tap> over it. Goes in Stage's `cutouts`.
 */
export function Cutout({ x, y, scale = 1, box, night, ref, className, over, children }: CutoutProps) {
  const root = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<Fit | null>(null)
  useLayoutEffect(() => {
    const measure = () => {
      const stage = root.current?.closest('[data-stage]')?.getBoundingClientRect()
      if (!stage) return
      const each = Math.min(stage.width / STAGE.width, stage.height / STAGE.height)
      setFit({ scale: each, left: (stage.width - STAGE.width * each) / 2, top: (stage.height - STAGE.height * each) / 2 })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const size = (fit?.scale ?? 0) * scale
  const style: CSSProperties = {
    left: (fit?.left ?? 0) + x * (fit?.scale ?? 0) + box.x * size,
    top: (fit?.top ?? 0) + y * (fit?.scale ?? 0) + box.y * size,
    width: box.width * size,
    height: box.height * size,
    fontSize: 100 * size,
    transformOrigin: `${-box.x * size}px ${-box.y * size}px`,
  }
  return (
    <div ref={root} className="cutout-place">
      <div ref={ref} className={className ? `cutout ${className}` : 'cutout'} style={style}>
        <Drawing key={night ?? 'day'} box={box} night={night}>
          {children}
        </Drawing>
        {over}
      </div>
    </div>
  )
}

function Drawing({ box, night, children }: Pick<CutoutProps, 'box' | 'night' | 'children'>) {
  const svg = useRef<SVGSVGElement>(null)
  const [done] = useState(() => new WeakSet<Element>())
  useLayoutEffect(() => {
    if (night && svg.current) nightfall(svg.current, night, done)
  }, [night, done, children])
  return (
    <svg ref={svg} className="layer" viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`} aria-hidden>
      {children}
    </svg>
  )
}
