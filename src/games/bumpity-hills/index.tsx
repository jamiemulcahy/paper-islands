import { useCallback, useEffect, useState } from 'react'
import { HillsMap } from './HillsMap.tsx'
import { Race } from './Race.tsx'
import type { TrackId } from './sim/track.ts'

/** The same dip to dark as the rest of the site, for going between the map and a race. */
const DIP_MS = 320

interface Place {
  id: TrackId | null
  /** Changes every time, so doing a race again starts it afresh. */
  turn: number
}

export default function BumpityHills() {
  const [{ id, turn }, setPlace] = useState<Place>({ id: null, turn: 0 })
  const [next, setNext] = useState<Place | null>(null)
  const go = useCallback((to: TrackId | null) => setNext((was) => was ?? { id: to, turn: Date.now() }), [])
  useEffect(() => {
    if (!next) return
    const timer = window.setTimeout(() => {
      setPlace(next)
      setNext(null)
    }, DIP_MS)
    return () => window.clearTimeout(timer)
  }, [next])
  return (
    <>
      {id ? <Race key={turn} id={id} onHome={() => go(null)} onAgain={() => go(id)} /> : <HillsMap key={turn} onChoose={go} />}
      <div className="curtain" data-shut={next !== null || undefined} />
    </>
  )
}
