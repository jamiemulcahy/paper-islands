import { useEffect, useMemo, useState } from 'react'
import { Draggable, GameFrame, Guide, HintHand, inFront, playNote, playSound, say, Tap, useDrag, useHint, type LineId } from '../../core/index.ts'
import { MOONLIGHT } from '../../art/night.ts'
import { mix, palette } from '../../art/palette.ts'
import { Gift } from './art/Gift.tsx'
import { JOURNEY, REINDEER, Team } from './art/Team.tsx'
import { Cloth, Tracks, Yard } from './art/Yard.tsx'
import { lines } from './lines.ts'
import { currentLoad, drop, easeAfter, forSaving, isFull, isLastLoad, LEAN, looseIn, nextLoad, nextMove, resume, slotUnder, startRound, touchSize, type Present, type Round, type Theme } from './logic.ts'
import { progress, savedSleigh } from './saved.ts'
import { outline, toPath, type Shape } from './shapes.ts'

const NAMES: Record<Shape, string> = {
  circle: 'Round present',
  square: 'Square present',
  triangle: 'Triangle present',
  star: 'Star present',
  heart: 'Heart present',
  oblong: 'Tall present',
  hexagon: 'Six-sided present',
  half: 'Half a square',
  dome: 'Half a circle',
}
const SAY: Record<Theme, LineId> = lines

/**
 * packing → settling (the last one lands) → stowing (this load goes in the back) → packing again, three times,
 * then ready (she sends it off) → leaving → waved (chime, Pip hops) → done (the two choices)
 */
type Phase = 'packing' | 'settling' | 'stowing' | 'ready' | 'leaving' | 'waved' | 'done'

function begin(): Round {
  const { draft } = savedSleigh.get()
  if (!draft) return startRound(progress.get().round, progress.get().ease)
  return nextLoad(resume(draft)) // Left just as a load filled up: carry on with the next.
}
const keep = (round: Round) => savedSleigh.set((was) => ({ ...was, draft: forSaving(round) }))

