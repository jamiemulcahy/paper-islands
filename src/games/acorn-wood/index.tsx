import { useCallback, useEffect, useMemo, useState } from 'react'
import { meadow } from './paths/meadow.ts'
import { stream } from './paths/stream.ts'
import { treetops } from './paths/treetops.ts'
import { savedWood, type PathId } from './saved.ts'
import type { Path } from './sim/trail.ts'
import { Walk } from './Walk.tsx'
import { WoodMap } from './WoodMap.tsx'

const PATHS = { meadow, treetops, stream } satisfies Record<PathId, () => Path>
/** The same dip to dark as the rest of the site, for going between the map and a path. */
const DIP_MS = 320

interface Place {
  id: PathId | null
  /** Where to carry on from, for a walk left half way. */
  from?: number
  /** Counts up, so doing a path again starts it afresh. */
  turn: number
}

export default function AcornWood() {
  const [place, setPlace] = useState<Place>({ id: null, turn: 0 })
  const [next, setNext] = useState<Place | null>(null)
  const go = useCallback((id: PathId | null, from?: number) => setNext((was) => was ?? { id, from, turn: Date.now() }), [])

  useEffect(() => {
    if (!next) return
    const timer = window.setTimeout(() => {
      setPlace(next)
      setNext(null)
    }, DIP_MS)
    return () => window.clearTimeout(timer)
  }, [next])

  const { id, from, turn } = place
  const path = useMemo(() => (id ? PATHS[id]() : null), [id])
  return (
    <>
      {id && path ? (
        <Walk key={turn} id={id} path={path} from={from} onHome={() => go(null)} onAgain={() => go(id)} />
      ) : (
        <WoodMap
          key={turn}
          onChoose={(chosen) => {
            const { walk } = savedWood.get()
            go(chosen, walk?.path === chosen ? walk.x : undefined)
          }}
        />
      )}
      <div className="curtain" data-shut={next !== null || undefined} />
    </>
  )
}
