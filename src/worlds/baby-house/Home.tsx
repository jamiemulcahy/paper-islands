import { useEffect, useState } from 'react'
import { MOONLIGHT } from '../../art/night.ts'
import { Pip } from '../../art/Pip.tsx'
import { Halo, Lantern } from '../../art/scenery.tsx'
import { playNote, playSound, type SoundName } from '../../core/audio.ts'
import { SoundButton, StartButton } from '../../core/frame.tsx'
import { Guide } from '../../core/guide.tsx'
import { HintHand, useHint } from '../../core/hints.tsx'
import { go } from '../../core/route.ts'
import { Stage } from '../../core/stage.tsx'
import { useStore } from '../../core/storage.ts'
import { Tap } from '../../core/tap.tsx'
import { markWelcomed, wasWelcomed } from '../../core/welcome.ts'
import { useBedtime } from '../../app/bedtime.ts'
import { GrownUps } from '../../app/GrownUps.tsx'
import { GAMES, worldOf } from '../../app/registry.ts'
import { ChooseBaby } from './ChooseBaby.tsx'
import { GARDEN, HALL, HouseScene, LINE, Pram, PRAM, ROOMS, Washing } from './House.tsx'
import { lines } from './lines.ts'
import { meta } from './meta.ts'
import { Baby, type Mood } from './shared/Baby.tsx'
import { useFeeling } from './shared/feeling.ts'
import type { RoomName } from './shared/Room.tsx'
import { Jolt } from './shared/props.tsx'
import { house, lookOf } from './shared/saved.ts'

/** A room for every game: baby-bath is in the room called bath. */
const roomOf = (id: string) => ROOMS[id.replace('baby-', '') as RoomName]
const DOORS = GAMES.filter((game) => worldOf(game) === meta.id && roomOf(game.id)).map((game) => ({ ...game, cell: roomOf(game.id) }))
const FIRST = DOORS.find(({ id }) => id === 'baby-dress') ?? DOORS[0]

/** What the baby does when touched, in turn. */
const TRICKS: readonly { mood: Mood; sound: SoundName; move: 'bounce' | 'wriggle' }[] = [
  { mood: 'giggle', sound: 'giggle', move: 'wriggle' },
  { mood: 'raspberry', sound: 'raspberry', move: 'bounce' },
  { mood: 'surprise', sound: 'sneeze', move: 'bounce' },
  { mood: 'happy', sound: 'coo', move: 'bounce' },
]

export default function Home() {
  const asleep = useBedtime(lines.goodnight)
  const saved = useStore(house)
  const [choosing, setChoosing] = useState(() => house.get().look === null)
  if (choosing && !asleep) return <ChooseBaby onChosen={() => setChoosing(false)} />
  return <Inside asleep={asleep} saved={saved} onPram={() => setChoosing(true)} />
}

function Inside({ asleep, saved, onPram }: { asleep: boolean; saved: ReturnType<typeof house.get>; onPram(): void }) {
  const [firstVisit] = useState(() => !wasWelcomed('baby-house'))
  const hint = useHint(asleep ? null : 'house', lines.welcome, { onlyWhenAsked: !firstVisit })
  const baby = useFeeling('calm')
  const [tricks, setTricks] = useState(0)
  const [flaps, setFlaps] = useState(0)
  const [knocks, setKnocks] = useState(0)
  useEffect(() => {
    markWelcomed('baby-house')
  }, [])
  const middle = FIRST && { x: FIRST.cell.x + FIRST.cell.width / 2, y: FIRST.cell.y + FIRST.cell.height * 0.55 }

  return (
    <>
      <Stage backdrop={<HouseScene saved={saved} asleep={asleep} />} night={asleep ? MOONLIGHT : undefined}>
        {!asleep && (
          <>
            {DOORS.map(({ id, title, cell }) => (
              <Tap
                key={id}
                label={title}
                hit={cell}
                onTap={() => {
                  playSound('page')
                  go(`/play/${id}`)
                }}
              >
                <g className="fade" style={{ opacity: hint.phase === 'glow' && id === FIRST?.id ? 1 : 0 }}>
                  <Halo x={cell.x + cell.width / 2} y={cell.y + cell.height / 2} r={210} strength={1.6} />
                </g>
              </Tap>
            ))}
            <Tap
              label="Front door"
              hit={HALL}
              onTap={() => {
                playNote(knocks % 2 ? 72 : 76)
                setKnocks((n) => n + 1)
                baby.feel('surprise', { ms: 900 })
              }}
            >
              {null}
            </Tap>
            <g transform={`translate(${LINE.x} ${LINE.y})`}>
              <Tap
                label="Washing line"
                hit={{ x: -112, y: -50, width: 236, height: 170 }}
                onTap={() => {
                  playSound('drift')
                  setFlaps((n) => n + 1)
                }}
              >
                <Jolt count={flaps} kind="wobble">
                  <Washing saved={saved} />
                </Jolt>
              </Tap>
            </g>
            <Tap
              label="Baby"
              hit={{ x: GARDEN.x - 120, y: GARDEN.y - 262, width: 240, height: 290 }}
              onTap={() => {
                const { mood, ...how } = TRICKS[tricks % TRICKS.length] ?? { mood: 'giggle' as const }
                baby.feel(mood, how)
                setTricks((n) => n + 1)
              }}
            >
              <g transform={`translate(${GARDEN.x} ${GARDEN.y}) scale(${GARDEN.scale})`}>
                <Baby look={lookOf(saved)} outfit={saved.outfit} mood={baby.mood} arms={baby.mood === 'giggle' ? 'up' : 'down'} bounces={baby.bounces} wriggles={baby.wriggles} gaze={{ x: -1, y: 0 }} />
              </g>
            </Tap>
          </>
        )}
        <g transform={`translate(${PRAM.x} ${PRAM.y})`}>
          {asleep ? (
            <SleepingPip />
          ) : (
            <Tap
              label="Choose a baby"
              hit={{ x: -128, y: -80, width: 236, height: 190 }}
              onTap={() => {
                playSound('page')
                onPram()
              }}
            >
              <Pram />
            </Tap>
          )}
        </g>
        {!asleep && <Guide x={PRAM.x + 34} y={PRAM.y - 104} scale={0.72} hint={hint} pose={hint.phase === 'show' ? 'point' : 'watch'} />}
        {middle && <HintHand hint={hint} from={middle} />}
      </Stage>
      <StartButton />
      <GrownUps asleep={asleep} besideButton />
      {!asleep && <SoundButton />}
    </>
  )
}

/** Up on the pram, with a lantern for company. */
function SleepingPip() {
  return (
    <g>
      <Halo x={40} y={-90} r={250} strength={0.95} />
      <Pram />
      <Pip x={42} y={-104} scale={0.72} pose="sleep" />
      <Lantern x={-104} y={-6} scale={0.8} />
    </g>
  )
}
