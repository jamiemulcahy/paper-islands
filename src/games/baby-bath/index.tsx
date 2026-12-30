import { useState } from 'react'
import { mix, palette } from '../../art/palette.ts'
import { Halo } from '../../art/scenery.tsx'
import { burst, distance, Draggable, GameFrame, Guide, HintHand, playSound, Tap, useDrag, useHint, useStore, useTimeIsUp, type Point } from '../../core/index.ts'
import { Baby } from '../../worlds/baby-house/shared/Baby.tsx'
import { useAfter, useFeeling } from '../../worlds/baby-house/shared/feeling.ts'
import { inside } from '../../worlds/baby-house/shared/marks.ts'
import { Boat, Dollop, Duck, Foam, Fly, Here, Jolt } from '../../worlds/baby-house/shared/props.tsx'
import { HOODS, house, keep, lookOf } from '../../worlds/baby-house/shared/saved.ts'
import { HangingTowel, HoodOn, WrapOn } from '../../worlds/baby-house/shared/Towel.tsx'
import { BABY, Bathroom, Bottle, Faucet, FOAMS, Jug, SHELF, Sponge, TAP, TUB, TubFront, Water } from './art/Bathroom.tsx'
import { lines } from './lines.ts'
import { fill, PLENTY, pour, rinse, scrub, shape, shapeOf, START, wrap, type Bath } from './logic.ts'

const HEAD: Point = { x: BABY.x, y: BABY.y - 300 * BABY.scale }
const SPONGE: Point = { x: 1260, y: 670 }
const JUG: Point = { x: 1340, y: 650 }
const mudTone = mix('ginger', 'plum', 0.5)
const place = (i: number, y: number = SHELF.y): Point => ({ x: SHELF.x[i] ?? 0, y })

