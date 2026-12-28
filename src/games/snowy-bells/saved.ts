import { createStore } from '../../core/index.ts'
import { parseKeepsake, type Keepsake } from './logic.ts'

export const savedBell = createStore<Keepsake | null>('snowy-bells', { kind: 'made', fallback: null, parse: parseKeepsake })
