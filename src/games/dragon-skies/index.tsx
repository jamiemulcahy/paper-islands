import { useCallback, useEffect, useState } from 'react'
import { SkiesMap } from './SkiesMap.tsx'
import { Flying } from './Flying.tsx'
import type { FlightId } from './sim/flight.ts'

/** The same dip to dark as the rest of the site, for going between the map and a flight. */
const DIP_MS = 320

interface Place {
  id: FlightId | null
  /** Changes every time, so flying again starts it afresh. */
  turn: number
}

export default function DragonSkies() {
  const [{ id, turn }, setPlace] = useState<Place>({ id: null, turn: 0 })
  const [next, setNext] = useState<Place | null>(null)
  const go = useCallback((to: FlightId | null) => setNext((was) => was ?? { id: to, turn: Date.now() }), [])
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
      {id ? <Flying key={turn} id={id} onHome={() => go(null)} onAgain={() => go(id)} /> : <SkiesMap key={turn} onChoose={go} />}
      <div className="curtain" data-shut={next !== null || undefined} />
    </>
  )
}
