import type { ComponentType } from 'react'
import type { Building, GameMeta } from '../core/game.ts'

/** Games find their own way here: a folder in src/games with meta.ts and index.tsx, and maybe Keepsake.tsx. */
const metas = import.meta.glob<{ meta: GameMeta }>('../games/*/meta.ts', { eager: true })
// Eager on purpose: nothing is fetched after the page loads.
const games = import.meta.glob<{ default: ComponentType }>('../games/*/index.tsx', { eager: true })
const keepsakes = import.meta.glob<{ default: ComponentType; kept?: Kept }>('../games/*/Keepsake.tsx', { eager: true })

/** Lets a building know its keepsake is standing outside. The barn uses it, so there's never a second sleigh. */
export interface Kept {
  isOut(): boolean
  subscribe(changed: () => void): () => void
}

export interface Game extends GameMeta {
  Play: ComponentType
  Keepsake?: ComponentType
  kept?: Kept
}

export const GAMES: readonly Game[] = Object.entries(metas).flatMap(([path, { meta }]) => {
  const folder = path.replace('/meta.ts', '')
  const Play = games[`${folder}/index.tsx`]?.default
  if (!Play) return [] // Still being built. Its house stays dark.
  const keepsake = keepsakes[`${folder}/Keepsake.tsx`]
  return [{ ...meta, Play, Keepsake: keepsake?.default, kept: keepsake?.kept }]
})

export const findGame = (id: string) => GAMES.find((game) => game.id === id)
export const worldOf = (game: GameMeta) => game.world ?? 'christmas'
/** The game in one of the village's houses. A building means nothing in any other world. */
export const gameIn = (building: Building) => GAMES.find((game) => worldOf(game) === 'christmas' && game.building === building)
