import { useCallback, useEffect, useRef, useState } from 'react'
import { GameFrame, Guide, HintHand, playNote, playSound, say, Tap, useHint, useTimeIsUp, type LineId } from '../../core/index.ts'
import { Card } from '../../art/scenery.tsx'
import { MOONLIGHT } from '../../art/night.ts'
import { palette } from '../../art/palette.ts'
import { Belfry } from './art/Belfry.tsx'
import { Bell } from './art/Bell.tsx'
import { Glow, LitWindows, Rope, RopeGlow, TuneCard } from './art/pieces.tsx'
import { BEAM, CARDS, HANGS, middleOf, PIP, ROPE, STRAP, TALL } from './layout.ts'
import { lines } from './lines.ts'
import { BELLS, BUSY, callTime, choose, close, closing, following, nextBell, nextStep, peal, pealed, playback, pull, ring, ropeReady, startRound, TUNE_IDS, TUNES, type Round, type TuneId } from './logic.ts'
import { savedBell } from './saved.ts'

/** Quiet between her last note and hearing it all back: long enough for Pip to say so. */
const BREATH = 2900
const RING_OUT = 1500
/** No bells for this long is a pause. */
const PAUSE = 2600

const SAY: Record<NonNullable<ReturnType<typeof nextStep>>, LineId> = { ring: lines.ring, follow: lines.follow, choose: lines.choose, rope: lines.rope, 'time-for-rope': lines.rope }