export default function BabyBath() {
  const saved = useStore(house)
  const [bath, setBath] = useState(START)
  const [running, setRunning] = useState(false)
  const [splashes, setSplashes] = useState<{ n: number; at: Point }>({ n: 0, at: HEAD })
  const [fizz, setFizz] = useState<{ n: number; x: number }>({ n: 0, x: TUB.x })
  const [turns, setTurns] = useState(0)
  const [squeaks, setSqueaks] = useState([0, 0])
  const [ended, setEnded] = useState(false)
  const { step } = bath
  const baby = useFeeling(step === 'done' ? 'happy' : 'calm')
  const splash = (at: Point) => setSplashes(({ n }) => ({ n: n + 1, at }))

  const scrubbed = (next: Bath, at: Point) => {
    setBath(next)
    burst(at, { r: 74, tone: palette.snow })
    playSound('scrub')
    if (next.mud.length % 3 === 0) baby.feel('giggle', { ms: 900, sound: 'giggle', move: 'wriggle' })
  }
  const drag = useDrag({
    onMove(id, at) {
      if (id !== 'sponge' || !at) return
      const next = scrub(bath, inside(at, BABY), 50)
      if (next !== bath) scrubbed(next, at)
    },
    onDrop(id, at) {
      if (id === 'sponge') {
        const next = scrub(bath, inside(at, BABY), 90)
        if (next !== bath) scrubbed(next, at)
        return false
      }
      if (id === 'jug') {
        if (distance(at, HEAD) > 290) return false
        rinseOff()
        return false
      }
      if (id.startsWith('bottle')) {
        if (Math.abs(at.x - TUB.x) > 430 || at.y < 330 || at.y > 960) return false
        playSound('pour')
        window.setTimeout(() => playSound('pop'), 420)
        setFizz(({ n }) => ({ n: n + 1, x: Math.max(TUB.x - 240, Math.min(TUB.x + 240, at.x)) }))
        setBath(pour(bath, Number(id.slice(6))))
        baby.feel('surprise', { ms: 800, move: 'bounce' })
        return false
      }
      const hood = HOODS.find((each) => each === id)
      if (!hood || distance(at, { x: BABY.x, y: 560 }) > 380) return false
      setBath(wrap(bath, hood))
      keep({ hood })
      baby.feel('giggle', { sound: 'coo', move: 'bounce' })
      return true
    },
  })
  const rinseOff = () => {
    playSound('splash')
    setBath(rinse(bath))
    splash(HEAD)
    baby.feel('surprise', { ms: 1200, move: 'wriggle' })
  }
  useAfter(running, 2400, () => {
    setRunning(false)
    setBath(fill(bath))
  })
  useAfter(step === 'done', 900, () => playSound('chime'))
  useAfter(step === 'done', 3000, () => setEnded(true))

  const timeUp = useTimeIsUp()
  const shaped = bath.shaped >= 3
  const due = step === 'foam' && (bath.shaped >= PLENTY || (timeUp && shaped))
  const rinsing = step === 'foam' && shaped
  const hint = useHint(step === 'done' || running ? null : due ? 'time-to-rinse' : rinsing ? 'rinse' : step, step === 'done' ? undefined : rinsing ? lines.rinse : lines[step], { insist: due, whenQuiet: rinsing ? 5000 : undefined })

  const shapeFoam = () => {
    const next = shape(bath)
    if (next.step === 'towel') return rinseOff()
    playSound('squish')
    setBath(next)
    baby.feel(next.shaped % 2 ? 'giggle' : 'happy', { ms: 900, sound: next.shaped % 3 === 0 ? 'giggle' : undefined, move: 'bounce' })
  }
  const foam = shapeOf(bath)
  const full = step !== 'fill'
  const wrapped = bath.hood
  const glow = (when: boolean, at: Point, r = 140) => (
    <g className="fade" style={{ opacity: when && hint.phase === 'glow' ? 1 : 0 }}>
      <Halo {...at} r={r} strength={2} />
    </g>
  )
  const mud = (head: boolean) =>
    bath.mud
      .filter((mark) => mark.head === head)
      .map((mark) => (
        <g key={mark.id} transform={`translate(${mark.x} ${mark.y})`} data-mud="">
          <Dollop tone={mudTone} size={mark.size} seed={mark.id + 3} />
        </g>
      ))

  return (
    <GameFrame
      backdrop={<Bathroom />}
      ended={ended}
      goodbye={lines.goodbye}
      onAgain={() => {
        setBath(START)
        setEnded(false)
      }}
      endingAt={{ x: 1330, y: 540 }}
    >
      <Here x={BABY.x} y={540} r={370} on={drag.held !== null && !wrapped} />
      <Guide x={196} y={656} scale={0.9} hint={hint} pose={step === 'done' ? 'happy' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} hops={step === 'done' ? 1 : 0} />

      {!wrapped && (
        <>
          <Tap
            takes
            label={step === 'foam' ? 'Foam' : 'Baby'}
            hit={{ x: BABY.x - 170, y: BABY.y - 530, width: 340, height: 390 }}
            onTap={() => {
              if (step === 'foam') return shapeFoam()
              if (full) {
                splash({ x: BABY.x, y: TUB.rim })
                playSound('splash')
              }
              baby.feel('giggle', { sound: full ? undefined : 'giggle', move: 'bounce' })
            }}
          >
            <g transform={`translate(${BABY.x} ${BABY.y}) scale(${BABY.scale})`}>
              <Baby
                look={lookOf(saved)}
                mood={baby.mood}
                under="none"
                legs={false}
                arms={baby.mood === 'giggle' || baby.mood === 'surprise' ? 'up' : 'down'}
                bounces={baby.bounces}
                wriggles={baby.wriggles}
                over={
                  <>
                    {mud(true)}
                    {foam && <Foam bubbles={FOAMS[foam]} />}
                  </>
                }
                front={mud(false)}
              />
            </g>
          </Tap>
          {glow(step === 'foam' && !rinsing, { x: HEAD.x, y: HEAD.y - 60 }, 170)}
        </>
      )}
      <Water level={full || running ? 1 : 0} foam={bath.poured} />
      {running && <path className="arrive" d={`M${TAP.x - 88} ${TAP.y - 8}L${TAP.x - 66} ${TAP.y - 8}L${TAP.x - 62} ${TUB.rim + 20}L${TAP.x - 96} ${TUB.rim + 20}Z`} fill={mix('haze', 'snow', 0.35)} />}
      <TubFront />
      {full &&
        !wrapped &&
        ([{ x: 372, y: 632, Toy: Duck, name: 'Duck' }, { x: 896, y: 636, Toy: Boat, name: 'Boat' }] as const).map(({ x, y, Toy, name }, i) => (
          <g key={name} transform={`translate(${x} ${y})`} className="arrive">
            <Tap
              takes
              label={name}
              onTap={() => {
                playSound(i ? 'splash' : 'squeak')
                if (i) splash({ x, y: y - 20 })
                setSqueaks((now) => now.map((n, j) => (j === i ? n + 1 : n)))
                baby.feel('giggle', { ms: 700 })
              }}
            >
              <Jolt count={squeaks[i] ?? 0} kind={i ? 'wobble' : 'hop'}>
                <Toy />
              </Jolt>
            </Tap>
          </g>
        ))}
      <g transform={`translate(${TAP.x} ${TAP.y})`}>
        {glow(step === 'fill', { x: -20, y: -50 })}
        <Tap
          label="Bath tap"
          disabled={running}
          hit={{ x: -110, y: -140, width: 180, height: 200 }}
          onTap={() => {
            playSound('pour')
            setTurns((n) => n + 1)
            if (step === 'fill') setRunning(true)
            else splash({ x: TAP.x - 78, y: TUB.rim })
          }}
        >
          <Jolt count={turns} kind="wobble">
            <Faucet />
          </Jolt>
        </Tap>
      </g>
      {splashes.n > 0 && (
        <g key={`splash${splashes.n}`} transform={`translate(${splashes.at.x} ${splashes.at.y})`}>
          {[[-190, -60], [-120, -150], [-40, -190], [50, -180], [130, -140], [200, -50]].map(([x = 0, y = 0], i) => (
            <Fly key={i} ms={900} frames={[{ transform: 'translate(0px, 0px)', opacity: 0.9 }, { transform: `translate(${x * 0.7}px, ${y}px)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x}px, 70px)`, opacity: 0 }]}>
              <path d="M0 -20Q17 4 10 13Q0 22 -10 13Q-17 4 0 -20Z" fill={mix('dusk', 'haze', 0.45)} />
            </Fly>
          ))}
        </g>
      )}

      {fizz.n > 0 && (
        <g key={`fizz${fizz.n}`} transform={`translate(${fizz.x} ${TUB.rim - 10})`}>
          {[[-110, -150, 20], [-50, -230, 28], [10, -180, 17], [60, -260, 24], [120, -160, 21]].map(([x = 0, y = 0, r = 20], i) => (
            <Fly key={i} ms={1300} delay={i * 70} frames={[{ transform: 'translate(0px, 0px) scale(0.2)', opacity: 0 }, { transform: `translate(${x * 0.6}px, ${y * 0.5}px) scale(1)`, opacity: 1, offset: 0.35 }, { transform: `translate(${x}px, ${y}px) scale(1.1)`, opacity: 0 }]}>
              <Foam bubbles={[[0, 0, r]]} />
            </Fly>
          ))}
        </g>
      )}

      {wrapped && (
        <g className="arrive">
          <Tap takes label="Baby" hit={{ x: BABY.x - 200, y: 380, width: 400, height: 520 }} onTap={() => baby.feel('giggle', { sound: 'giggle', move: 'bounce' })}>
            <g transform={`translate(${BABY.x} 912) scale(1.2)`}>
              <Baby look={lookOf(saved)} mood={baby.mood} under="none" bounces={baby.bounces} arms="hold" over={<HoodOn hood={wrapped} />} front={<WrapOn hood={wrapped} />} />
            </g>
          </Tap>
        </g>
      )}

      {step === 'bubbles' &&
        [0, 1, 2].map((kind) => (
          <Draggable key={kind} drag={drag} id={`bottle${kind}`} label={`Bubble bath ${kind + 1}`} pose={place(kind)} arrive>
            <Bottle kind={kind} />
          </Draggable>
        ))}
      {glow(step === 'bubbles', place(0))}
      {step === 'scrub' && (
        <>
          {glow(true, SPONGE)}
          <Draggable drag={drag} id="sponge" label="Sponge" pose={SPONGE} size={190} arrive>
            <Sponge />
          </Draggable>
        </>
      )}
      {step === 'foam' && (
        <>
          {glow(rinsing, JUG, 160)}
          <Draggable drag={drag} id="jug" label="Jug" pose={JUG} size={190} arrive>
            <Jug />
          </Draggable>
        </>
      )}
      {step === 'towel' &&
        HOODS.map((hood, i) => (
          <Draggable key={hood} drag={drag} id={hood} label={`${hood} towel`} pose={place(i, 420)} size={166} arrive>
            <HangingTowel hood={hood} />
          </Draggable>
        ))}
      {glow(step === 'towel', place(1, 420), 170)}

      {step === 'fill' && <HintHand hint={hint} from={{ x: TAP.x, y: TAP.y - 90 }} />}
      {step === 'bubbles' && (
        <HintHand hint={hint} from={place(0)} to={{ x: 800, y: 560 }}>
          <Bottle kind={0} />
        </HintHand>
      )}
      {step === 'scrub' && (
        <HintHand hint={hint} from={SPONGE} to={{ x: BABY.x + 50, y: 520 }}>
          <Sponge />
        </HintHand>
      )}
      {step === 'foam' && !rinsing && <HintHand hint={hint} from={{ x: HEAD.x + 20, y: HEAD.y - 90 }} />}
      {rinsing && (
        <HintHand hint={hint} from={JUG} to={{ x: HEAD.x + 60, y: HEAD.y - 90 }}>
          <Jug />
        </HintHand>
      )}
      {step === 'towel' && (
        <HintHand hint={hint} from={place(1, 420)} to={{ x: BABY.x, y: 520 }}>
          <HangingTowel hood="frog" />
        </HintHand>
      )}
    </GameFrame>
  )
}
