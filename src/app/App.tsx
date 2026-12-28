import { Component, useEffect, useState, type ReactNode } from 'react'
import { hush } from '../core/voice.ts'
import { startCountingPlay, useIsAsleep } from '../core/playtime.ts'
import { go, goInstead, HomeContext, usePlace, type Place } from '../core/route.ts'
import { findGame } from './registry.ts'
import { Start } from './Start.tsx'
import { findWorld, homeOf, leadTo } from './worlds.ts'

const CURTAIN_MS = 320

export function App() {
  const place = usePlace()
  const wanted = leadTo(place, useIsAsleep())
  const [shown, setShown] = useState(wanted)
  const changing = shown !== wanted

  useEffect(() => startCountingPlay(), [])
  useEffect(() => {
    if (place !== wanted) goInstead(wanted)
  }, [place, wanted])
  useEffect(() => {
    if (!changing) return
    hush()
    const id = window.setTimeout(() => setShown(wanted), CURTAIN_MS)
    return () => window.clearTimeout(id)
  }, [changing, wanted])

  const Here = findGame(shown.replace('/play/', ''))?.Play ?? findWorld(shown)?.Home ?? Start
  const home = homeOf(shown)
  return (
    <>
      <HomeContext.Provider value={home}>
        <GoHomeOnError key={shown} home={home}>
          <Here />
        </GoHomeOnError>
      </HomeContext.Provider>
      <div className="grain" />
      <div className="curtain" data-shut={changing || undefined} />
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