export default function SnowyBells() {
  const [round, setRound] = useState(startRound)
  const [rings, setRings] = useState<readonly number[]>(() => BELLS.map(() => 0))
  const { phase, tune } = round
  const called = callTime(round, useTimeIsUp())
  if (called !== round) setRound(called)

  const sound = useCallback((bell: number) => {
    playNote(BELLS[bell]?.midi ?? 72)
    setRings((all) => all.map((count, i) => (i === bell ? count + 1 : count)))
  }, [])

  // The bells playing by themselves, then the small success moment, then the two choices.
  useEffect(() => {
    const timers: number[] = []
    const later = (ms: number, act: () => void) => timers.push(window.setTimeout(act, ms))
    const move = (to: Round['phase']) => setRound((now) => ({ ...now, phase: to }))
    if (phase === 'echo' && tune) {
      const strikes = playback(tune)
      later(700, () => say(lines.listen))
      strikes.forEach(({ bell, at }) => later(BREATH + at, () => sound(bell)))
      later(BREATH + (strikes[strikes.length - 1]?.at ?? 0) + RING_OUT, () => move('glowing'))
    } else if (phase === 'peal') {
      const strikes = peal()
      strikes.forEach(({ bell, at }, i) =>
        later(500 + at, () => {
          sound(bell)
          setRound((now) => pealed(now, i + 1))
        }),
      )
      later(500 + (strikes[strikes.length - 1]?.at ?? 0) + RING_OUT, () => move('glowing'))
    } else if (phase === 'glowing') {
      playSound('chime')
      later(300, () => say(lines.glowing))
      later(2800, () => move('done'))
    }
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [phase, tune, sound])

  // Kept before the bells play it back, so leaving now loses nothing.
  const finishing = phase === 'echo' || phase === 'peal'
  const { last } = round
  const kept = useRef(false)
  useEffect(() => {
    if (finishing && !kept.current) savedBell.set({ bell: last, tune })
    kept.current = finishing
  }, [finishing, last, tune])

  // She has carried on well past the rope: the bells ring themselves down at her next pause.
  const windingDown = closing(round)
  const free = phase === 'play' && windingDown && !following(round)
  useEffect(() => {
    if (!free) return
    const id = window.setTimeout(() => setRound(close), PAUSE)
    return () => window.clearTimeout(id)
  }, [free, round.rung])

  const step = nextStep(round)
  // The cards and the rope arrive while she's busy ringing, so Pip waits for a pause to point them out.
  const hint = useHint(step === 'follow' ? tune : step, step ? SAY[step] : undefined, {
    whenQuiet: step === 'choose' || step === 'rope' ? PAUSE : undefined,
    insist: step === 'time-for-rope' || (step === 'choose' && !round.mentioned && round.rung >= BUSY),
  })
  useEffect(() => {
    if (step === 'choose' && hint.phase === 'show') return () => setRound((now) => ({ ...now, mentioned: true }))
  }, [step, hint.phase])
  const waiting = nextBell(round)

  const ending = phase === 'glowing' || phase === 'done'
  const ropeShows = ropeReady(round) || phase === 'peal'

  const onRing = (bell: number) => {
    sound(bell)
    setRound((now) => ring(now, bell))
  }
  const onChoose = (id: TuneId) => {
    playSound('tap')
    if (phase === 'play' && tune === id) hint.replay()
    else setRound((now) => choose(now, id))
  }

  const ropeNext = step === 'rope' || step === 'time-for-rope'
  const pointAt =
    ropeNext ? { x: ROPE.x - 42, y: ROPE.grip - 20 } : step === 'choose' ? CARDS.star : middleOf(waiting ?? 2)

  return (
    <GameFrame
      backdrop={<Belfry />}
      night={ending ? MOONLIGHT : undefined}
      scenery={<LitWindows lit={round.lit} />}
      ended={phase === 'done'}
      goodbye={lines.goodbye}
      onAgain={() => setRound(startRound())}
      endingAt={{ x: 800, y: 836 }}
      endingScale={0.78}
    >
      {waiting !== null && (
        // A new glow for every note, after a short gap, so two of the same note look like two.
        <g key={round.step} className="arrive" style={{ animationDelay: '260ms', animationFillMode: 'backwards' }} data-glow={waiting + 1}>
          <Glow bell={waiting} />
        </g>
      )}

      <Guide {...PIP} scale={0.9} hint={hint} pose={ending ? 'happy' : hint.phase === 'show' ? 'point' : finishing ? 'look' : 'watch'} hops={ending ? 1 : 0} />

      {HANGS.map(({ x, space, width }, i) => (
        <g key={i} transform={`translate(${x} ${BEAM})`}>
          <Tap label={`Bell ${i + 1}`} anyFinger disabled={phase === 'done'} onTap={() => onRing(i)} hit={{ x: -space / 2, y: 0, width: space, height: Math.max(170, STRAP + width * TALL + 26) }}>
            <Bell bell={i} width={width} rings={rings[i] ?? 0} />
          </Tap>
        </g>
      ))}

      <g className="fade" style={{ opacity: ropeShows ? 1 : 0 }}>
        <Tap label="Pull the rope" disabled={!ropeReady(round)} onTap={() => setRound(pull)} hit={{ x: 1440, y: 440, width: 160, height: 280 }}>
          <g className="fade" style={{ opacity: hint.phase === 'glow' && ropeNext ? 1 : 0 }}>
            <RopeGlow />
          </g>
          <Rope pulled={phase === 'peal'} />
        </Tap>
      </g>

      {phase !== 'done' && (
        <g className="fade" style={{ opacity: ending || phase === 'peal' ? 0 : 1 }}>
          {TUNE_IDS.map((id) => (
            <g key={id} className="fade" style={{ opacity: windingDown && tune !== id ? 0 : 1 }} transform={`translate(${CARDS[id].x} ${CARDS[id].y})`}>
              <g className="fade" style={{ opacity: hint.phase === 'glow' && step === 'choose' ? 1 : 0 }}>
                <Card width={202} height={202} fill={palette.honey} />
              </g>
              <Tap label={TUNES[id].title} disabled={ending || phase === 'peal' || (windingDown && tune !== id)} onTap={() => onChoose(id)} hit={{ x: -104, y: -92, width: 208, height: 176 }}>
                <TuneCard tune={id} chosen={tune === id} />
              </Tap>
            </g>
          ))}
        </g>
      )}

      <HintHand hint={hint} from={{ x: pointAt.x + 8, y: pointAt.y + 10 }} />
    </GameFrame>
  )
}
