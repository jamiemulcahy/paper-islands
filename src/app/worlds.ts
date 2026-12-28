import type { ComponentType } from 'react'
import type { GameMeta, PictureProps, WorldMeta } from '../core/game.ts'
import type { Place } from '../core/route.ts'
import { GAMES, worldOf } from './registry.ts'

/** Worlds find their own way here: a folder in src/worlds with meta.ts and Picture.tsx, and Home.tsx if it's a hub. */
const metas = import.meta.glob<{ meta: WorldMeta }>('../worlds/*/meta.ts', { eager: true })
const pictures = import.meta.glob<{ default: ComponentType<PictureProps> }>('../worlds/*/Picture.tsx', { eager: true })
const homes = import.meta.glob<{ default: ComponentType }>('../worlds/*/Home.tsx', { eager: true })

export interface FoundWorld extends WorldMeta {
  /** What the start page shows. */
  Picture?: ComponentType<PictureProps>
  Home?: ComponentType
}
export interface World extends FoundWorld {
  Picture: ComponentType<PictureProps>
  /** Where tapping it leads. */
  door: Place
}

const doorOf = ({ id, game, Home }: FoundWorld, games: readonly GameMeta[]): Place | null => {
  const own = games.filter((each) => worldOf(each) === id)
  if (game) return own.some((each) => each.id === game) ? `/play/${game}` : null
  return Home && own.length > 0 ? `/world/${id}` : null
}

/** The worlds she can visit. One with nothing to play yet simply isn't there. */
export function openWorlds(found: readonly FoundWorld[], games: readonly GameMeta[]): World[] {
  return [...found]
    .sort((a, b) => a.order - b.order)
    .flatMap((world) => {
      const door = doorOf(world, games)
      return door && world.Picture ? [{ ...world, Picture: world.Picture, door }] : []
    })
}

export const FOUND: readonly FoundWorld[] = Object.entries(metas).map(([path, { meta }]) => {
  const folder = path.replace('/meta.ts', '')
  return { ...meta, Picture: pictures[`${folder}/Picture.tsx`]?.default, Home: homes[`${folder}/Home.tsx`]?.default }
})
export const WORLDS: readonly World[] = openWorlds(FOUND, GAMES)

const idIn = (place: Place) => place.split('/')[2]

/** One step out: a game leads to its world's hub if it has one, and everything else to the start page. */
export function homeOf(place: Place, worlds: readonly World[] = WORLDS, games: readonly GameMeta[] = GAMES): Place {
  if (!place.startsWith('/play/')) return '/'
  const game = games.find((each) => each.id === idIn(place))
  const door = game && worlds.find((world) => world.id === worldOf(game))?.door
  return door?.startsWith('/world/') ? door : '/'
}

/** Where an address really leads. Unknown ones go to the start page, and once it's bedtime no game opens. */
export function leadTo(place: Place, asleep: boolean, worlds: readonly World[] = WORLDS, games: readonly GameMeta[] = GAMES): Place {
  if (place.startsWith('/world/')) {
    const door = worlds.find((world) => world.id === idIn(place))?.door ?? '/'
    return door.startsWith('/play/') && asleep ? '/' : door
  }
  if (place.startsWith('/play/')) {
    if (!games.some((game) => game.id === idIn(place))) return '/'
    return asleep ? homeOf(place, worlds, games) : place
  }
  return '/'
}

export const findWorld = (place: Place) => WORLDS.find((world) => world.door === place)
