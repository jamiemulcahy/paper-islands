import { useEffect, useState } from 'react'
import { Draggable, GameFrame, Guide, HintHand, inFront, playSound, say, Tap, useDrag, useHint, useTimeIsUp, type Point } from '../../core/index.ts'
import { mix } from '../../art/palette.ts'
import { Halo } from '../../art/scenery.tsx'
import { Ornament } from './art/Ornament.tsx'
import { PEG, PegRails, Room, Switch } from './art/Room.tsx'
import { Lights, LightString, Tree } from './art/Tree.tsx'
import { lines } from './lines.ts'
import { drop, ENOUGH, forSaving, isTreetop, KINDS, PLENTY, startRound, TREE, type Hung, type Kind, type Piece } from './logic.ts'
import { savedTree } from './saved.ts'

const NAMES: Record<Kind, string> = {
  bauble: 'Striped bauble',
  star: 'Star',
  cane: 'Candy cane',
  drop: 'Spotty bauble',
  mitten: 'Mitten',
  snowflake: 'Snowflake',
  cone: 'Pine cone',
  heart: 'Gingerbread heart',
  bell: 'Bell',
}

/** The room by the light of the tree alone: deep, but still warm. */
const LAMPS_OUT = mix('plum', 'ginger', 0.25)

const SWITCH: Point = { x: 230, y: 664 }

function pegFor(kind: Kind): Point {
  const slot = KINDS.indexOf(kind)
  return { x: PEG.columns[slot % 3] ?? 0, y: (PEG.rails[Math.floor(slot / 3)] ?? 0) + 72 }
}

/** On the tree, pieces are a little smaller and lean a little, each its own way. */
function hungPose(piece: Hung) {
  if (isTreetop(piece)) return { x: piece.x, y: piece.y, scale: 1.25 }
  return { x: piece.x, y: piece.y, scale: 0.86, rotate: ((piece.tint * 7 + KINDS.indexOf(piece.kind) * 5) % 11) - 5 }
}

/** making → lighting (bulbs come on) → glowing (chime, Pip hops) → done (the two choices) */
type Phase = 'making' | 'lighting' | 'glowing' | 'done'

export default function TrimTheTree() {
  const [round, setRound] = useState(() => startRound(savedTree.get().draft))
  const [phase, setPhase] = useState<Phase>('making')
  const making = phase === 'making'

  const drag = useDrag({
    onDrop(id, at) {
      const next = drop(round, id, at)
      if (!next) return false
      setRound(next)
      savedTree.set((saved) => ({ ...saved, draft: forSaving(next.hung) }))
      return true
    },
  })

  const switchReady = round.hung.length >= ENOUGH
  const timeUp = useTimeIsUp()
  /** Plenty is hung, or playtime is over: the switch gets pointed out once, whatever she's doing. */
  const [due, setDue] = useState(false)
  if (making && switchReady && !due && (timeUp || round.hung.length >= PLENTY)) setDue(true)
  const boardEmpty = round.pegs.length === 0
  const hint = useHint(!making ? null : !switchReady ? 'hang' : boardEmpty ? 'only-lights' : due ? 'time-for-lights' : 'lights', switchReady ? lines.lights : lines.hang, { insist: due })

  useEffect(() => {
    if (phase === 'lighting') {
      const id = window.setTimeout(() => {
        setPhase('glowing')
        playSound('chime')
        say(lines.glowing)
      }, 2600)
      return () => window.clearTimeout(id)
    }
    if (phase === 'glowing') {
      const id = window.setTimeout(() => setPhase('done'), 2600)
      return () => window.clearTimeout(id)
    }
  }, [phase])

  const lightUp = () => {
    playSound('lights')
    // Saved before the show starts, so leaving now still keeps her tree.
    savedTree.set({ draft: [], finished: forSaving(round.hung) })
    setPhase('lighting')
  }

  const notYet = () => {
    playSound('tap')
    hint.replay()
  }

  const again = () => {
    setRound(startRound())
    setDue(false)
    setPhase('making')
  }

  const pieces: (Piece | Hung)[] = [...round.hung, ...round.pegs]
  const isHung = (piece: Piece | Hung): piece is Hung => 'x' in piece
  const demo = round.pegs.find((piece) => piece.kind === 'bauble')
  const finished = phase === 'glowing' || phase === 'done'

  return (
    <GameFrame
      backdrop={<Room />}
      night={making ? undefined : LAMPS_OUT}
      scenery={
        <>
          <Tree />
          <LightString />
        </>
      }
      ended={phase === 'done'}
      goodbye={lines.goodbye}
      onAgain={again}
      endingAt={{ x: 1310, y: 520 }}
    >
      <Lights on={!making} slowly={!making} />
      <Guide x={236} y={522} scale={0.92} hint={hint} pose={finished ? 'happy' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} hops={finished ? 1 : 0} />

      <g transform={`translate(${SWITCH.x} ${SWITCH.y})`}>
        <g className="fade" style={{ opacity: hint.phase === 'glow' && switchReady ? 1 : 0 }}>
          <Halo x={0} y={0} r={170} strength={2} />
        </g>
        {/* There from the start with its lid shut. Touching it then shows what to do first. */}
        <Tap label={switchReady ? 'Switch on the lights' : 'Light switch, not ready yet'} disabled={!making} onTap={switchReady ? lightUp : notYet} hit={{ x: -100, y: -88, width: 200, height: 170 }}>
          <Switch on={!making} ready={switchReady} />
        </Tap>
      </g>

      <g className="fade" style={{ opacity: making ? 1 : 0 }}>
        <PegRails />
        <g className="fade" style={{ opacity: hint.phase === 'glow' && !switchReady ? 1 : 0 }}>
          <Halo {...pegFor('bauble')} r={120} strength={2} />
        </g>
      </g>

      {inFront(pieces, drag.frontId).map((piece) => {
        const hung = isHung(piece)
        if (!hung && !making) return null
        return (
          <Draggable
            key={piece.id}
            drag={drag}
            id={piece.id}
            label={NAMES[piece.kind]}
            pose={hung ? hungPose(piece) : pegFor(piece.kind)}
            size={hung ? 130 : 166}
            lift={hung ? 1.25 : 1.12}
            rest={hung && isTreetop(piece) ? 'land' : 'swing'}
            arrive={!hung}
            disabled={!making}
          >
            <Ornament kind={piece.kind} tint={piece.tint} loop={!hung || !isTreetop(piece)} />
          </Draggable>
        )
      })}

      {switchReady ? (
        <HintHand hint={hint} from={{ x: SWITCH.x + 10, y: SWITCH.y + 8 }} />
      ) : (
        demo && (
          <HintHand hint={hint} from={pegFor('bauble')} to={{ x: TREE.x + 90, y: 480 }}>
            <Ornament kind={demo.kind} tint={demo.tint} />
          </HintHand>
        )
      )}
    </GameFrame>
  )
}
