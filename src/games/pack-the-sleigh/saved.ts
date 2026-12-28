import { createStore } from '../../core/index.ts'
import { parseProgress, parseSaved, type Progress, type Saved } from './logic.ts'

export const savedSleigh = createStore<Saved>('pack-the-sleigh', {
  kind: 'made',
  fallback: { draft: null, finished: null },
  parse: parseSaved,
})

/** Which round comes next, and how gently. Nobody sees this. */
export const progress = createStore<Progress>('pack-the-sleigh', {
  kind: 'setting',
  difficulty: true,
  fallback: { round: 0, ease: 0 },
  parse: parseProgress,
})
