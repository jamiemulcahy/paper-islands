import { createStore } from '../../core/index.ts'

export const PATH_IDS = ['meadow', 'treetops', 'stream'] as const
export type PathId = (typeof PATH_IDS)[number]

/** There's room for this many of her trees at the end of each path. After that they simply stay. */
export const MOST_TREES = 3

export interface Saved {
  /** Trees she has grown at the end of each path. */
  trees: Record<PathId, number>
  /** Which golden acorns she has found: three on each path. */
  golden: Record<PathId, readonly boolean[]>
  /** A walk she left half way, to carry on from. */
  walk: { path: PathId; x: number } | null
}

const three = [false, false, false]
export const NOTHING: Saved = { trees: { meadow: 0, treetops: 0, stream: 0 }, golden: { meadow: three, treetops: three, stream: three }, walk: null }

const isPath = (id: unknown): id is PathId => PATH_IDS.some((known) => known === id)

export function parseSaved(raw: unknown): Saved | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { trees, golden, walk } = raw as Record<string, unknown>
  const from = (value: unknown, id: PathId): unknown => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[id] : undefined)
  const each = <T>(make: (id: PathId) => T) => Object.fromEntries(PATH_IDS.map((id) => [id, make(id)])) as Record<PathId, T>
  const { path, x } = (typeof walk === 'object' && walk !== null ? walk : {}) as Record<string, unknown>
  return {
    trees: each((id) => {
      const count = from(trees, id)
      return typeof count === 'number' && Number.isFinite(count) ? Math.min(MOST_TREES, Math.max(0, Math.floor(count))) : 0
    }),
    golden: each((id) => {
      const found = from(golden, id)
      return three.map((_, i) => Array.isArray(found) && found[i] === true)
    }),
    walk: isPath(path) && typeof x === 'number' && Number.isFinite(x) && x > 0 ? { path, x } : null,
  }
}

export const savedWood = createStore<Saved>('acorn-wood', { kind: 'made', fallback: NOTHING, parse: parseSaved })

export function findGolden(path: PathId, n: number): void {
  savedWood.set((now) => ({ ...now, golden: { ...now.golden, [path]: now.golden[path].map((had, i) => had || i === n) } }))
}

export function growTree(path: PathId): void {
  savedWood.set((now) => ({ ...now, trees: { ...now.trees, [path]: Math.min(MOST_TREES, now.trees[path] + 1) }, walk: null }))
}

/** `x` of 0 forgets it. Near the start there's nothing worth keeping. */
export function keepWalk(path: PathId, x: number): void {
  savedWood.set((now) => ({ ...now, walk: x > 1600 ? { path, x: Math.round(x) } : null }))
}
