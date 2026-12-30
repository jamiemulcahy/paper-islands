import { playRecording, preloadRecordings } from './audio.ts'
import { settings } from './settings.ts'

/** A stable id such as "trim-the-tree.hang". Its recording is src/voice/trim-the-tree.hang.mp3. */
export type LineId = string & { readonly __line: true }

const catalogue = new Map<LineId, string>()

/** Every recording's address, by line id. Fetched only when a line, or another from its game, is first said. */
const recordings = new Map(
  Object.entries(import.meta.glob<string>('../voice/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' })).map(([path, url]) => [
    path.replace(/^.*\/|\.mp3$/g, '') as LineId,
    url,
  ]),
)

/**
 * Adds a game's lines to the one catalogue and returns their ids.
 *   export const lines = defineLines('trim-the-tree', { hang: 'Shall we hang one up?' })
 *   say(lines.hang)
 */
export function defineLines<K extends string>(group: string, texts: Record<K, string>): Record<K, LineId> {
  const ids = {} as Record<K, LineId>
  for (const key of Object.keys(texts) as K[]) {
    const id = `${group}.${key}` as LineId
    catalogue.set(id, texts[key])
    ids[key] = id
  }
  return ids
}

export const allLines = (): ReadonlyMap<LineId, string> => catalogue
export const hasRecording = (id: LineId): boolean => recordings.has(id)

let stop: (() => void) | null = null
const ready = new Set<string>()

/** Says a line, replacing whatever was being said. Silent if it can't be played: play never waits for it. */
export function say(id: LineId): void {
  hush()
  const { sound, voice } = settings.get()
  const url = recordings.get(id)
  if (!sound || !voice || !url) return
  stop = playRecording(url)
  const group = id.slice(0, id.indexOf('.') + 1)
  if (ready.has(group)) return
  ready.add(group)
  preloadRecordings([...recordings].filter(([other]) => other !== id && other.startsWith(group)).map(([, address]) => address))
}

export function hush(): void {
  stop?.()
  stop = null
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush()
  })
  settings.subscribe(() => {
    const { sound, voice } = settings.get()
    if (!sound || !voice) hush()
  })
}
