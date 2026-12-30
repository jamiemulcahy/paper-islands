import { useState } from 'react'
import { Halo } from '../../art/scenery.tsx'
import { distance, Draggable, GameFrame, Guide, HintHand, playNote, playSound, say, Tap, useDrag, useHint, useStore, type Point } from '../../core/index.ts'
import { Baby } from '../../worlds/baby-house/shared/Baby.tsx'
import { useAfter, useFeeling } from '../../worlds/baby-house/shared/feeling.ts'
import { Cuddly, Here, Jolt, Thought } from '../../worlds/baby-house/shared/props.tsx'
import { house, keep, lookOf, TEDDIES } from '../../worlds/baby-house/shared/saved.ts'
import type { Outfit } from '../../worlds/baby-house/shared/wardrobe.ts'
import { BABY, BedBlanket, Bedroom, BoxFront, CotFront, Cover, Found, HIDING, HungBlanket, LAMP, LAMPLESS, LampStand, Mobile, MOBILE, PEG, Story, TEDDY, TurningPage } from './art/Bedroom.tsx'
import { lines } from './lines.ts'
import { drowse, give, lightsOut, lookIn, PAGES, playNext, SPOTS, start, tuckIn, TUNE, turnPage, type Step } from './logic.ts'

/** Pyjamas for everyone, whatever they wore today. */
const PYJAMAS: Outfit = { top: { style: 'bear', tint: 4 } }
const SCALE = [72, 74, 76, 77, 79, 81]
const CORNER: Point = { x: 1190, y: 610 }
const COT: Point = { x: BABY.x, y: 640 }
const LINES: Record<Exclude<Step, 'done'>, (typeof lines)[keyof typeof lines]> = { story: lines.story, find: lines.find, give: lines.give, blanket: lines.blanket, song: lines.song, lamp: lines.lamp }
let rounds = 0

