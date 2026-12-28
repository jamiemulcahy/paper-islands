import { useEffect, useState } from 'react'
import { disc } from '../../art/cut.ts'
import { palette } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Card } from '../../art/scenery.tsx'
import { BoatMark, CornerButton, HomeMark, SoundButton } from '../../core/frame.tsx'
import { playSound, say, Tap, timeIsUp, useGoHome, useTimeIsUp } from '../../core/index.ts'
import { lines } from './lines.ts'
import { toStage } from './screen.ts'

const CARD = 230
const GAP = 44

/**
 * The shared frame's two choices, with one difference: here home is the map of the wood, where her tree is.
 * Once playtime is up there is only the boat, straight back to the start page.
 */
export function Ending({ onAgain, onHome }: { onAgain(): void; onHome(): void }) {
  const leave = useGoHome()
  // Decided once, as the walk ends: a choice never vanishes from under her finger.
  const [timeUp] = useState(timeIsUp)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const speak = window.setTimeout(() => say(lines.goodbye), 700)
    const wake = window.setTimeout(() => setReady(true), 900)
    return () => {
      window.clearTimeout(speak)
      window.clearTimeout(wake)
    }
  }, [])

  // On the plain earth below the picture, whatever the shape of the screen.
  const { clientWidth, clientHeight } = document.documentElement
  const at = toStage({ x: clientWidth / 2, y: clientHeight * 0.835 })
  const size = Math.min(1.5, Math.max(0.85, (clientHeight * 0.23) / at.scale / CARD))
  const shift = timeUp ? 0 : (CARD + GAP) / 2
  const hit = { x: -CARD / 2, y: -CARD / 2, width: CARD, height: CARD }
  return (
    <g className="arrive" data-ending="">
      <g transform={`translate(${at.x} ${at.y}) scale(${size})`}>
        {!timeUp && (
          <g transform={`translate(${-shift} 0)`}>
            <Tap label="Again" hit={hit} disabled={!ready} onTap={() => { playSound('tap'); onAgain() }}>
              <Card width={CARD} height={CARD} seed={2} />
              <Paper d="M-10 -66A66 66 0 1 0 62 -22L38 -14A41 41 0 1 1 -8 -41L-8 -22L34 -54L-10 -88Z" fill={palette.pine} lift={2} transform="translate(0 4) scale(0.92)" />
            </Tap>
          </g>
        )}
        <g transform={`translate(${shift} 0)`}>
          <Tap label="Home" hit={hit} disabled={!ready} onTap={() => { playSound('page'); (timeUp ? leave : onHome)() }}>
            <Card width={CARD} height={CARD} seed={5} />
            <g transform="translate(0 8) scale(1.45)">{timeUp ? <BoatMark evening /> : <HomeMark />}</g>
          </Tap>
        </g>
      </g>
    </g>
  )
}

/** Out of a path, to the map. When playtime is up, all the way out. */
export function Out({ onHome }: { onHome(): void }) {
  const leave = useGoHome()
  const timeUp = useTimeIsUp()
  return (
    <>
      <CornerButton side="left" label="Home" onPress={() => { playSound('page'); (timeUp ? leave : onHome)() }}>
        <Paper d={disc(0, 0, 41, 4, 0.02)} fill={palette.snow} lift={2} />
        <g transform="translate(0 2) scale(0.54)">{timeUp ? <BoatMark /> : <HomeMark />}</g>
      </CornerButton>
      <SoundButton />
    </>
  )
}
