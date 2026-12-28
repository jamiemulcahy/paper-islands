import { createStore } from '../../core/index.ts'
import { FIRST_SKILL, parseSaved, parseSkill, type Saved, type Skill } from './logic.ts'

export const savedBakery = createStore<Saved>('gingerbread-bakery', {
  kind: 'made',
  fallback: { draft: null, finished: null },
  parse: parseSaved,
})

/** How far the numbers have stretched. Never shown to anyone. */
export const savedSkill = createStore<Skill>('gingerbread-bakery', { kind: 'setting', difficulty: true, fallback: FIRST_SKILL, parse: parseSkill })
