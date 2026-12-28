import { createContext, useContext, useSyncExternalStore } from 'react'

/**
 * Where she is: '/' is the start page, '/world/<id>' a world's own hub, '/play/<id>' a game. Kept in the hash, so the
 * site runs from any folder and never leaves the Home Screen app.
 */
export type Place = '/' | `/world/${string}` | `/play/${string}`

export function parseHash(hash: string): Place {
  return (/^#(\/(?:world|play)\/[a-z0-9-]+)$/.exec(hash)?.[1] ?? '/') as Place
}

export function go(place: Place): void {
  window.location.hash = `#${place}`
}

/** For being led somewhere else: Back then skips the address that didn't work. */
export function goInstead(place: Place): void {
  window.location.replace(`#${place}`)
}

export const currentPlace = () => parseHash(window.location.hash)

function subscribe(changed: () => void) {
  window.addEventListener('hashchange', changed)
  return () => window.removeEventListener('hashchange', changed)
}
export const usePlace = () => useSyncExternalStore(subscribe, currentPlace)

/** One step out from here: from a game to its world, or to the start page. The app fills it in. */
export const HomeContext = createContext<Place>('/')
export const useHome = () => useContext(HomeContext)

/** For a game with its own way out. <GameFrame> already has one. */
export function useGoHome(): () => void {
  const home = useHome()
  return () => go(home)
}
