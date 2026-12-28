import { createStore } from '../../core/index.ts'
import { parseSaved, type Saved } from './logic.ts'

export const savedTree = createStore<Saved>('trim-the-tree', {
  kind: 'made',
  fallback: { draft: [], finished: null },
  parse: parseSaved,
})
