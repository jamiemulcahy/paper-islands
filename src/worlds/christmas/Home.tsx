import { useEffect, useState } from 'react'
import { useBedtime } from '../../app/bedtime.ts'
import { Pip } from '../../art/Pip.tsx'
import { MOONLIGHT } from '../../art/night.ts'
import { mix } from '../../art/palette.ts'
import { blob } from '../../art/cut.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo, Lantern } from '../../art/scenery.tsx'
import { playSound } from '../../core/audio.ts'
import { SoundButton, StartButton } from '../../core/frame.tsx'
import { Guide } from '../../core/guide.tsx'
import { HintHand, useHint } from '../../core/hints.tsx'
import { coreLines } from '../../core/lines.ts'
import { go } from '../../core/route.ts'
import { Stage } from '../../core/stage.tsx'
import { Tap } from '../../core/tap.tsx'
import { markWelcomed, wasWelcomed } from '../../core/welcome.ts'
import { GrownUps } from '../../app/GrownUps.tsx'
import { gameIn, GAMES } from '../../app/registry.ts'
import { Snowfall } from './Snowfall.tsx'
import { PLOTS, SIGN, Village } from './Village.tsx'

/** One game to a house. */
const HOMES = GAMES.flatMap((game) => (game.building && gameIn(game.building) === game ? [{ ...game, building: game.building }] : []))

export default function Home() {
  const asleep = useBedtime(coreLines.goodnight)
  /** Pip only offers a game on the first visit. Coming home again is a good place to stop, so nothing nudges her. */
  const [firstVisit] = useState(() => !wasWelcomed('christmas'))
  const hint = useHint(asleep ? null : 'hub', coreLines.welcome, { onlyWhenAsked: !firstVisit })
  const suggestion = HOMES[0] && PLOTS[HOMES[0].building]

  useEffect(() => {
    markWelcomed('christmas')
  }, [])

  return (
    <>
      <Stage backdrop={<Village asleep={asleep} />} night={asleep ? MOONLIGHT : undefined}>
        {!asleep &&
          HOMES.map((game) => {
            const { hit } = PLOTS[game.building]
            const suggested = hint.phase === 'glow' && game.id === HOMES[0]?.id
            return (
              <Tap
                key={game.id}
                label={game.title}
                hit={hit}
                onTap={() => {
                  playSound('page')
                  go(`/play/${game.id}`)
                }}
              >
                <g className="fade" style={{ opacity: suggested ? 1 : 0 }}>
                  <Halo x={hit.x + hit.width / 2} y={hit.y + hit.height * 0.6} r={hit.width * 0.62} strength={1.6} />
                </g>
              </Tap>
            )
          })}
        {asleep ? (
          <SleepingPip />
        ) : (
          <Guide x={SIGN.x - 20} y={SIGN.y - 152} scale={0.74} hint={hint} pose={hint.phase === 'show' ? 'look' : 'watch'} facing="left" />
        )}
        {suggestion && <HintHand hint={hint} from={{ x: suggestion.hit.x + suggestion.hit.width * 0.55, y: suggestion.hit.y + suggestion.hit.height * 0.66 }} />}
      </Stage>
      <Snowfall />
      <StartButton />
      <GrownUps asleep={asleep} besideButton />
      {!asleep && <SoundButton quiet />}
    </>
  )
}

/** Fluffed up on the sign beside a lantern that's been left on. */
function SleepingPip() {
  return (
    <g>
      <Halo x={SIGN.x + 30} y={SIGN.y - 180} r={300} strength={0.95} />
      <Halo x={SIGN.x} y={SIGN.y + 6} r={300} ry={74} strength={0.8} />
      <Pip x={SIGN.x - 34} y={SIGN.y - 150} scale={0.74} pose="sleep" />
      <Paper
        d={blob([[-112, -170], [-70, -196], [-10, -196], [44, -180], [58, -156], [20, -148], [-60, -146], [-108, -150]])}
        fill={mix('dusk', 'haze', 0.25)}
        lift={2}
        transform={`translate(${SIGN.x - 6} ${SIGN.y})`}
      />
      <Lantern x={SIGN.x + 76} y={SIGN.y - 228} scale={0.8} />
    </g>
  )
}
