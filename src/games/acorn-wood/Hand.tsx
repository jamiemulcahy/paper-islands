import { useMemo } from 'react'
import { HintHand, type Hint } from '../../core/index.ts'
import { toStage } from './screen.ts'
import type { Spot } from './view/pads.ts'

/** The paper hand, pressing a pad to show what it's for. `at` is in screen pixels. */
export function Hand({ at, done }: { at: Spot; done(): void }) {
  const hint = useMemo<Hint>(() => ({ phase: 'show', finish: done, replay: () => undefined }), [done])
  const { x, y } = toStage(at)
  return <HintHand hint={hint} from={{ x: x + 6, y: y + 14 }} />
}
