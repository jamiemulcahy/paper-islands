/** The houses of the Christmas village. */
export type Building = 'cottage' | 'bakery' | 'barn' | 'chapel'

/** Exported as `meta` from each game's meta.ts. That file is all it takes for a world to find it. */
export interface GameMeta {
  /** Same as the folder name. */
  id: string
  title: string
  /** The id of the world it belongs to. Left out, it's 'christmas'. */
  world?: string
  /** Christmas only: the house it lights in the village. */
  building?: Building
  /** One plain sentence for the grown-ups' page. */
  practises: string
}

/** Exported as `meta` from each src/worlds/<id>/meta.ts. */
export interface WorldMeta {
  /** Same as the folder name. */
  id: string
  title: string
  /** Its turn on the start page, lowest first. Give a new world the highest, so the others keep their order. */
  order: number
  /** For a world that is one game: its id. The world opens straight into it. Otherwise it opens its Home.tsx. */
  game?: string
  /** What drifts down over its island on the start page. */
  weather?: 'snow' | 'leaves'
}

/** Every Picture.tsx on the start page is given this. */
export interface PictureProps {
  /** Playtime is over: day lights out, someone's still home. */
  asleep: boolean
}