export default function PackTheSleigh() {
  const [round, setRound] = useState(begin)
  const [phase, setPhase] = useState<Phase>(() => (isFull(round) ? 'ready' : 'packing'))
  const [lit, setLit] = useState<string | null>(null)
  const [nods, setNods] = useState(0)
  const [hops, setHops] = useState(0)
  const load = currentLoad(round)

  const drag = useDrag({
    onMove(_id, at) {
      setLit((at && slotUnder(round, at)?.id) ?? null)
    },
    onDrop(id, at) {
      const next = drop(round, id, at)
      setRound(next.round)
      keep(next.round)
      if (next.landed && isFull(next.round)) setPhase('settling')
      return next.landed
    },
  })

  /** Where each present lies: packed, loose in a space too big for it, or on the blanket. */
  const lying = (present: Present) => {
    const home = load.slots.find((each) => each.id === round.packed[present.id])
    if (home) return { at: { x: home.x, y: home.y }, turn: home.rotate, packed: true }
    const roomy = load.slots.find((each) => each.id === round.loose[present.id])
    if (roomy) return { at: looseIn(roomy, present), turn: LEAN, packed: false }
    return { at: present.home, turn: present.tilt, packed: false }
  }
  const move = nextMove(round)
  const demo = move?.present
  const step = phase === 'packing' ? `load-${round.number}-${round.loads.length}` : phase === 'ready' ? 'ready' : null
  const hint = useHint(step, phase === 'ready' ? lines.ready : SAY[load.theme])

  useEffect(() => {
    const later = (ms: number, act: () => void) => {
      const id = window.setTimeout(act, ms)
      return () => window.clearTimeout(id)
    }
    switch (phase) {
      case 'settling':
        return later(700, () => {
          playSound('chime')
          setHops((n) => n + 1)
          setPhase(isLastLoad(round) ? 'ready' : 'stowing')
        })
      case 'stowing':
        return later(1000, () => {
          const next = nextLoad(round)
          setRound(next)
          keep(next)
          setPhase('packing')
        })
      case 'leaving': {
        // Harness bells, fading into the distance.
        const bells = [84, 88, 84, 91].map((note, i) => window.setTimeout(() => playNote(note), 250 + i * 420))
        const stop = later(JOURNEY + 200, () => {
          playSound('chime')
          say(lines.away)
          setHops((n) => n + 1)
          setPhase('waved')
        })
        return () => {
          bells.forEach((id) => window.clearTimeout(id))
          stop()
        }
      }
      case 'waved':
        return later(2600, () => setPhase('done'))
    }
  }, [phase, round])

  const sendOff = () => {
    // Saved before it leaves, so going home now still keeps her sleigh.
    const { number, levels } = forSaving(round)
    savedSleigh.set({ draft: null, finished: { number, levels } })
    progress.set({ round: number + 1, ease: easeAfter(round.ease, round.misses) })
    playSound('tap')
    setPhase('leaving')
  }
  const greet = () => {
    playNote(88)
    setNods((n) => n + 1)
  }
  const again = () => {
    setRound(startRound(progress.get().round, progress.get().ease))
    setPhase('packing')
  }

  const away = phase === 'leaving' || phase === 'waved' || phase === 'done'
  /** Evening falls once it's up there, so nothing big fades while it's moving. */
  const arrived = phase === 'waved' || phase === 'done'
  const full = phase === 'ready' || away
  const stowing = phase === 'stowing'
  const hintGlow = hint.phase === 'glow'
  const scenery = useMemo(
    () => (
      <g key={round.number} className="arrive">
        <Team loads={round.loads} stowing={stowing} full={full} away={away} nods={nods} glow={hintGlow && phase === 'ready'} />
      </g>
    ),
    [round.number, round.loads, stowing, full, away, nods, hintGlow, phase],
  )
  const glowing = lit && load.slots.find((slot) => slot.id === lit)

  return (
    <GameFrame backdrop={<Yard />} night={arrived ? MOONLIGHT : undefined} scenery={scenery} ended={phase === 'done'} goodbye={lines.goodbye} onAgain={again} endingAt={{ x: 800, y: 800 }}>
      {/* Out here rather than in the still yard, so folding it away doesn't redraw the hills. */}
      <g className="fade" style={{ opacity: away ? 0 : 1 }}>
        <Cloth />
      </g>
      <g className="fade" style={{ opacity: arrived ? 1 : 0 }}>
        <Tracks />
      </g>
      <Guide x={168} y={892} scale={0.94} hint={hint} pose={away ? 'happy' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} hops={hops} />

      {!away && (
        <Tap label="Reindeer" onTap={phase === 'ready' ? sendOff : greet} hit={{ x: 1262, y: 200, width: 300, height: 480 }}>
          {null}
        </Tap>
      )}
      {phase === 'ready' && (
        <Tap label="Sleigh" onTap={sendOff} hit={{ x: 280, y: 230, width: 970, height: 450 }}>
          {null}
        </Tap>
      )}

      {/* Every empty space warms a little while she holds a present. Which one it fits is for her to see. */}
      {!full && (
        <g className="fade" style={{ opacity: drag.held ? 0.38 : 0 }} pointerEvents="none">
          {load.slots
            .filter((slot) => !Object.values(round.packed).includes(slot.id))
            .map((slot) => (
              <path key={slot.id} d={toPath(outline(slot.shape, slot.size))} transform={`translate(${slot.x} ${slot.y}) rotate(${slot.rotate})`} fill={palette.honey} />
            ))}
        </g>
      )}

      {glowing && (
        <path
          key={glowing.id}
          className="arrive"
          data-lit={glowing.id}
          pointerEvents="none"
          d={toPath(outline(glowing.shape, glowing.size))}
          transform={`translate(${glowing.x} ${glowing.y}) rotate(${glowing.rotate})`}
          fill={mix('honey', 'snow', 0.5)}
        />
      )}

      {!full && (
        <g className="fade" style={{ opacity: stowing ? 0 : 1 }}>
          {inFront(load.presents, drag.frontId).map((present) => {
            const { at, turn, packed } = lying(present)
            return (
              <Draggable key={present.id} drag={drag} id={present.id} label={NAMES[present.shape]} pose={at} size={touchSize(present)} lift={1.05} arrive disabled={packed}>
                <g className="piece" style={{ transform: `rotate(${turn}deg)` }}>
                  {/* A warm rim: picked up with a tap, or the one to try next. */}
                  <path
                    className="fade"
                    d={toPath(outline(present.shape, present.size))}
                    transform="scale(1.13)"
                    fill={mix('honey', 'snow', 0.35)}
                    style={{ opacity: !packed && ((drag.held?.id === present.id && drag.held.mode === 'carry') || (hintGlow && present === demo)) ? 1 : 0 }}
                  />
                  <Gift shape={present.shape} size={present.size} wrap={present.wrap} />
                </g>
              </Draggable>
            )
          })}
        </g>
      )}

      {phase === 'ready' ? (
        <HintHand hint={hint} from={{ x: REINDEER.x, y: 500 }} />
      ) : (
        move && demo && (
          <HintHand key={step} hint={hint} from={lying(demo).at} to={move.slot}>
            <g transform={`rotate(${lying(demo).turn})`}>
              <Gift shape={demo.shape} size={demo.size} wrap={demo.wrap} />
            </g>
          </HintHand>
        )
      )}
    </GameFrame>
  )
}
