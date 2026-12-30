export const PAGES = ['duck', 'fish', 'moon'] as const
export const SPOTS = ['drawer', 'box', 'cushions'] as const
export type SpotId = (typeof SPOTS)[number]
/** Twinkle Twinkle, the first two lines: she plays it one note at a time, as slowly as she likes. */
export const TUNE = [72, 72, 79, 79, 81, 81, 79, 77, 77, 76, 76, 74, 74, 72] as const

export type Step = 'story' | 'find' | 'give' | 'blanket' | 'song' | 'lamp' | 'done'
export interface Night {
  step: Step
  /** Pages turned. 0 is the cover. */
  page: number
  hiding: SpotId
  opened: readonly SpotId[]
  notes: number
}
export const start = (round = 0): Night => ({ step: 'story', page: 0, hiding: SPOTS[(round * 2 + 1) % SPOTS.length] ?? 'box', opened: [], notes: 0 })

export function turnPage(night: Night): Night {
  if (night.step !== 'story') return night
  return night.page < PAGES.length ? { ...night, page: night.page + 1 } : { ...night, step: 'find' }
}
export function lookIn(night: Night, spot: SpotId): Night {
  if (night.step !== 'find' || night.opened.includes(spot)) return night
  return { ...night, opened: [...night.opened, spot], step: spot === night.hiding ? 'give' : 'find' }
}
export const give = (night: Night): Night => (night.step === 'give' ? { ...night, step: 'blanket' } : night)
export const tuckIn = (night: Night): Night => (night.step === 'blanket' ? { ...night, step: 'song' } : night)
export function playNext(night: Night): Night {
  if (night.step !== 'song') return night
  const notes = night.notes + 1
  return { ...night, notes, step: notes >= TUNE.length ? 'lamp' : 'song' }
}
export const lightsOut = (night: Night): Night => (night.step === 'lamp' ? { ...night, step: 'done' } : night)

/** Drowsier as the tune goes on. */
export function drowse({ step, notes }: Night): 'calm' | 'sleepy' | 'yawn' | 'sleep' {
  if (step === 'lamp' || step === 'done') return 'sleep'
  if (step !== 'song' || notes < 4) return 'calm'
  return notes === 7 || notes === 8 ? 'yawn' : notes < 12 ? 'sleepy' : 'sleep'
}
