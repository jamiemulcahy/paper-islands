import { settings } from './settings.ts'

/** A stable id such as "trim-the-tree.hang". Recordings will be filed under the same ids. */
export type LineId = string & { readonly __line: true }

const catalogue = new Map<LineId, string>()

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

interface VoiceLike {
  lang: string
  localService: boolean
  name: string
}

/** A UK voice that runs on the device, or nothing. Voices that send text to a server are never used. */
export function chooseVoice<V extends VoiceLike>(voices: readonly V[]): V | null {
  const local = voices.filter((voice) => voice.localService && /^en[-_]GB/i.test(voice.lang))
  const favourite = /martha|kate|serena|stephanie|fiona|hazel|sonia|female/i
  return local.find((voice) => favourite.test(voice.name)) ?? local[0] ?? null
}

const speech = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let current: SpeechSynthesisUtterance | null = null // Held so it isn't collected mid-sentence.
let primed = false
let pending = 0
speech?.getVoices() // Browsers load the list in the background once it's been asked for.

export function availableVoice(): SpeechSynthesisVoice | null {
  return speech ? chooseVoice(speech.getVoices()) : null
}

/** iOS stays silent until speech has started once inside a touch. */
export function wakeVoice(): void {
  if (!speech || primed || !availableVoice()) return
  primed = true
  const silent = new SpeechSynthesisUtterance(' ')
  silent.volume = 0
  speech.speak(silent)
}

/** Says a line, replacing whatever was being said. Silent if there's no suitable voice. */
export function say(id: LineId): void {
  hush()
  const { sound, voice: wanted } = settings.get()
  const text = catalogue.get(id)
  if (!speech || !sound || !wanted || !text) return
  // Safari drops a line spoken in the same breath as cancel().
  pending = window.setTimeout(() => {
    const voice = availableVoice()
    if (!voice) return
    current = new SpeechSynthesisUtterance(text)
    current.voice = voice
    current.lang = 'en-GB'
    current.rate = 0.9
    current.pitch = 1.05
    current.volume = 0.9
    speech.speak(current)
  }, 80)
}

export function hush(): void {
  window.clearTimeout(pending)
  if (speech && (speech.speaking || speech.pending)) speech.cancel()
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
