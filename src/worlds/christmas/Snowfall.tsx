import { memo } from 'react'
import { random } from '../../art/cut.ts'
import { useReducedMotion } from '../../core/motion.ts'

const next = random(5)
const FLAKES = Array.from({ length: 16 }, () => ({
  left: `${(next() * 100).toFixed(1)}%`,
  size: 5 + next() * 6,
  duration: 22 + next() * 16,
  delay: -next() * 38,
}))

/** A few slow flakes, as plain elements so the graphics chip moves them. Village only: scenes stay still during play. */
export const Snowfall = memo(function Snowfall() {
  if (useReducedMotion()) return null
  return (
    <div className="snowfall" aria-hidden>
      {FLAKES.map((flake, i) => (
        <i key={i} style={{ left: flake.left, width: flake.size, height: flake.size, animationDuration: `${flake.duration}s`, animationDelay: `${flake.delay}s` }} />
      ))}
    </div>
  )
})
