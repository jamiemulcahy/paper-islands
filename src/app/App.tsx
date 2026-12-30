import { Component, useEffect, useState, type ReactNode } from 'react'
import { hush } from '../core/voice.ts'
import { startCountingPlay, useIsAsleep } from '../core/playtime.ts'
import { go, goInstead, HomeContext, usePlace, type Place } from '../core/route.ts'
import { findGame } from './registry.ts'
import { Start } from './Start.tsx'
import { arrivedByUpdate, isQuiet, renew, updateIsReady, useUpdateIsReady } from './update.ts'
import { findWorld, homeOf, leadTo } from './worlds.ts'

const CURTAIN_MS = 320

export function App() {
  const place = usePlace()
  const wanted = leadTo(place, useIsAsleep())
  const [shown, setShown] = useState(wanted)
  const changing = shown !== wanted
  /** An update waits for a moment she won't notice: the curtain is closing for it, or closed with nothing behind it. */
  const [renewal, setRenewal] = useState<'closing' | 'closed' | null>(null)
  const updateReady = useUpdateIsReady()
  /** An update left the curtain down. Open it once the new page is drawn. */
  const [opening, setOpening] = useState(arrivedByUpdate)

  useEffect(() => startCountingPlay(), [])
  useEffect(() => {
    if (place !== wanted) goInstead(wanted)
  }, [place, wanted])
  useEffect(() => {
    if (!changing) return
    hush()
    const id = window.setTimeout(() => {
      setShown(wanted)
      if (updateIsReady()) setRenewal('closed')
    }, CURTAIN_MS)
    return () => window.clearTimeout(id)
  }, [changing, wanted])

  // Never in a game or a hub, where she may be in the middle of something. Those wait for the next curtain.
  const mayRenewHere = updateReady && shown === '/' && !changing && !renewal
  useEffect(() => {
    if (!mayRenewHere) return
    const look = () => isQuiet() && setRenewal('closing')
    const now = window.setTimeout(look)
    const id = window.setInterval(look, 1000)
    return () => {
      window.clearTimeout(now)
      window.clearInterval(id)
    }
  }, [mayRenewHere])
  useEffect(() => {
    if (renewal === 'closing') {
      const id = window.setTimeout(() => setRenewal('closed'), CURTAIN_MS)
      return () => window.clearTimeout(id)
    }
    // By now the old place has closed and saved what it keeps.
    if (renewal === 'closed') void renew().then(() => setRenewal(null))
  }, [renewal])
  useEffect(() => {
    if (!opening) return
    const id = window.setTimeout(() => setOpening(false), 80)
    return () => window.clearTimeout(id)
  }, [opening])

  const Here = findGame(shown.replace('/play/', ''))?.Play ?? findWorld(shown)?.Home ?? Start
  const home = homeOf(shown)
  return (
    <>
      <HomeContext.Provider value={home}>
        <GoHomeOnError key={shown} home={home}>
          {renewal !== 'closed' && <Here />}
        </GoHomeOnError>
      </HomeContext.Provider>
      <div className="grain" />
      <div className="curtain" data-shut={changing || renewal !== null || opening || undefined} />
    </>
  )
}

/** If a game ever breaks, she just finds herself one step back. */
class GoHomeOnError extends Component<{ home: Place; children: ReactNode }, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  override componentDidCatch() {
    go(this.props.home)
  }
  override render() {
    return this.state.broken ? null : this.props.children
  }
}