export default function BabyBed() {
  const saved = useStore(house)
  const [night, setNight] = useState(() => start(rounds))
  const [clicks, setClicks] = useState(0)
  const [ended, setEnded] = useState(false)
  const { step, page, hiding, opened, notes } = night
  const teddy = TEDDIES[rounds % TEDDIES.length] ?? 'bunny'
  const dark = step === 'done'
  const drowsy = drowse(night)
  const wanting = step === 'find' || step === 'give'
  const baby = useFeeling(wanting ? 'fuss' : drowsy)
  const hasTeddy = step === 'blanket' || step === 'song' || step === 'lamp' || step === 'done'
  const tucked = step === 'song' || step === 'lamp' || step === 'done'
  const spot = HIDING[hiding]
  const teddyFrom: Point = { x: spot.x, y: spot.y - 62 }

  const drag = useDrag({
    onDrop(id, at) {
      if (distance(at, COT) > 330) return false
      if (id === 'teddy') {
        setNight(give(night))
        keep({ teddy })
        baby.feel('giggle', { ms: 1500, sound: 'coo', move: 'bounce' })
      } else {
        setNight(tuckIn(night))
        baby.feel('happy', { ms: 1200 })
      }
      return true
    },
  })
  const hint = useHint(step === 'done' ? null : step, step === 'done' ? undefined : LINES[step])
  useAfter(dark, 1100, () => playSound('chime'))
  useAfter(dark, 3600, () => setEnded(true))

  const read = () => {
    const next = turnPage(night)
    setNight(next)
    playSound('page')
    const here = PAGES[next.page - 1]
    if (next.step === 'find') playSound('grumble')
    else if (here) say(lines[here])
  }
  const sing = () => {
    if (step === 'song') {
      playNote(TUNE[notes] ?? 72)
      setNight(playNext(night))
      if (notes === 6) playSound('yawn')
      return
    }
    playNote(SCALE[notes % 6] ?? 72)
  }
  const glow = (when: boolean, at: Point, r = 140) => (
    <g className="fade" style={{ opacity: when && hint.phase === 'glow' ? 1 : 0 }}>
      <Halo {...at} r={r} strength={2} />
    </g>
  )
  const nextSpot = SPOTS.find((each) => !opened.includes(each)) ?? hiding

  return (
    <GameFrame
      backdrop={<Bedroom />}
      night={dark ? LAMPLESS : undefined}
      ended={ended}
      goodbye={lines.goodbye}
      onAgain={() => {
        rounds += 1
        setNight(start(rounds))
        setEnded(false)
      }}
      endingAt={{ x: 1180, y: 660 }}
    >
      <Here x={COT.x} y={COT.y - 80} r={370} on={drag.held !== null} />
      {/* What's behind the bars and under the blanket. */}
      <Tap takes label="Baby" hit={{ x: BABY.x - 170, y: 380, width: 340, height: 330 }} onTap={() => (drowsy === 'sleep' ? playSound('coo') : baby.feel(drowsy === 'calm' ? 'giggle' : 'yawn', { sound: drowsy === 'calm' ? 'giggle' : 'yawn' }))}>
        <g transform={`translate(${BABY.x} ${BABY.y}) scale(${BABY.scale})`}>
          <Baby look={lookOf(saved)} outfit={PYJAMAS} mood={baby.mood} arms={wanting ? 'out' : hasTeddy ? 'down' : 'hold'} bounces={baby.bounces} wriggles={baby.wriggles} gaze={{ x: step === 'story' ? 1 : 0, y: 0.6 }} />
        </g>
      </Tap>
      {hasTeddy && (
        <g transform={`translate(${TEDDY.x} ${TEDDY.y}) rotate(8) scale(1.15)`} className="arrive">
          <Cuddly kind={teddy} asleep={drowsy === 'sleep'} />
        </g>
      )}
      {tucked && (
        <g transform="translate(500 758)" className="arrive">
          <BedBlanket />
        </g>
      )}
      <CotFront />
      <Guide x={170} y={404} scale={0.76} hint={hint} pose={dark ? 'sleep' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} />

      <g transform={`translate(${MOBILE.x} ${MOBILE.y})`}>
        {glow(step === 'song', { x: 0, y: 100 }, 210)}
        <Tap label="Mobile" disabled={dark} hit={{ x: -210, y: 0, width: 420, height: 220 }} onTap={sing}>
          <Jolt count={notes} kind="wobble">
            <Mobile rung={step === 'song' ? notes : 0} note={SCALE.indexOf(TUNE[notes - 1] ?? 0)} />
          </Jolt>
        </Tap>
      </g>
      <Thought x={760} y={296} shown={wanting}>
        <g transform="translate(-2 0) scale(0.86)">
          <Cuddly kind={teddy} />
        </g>
      </Thought>

      <g transform={`translate(${LAMP.x} ${LAMP.y})`}>
        <g className="fade" style={{ opacity: dark ? 0 : 1 }}>
          <Halo x={0} y={-10} r={250} strength={1.3} />
        </g>
        {glow(step === 'lamp', { x: 0, y: 0 }, 170)}
        <Tap
          label="Lamp"
          disabled={dark}
          hit={{ x: -100, y: -110, width: 200, height: 200 }}
          onTap={() => {
            playSound('tap')
            setClicks((n) => n + 1)
            if (step === 'lamp') setNight(lightsOut(night))
          }}
        >
          <Jolt count={clicks} kind="wobble">
            <LampStand on={!dark} />
          </Jolt>
        </Tap>
      </g>

      {!ended &&
        SPOTS.map((each) => {
          const { x, y } = HIDING[each]
          const open = opened.includes(each)
          const here = each === hiding
          const gone = here && (step === 'give' || hasTeddy)
          return (
            <g key={each} transform={`translate(${x} ${y})`} className="fade" style={{ opacity: dark ? 0 : 1 }}>
              {glow(step === 'find' && each === nextSpot, { x: 0, y: 0 }, 150)}
              <Tap
                label={{ drawer: 'Drawer', box: 'Hat box', cushions: 'Cushion' }[each]}
                disabled={step !== 'find' || open}
                hit={{ x: -100, y: -100, width: 200, height: 180 }}
                onTap={() => {
                  setNight(lookIn(night, each))
                  if (here) return playSound('coo')
                  playSound(each === 'box' ? 'squeak' : 'pop')
                  baby.feel('surprise', { ms: 800 })
                }}
              >
                {!gone && (
                  // One ear shows, for anyone who looks closely.
                  <g className="hiding" style={{ transform: open ? 'translate(0px, -58px)' : 'translate(0px, 0px)' }}>
                    {(open || here) && <Found spot={each} teddy={here ? teddy : null} />}
                  </g>
                )}
                {each === 'box' && <BoxFront />}
                <Cover spot={each} open={open} />
              </Tap>
            </g>
          )
        })}
      {glow(step === 'give', teddyFrom)}
      {step === 'give' && (
        <Draggable drag={drag} id="teddy" label="Teddy" pose={{ ...teddyFrom, scale: 1.15 }} size={190}>
          <Cuddly kind={teddy} />
        </Draggable>
      )}
      {glow(step === 'blanket', PEG)}
      {!tucked && (
        <Draggable drag={drag} id="blanket" label="Blanket" pose={PEG} size={200} disabled={step !== 'blanket'}>
          <HungBlanket />
        </Draggable>
      )}

      {step === 'story' && (
        <g transform="translate(1160 470)" className="arrive">
          <Tap label={page ? 'Turn the page' : 'Bedtime story'} hit={{ x: -300, y: -190, width: 600, height: 390 }} onTap={read}>
            <g key={page} className={page > 1 ? undefined : 'arrive'}>
              <Story page={page} />
            </g>
            {page > 1 && <TurningPage key={`turn${page}`} />}
          </Tap>
          {page > 0 && glow(true, { x: 250, y: 140 }, 90)}
        </g>
      )}

      {step === 'story' && <HintHand hint={hint} from={page ? { x: 1410, y: 610 } : CORNER} />}
      {step === 'find' && <HintHand hint={hint} from={HIDING[nextSpot]} />}
      {step === 'give' && (
        <HintHand hint={hint} from={teddyFrom} to={COT}>
          <Cuddly kind={teddy} />
        </HintHand>
      )}
      {step === 'blanket' && (
        <HintHand hint={hint} from={PEG} to={COT}>
          <HungBlanket />
        </HintHand>
      )}
      {step === 'song' && <HintHand hint={hint} from={{ x: MOBILE.x + 32, y: MOBILE.y + 150 }} />}
      {step === 'lamp' && <HintHand hint={hint} from={LAMP} />}
    </GameFrame>
  )
}
