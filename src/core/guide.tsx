import { Pip, type PipProps } from '../art/Pip.tsx'
import { playSound } from './audio.ts'
import type { Hint } from './hints.tsx'
import { MIN_TARGET } from './geometry.ts'
import { Tap } from './tap.tsx'

export interface GuideProps extends PipProps {
  hint: Hint
}

/** Pip in a game. Touching Pip says and shows the current step again. */
export function Guide({ hint, ...pip }: GuideProps) {
  const size = Math.max(MIN_TARGET, 190 * (pip.scale ?? 1))
  return (
    <Tap
      label="Pip"
      hit={{ x: pip.x - size / 2, y: pip.y - size + 8, width: size, height: size }}
      onTap={() => {
        playSound('chirp')
        hint.replay()
      }}
    >
      <Pip {...pip} />
    </Tap>
  )
}
