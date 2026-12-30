import { createElement, useState, type ComponentType } from 'react'
import { mix } from '../../art/palette.ts'
import { Halo } from '../../art/scenery.tsx'
import { burst, distance, Draggable, GameFrame, Guide, HintHand, playNote, playSound, Tap, useDrag, useHint, useStore, type Point } from '../../core/index.ts'
import { Baby } from '../../worlds/baby-house/shared/Baby.tsx'
import { useAfter, useFeeling } from '../../worlds/baby-house/shared/feeling.ts'
import { inside } from '../../worlds/baby-house/shared/marks.ts'
import { Block, Fly, Here, Thought } from '../../worlds/baby-house/shared/props.tsx'
import { house, lookOf } from '../../worlds/baby-house/shared/saved.ts'
import type { Outfit } from '../../worlds/baby-house/shared/wardrobe.ts'
import { BABY, BLOCKS, Bubble, Covered, Feather, FoldedBlanket, Playroom, StackedBlocks, TOYS_AT, Wand } from './art/Playroom.tsx'
import { lines } from './lines.ts'
import { allDone, choose, finished, GAMES, move, putAway, START, TICKLES, wish, type Toy } from './logic.ts'

const NAMES: Record<Toy, string> = { peek: 'Blanket', tickle: 'Feather', bubbles: 'Bubbles', tower: 'Blocks' }
const PIECE: Record<Toy, ComponentType> = { peek: FoldedBlanket, tickle: Feather, bubbles: Wand, tower: StackedBlocks }
/** Each time the blanket comes off, somebody has been dressing up. */
const SILLY: readonly Outfit[] = [{}, { extra: { style: 'moustache', tint: 1 } }, { hat: { style: 'dino', tint: 3 }, extra: { style: 'glasses', tint: 0 } }]
/** Where the bubbles hang. The last to be blown lands on the baby's nose. */
const BUBBLES = [[250, 640, 64], [330, 330, 74], [590, 230, 62], [840, 360, 78], [960, 610, 66], [1000, 830, 70], [590, 540, 58]].map(([x = 0, y = 0, r = 60]) => ({ x, y, r }))
const SCALE = [72, 74, 76, 77, 79, 81, 83]
const TOWER: Point = { x: 960, y: 880 }
const LOOSE: readonly Point[] = [{ x: 1150, y: 840 }, { x: 1310, y: 850 }, { x: 1460, y: 840 }, { x: 230, y: 850 }]
let rounds = 0

export default function BabyPlay() {
  const saved = useStore(house)
  const [play, setPlay] = useState(START)
  const [popped, setPopped] = useState<readonly number[]>([])
  const [stack, setStack] = useState<readonly number[]>([])
  const [ended, setEnded] = useState(false)
  const { now, moves } = play
  const done = allDone(play)
  const over = finished(play)
  const baby = useFeeling(done ? 'happy' : 'calm')
  const covered = now === 'peek' && moves % 2 === 1
  const spot = TICKLES[moves % TICKLES.length] ?? { x: 0, y: 0 }
  const spotAt: Point = { x: BABY.x + spot.x * BABY.scale, y: BABY.y + spot.y * BABY.scale }

  const tickle = () => {
    setPlay(move(play))
    burst(spotAt, { r: 56 })
    baby.feel('giggle', { ms: 1100, sound: 'giggle', move: moves % 2 ? 'bounce' : 'wriggle' })
  }
  const drag = useDrag({
    onMove(id, at) {
      // One tickle, then on to the next place.
      if (id === 'feather' && at && !over && distance(inside(at, BABY), spot) < 74) tickle()
    },
    onDrop(id, at) {
      if (id === 'feather') {
        if (!over && distance(inside(at, BABY), spot) < 130) tickle()
        return false
      }
      const height = stack.reduce((sum, i) => sum + (BLOCKS[i]?.size ?? 0), 0)
      if (Math.abs(at.x - TOWER.x) > 170 || at.y < TOWER.y - height - 260) return false
      const next = [...stack, Number(id.slice(5))]
      setStack(next)
      setPlay(move(play))
      playNote(67 + next.length * 2)
      baby.feel(next.length === 4 ? 'surprise' : 'happy', { ms: 1000 })
      return true
    },
  })

  const tumbling = now === 'tower' && over
  const [fallen, setFallen] = useState(false)
  useAfter(tumbling && !fallen, 1100, () => {
    setFallen(true)
    baby.feel('giggle', { ms: 1700, sound: 'tumble', move: 'bounce' })
  })
  useAfter(over && (!tumbling || fallen), 1900, () => {
    setPlay(putAway(play))
    setFallen(false)
    setStack([])
    setPopped([])
  })
  useAfter(done, 600, () => {
    playSound('chime')
    baby.feel('giggle', { ms: 1500, move: 'bounce' })
  })
  useAfter(done, 3000, () => setEnded(true))

  const step = done || over ? null : (now ?? 'choose')
  const hint = useHint(step === 'choose' ? `choose${play.played.length}` : step, step ? lines[step] : undefined)
  const wanted = wish(play, rounds)

  const touchBaby = () => {
    if (now !== 'peek' || over) return baby.feel('giggle', { sound: 'giggle', move: 'wriggle' })
    setPlay(move(play))
    if (covered) baby.feel('giggle', { ms: 1500, sound: moves === 1 ? 'coo' : 'giggle', move: 'bounce' })
    else playSound('page')
  }
  const pop = (i: number) => {
    playSound('pop')
    const bubble = BUBBLES[i]
    if (bubble) burst(bubble, { r: bubble.r * 0.8, tone: mix('dusk', 'haze', 0.6) })
    playNote(SCALE[popped.length] ?? 84)
    setPopped([...popped, i])
    setPlay(move(play))
    if (i === 6) baby.feel('surprise', { ms: 1200, move: 'bounce' })
    else baby.feel('happy', { ms: 600 })
  }
  const silly = now === 'peek' && !covered && moves > 0 ? SILLY[moves / 2 - 1] : undefined
  const nextBubble = BUBBLES.findIndex((_, i) => !popped.includes(i))
  const nextBlock = [0, 1, 2, 3].find((i) => !stack.includes(i)) ?? 0
  let top = TOWER.y
  const stacked = stack.map((i) => {
    const size = BLOCKS[i]?.size ?? 0
    top -= size
    return { i, x: TOWER.x + ((i * 7) % 5) * 5 - 10, y: top + size / 2 }
  })

  return (
    <GameFrame
      backdrop={<Playroom />}
      ended={ended}
      goodbye={lines.goodbye}
      onAgain={() => {
        rounds += 1
        setPlay(START)
        setEnded(false)
      }}
      endingAt={{ x: 1310, y: 500 }}
    >
      <Guide x={196} y={472} scale={0.9} hint={hint} pose={done ? 'happy' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} hops={done ? 1 : 0} />
      <Tap takes label={covered ? 'Somebody under a blanket' : 'Baby'} hit={{ x: BABY.x - 190, y: BABY.y - 510, width: 380, height: 520 }} onTap={touchBaby}>
        <g transform={`translate(${BABY.x} ${BABY.y}) scale(${BABY.scale})`}>
          <Baby
            look={lookOf(saved)}
            outfit={silly ? { ...saved.outfit, ...silly } : saved.outfit}
            mood={drag.held?.id === 'feather' && baby.mood === 'calm' ? 'happy' : baby.mood}
            arms={now === 'bubbles' ? 'out' : baby.mood === 'giggle' || done ? 'up' : now === 'tower' && moves > 2 ? 'out' : 'down'}
            bounces={baby.bounces}
            wriggles={baby.wriggles}
            front={covered && <g className="arrive"><Covered /></g>}
          />
        </g>
      </Tap>
      <Thought x={860} y={232} shown={!now && !done}>
        {wanted && (
          <g transform="translate(0 -4) scale(0.86)">
            {createElement(PIECE[wanted])}
          </g>
        )}
      </Thought>

      {!done &&
        GAMES.map((toy) => {
          const { x, y } = TOYS_AT[toy]
          const Piece = PIECE[toy]
          const away = play.played.includes(toy)
          return (
            <g key={toy} transform={`translate(${x} ${y})`}>
              <g className="fade" style={{ opacity: !now && hint.phase === 'glow' && toy === wanted ? 1 : 0 }}>
                <Halo x={0} y={0} r={130} strength={2} />
              </g>
              <Tap
                label={NAMES[toy]}
                disabled={now !== null || away}
                hit={{ x: -108, y: -106, width: 216, height: 212 }}
                onTap={() => {
                  playSound('pick')
                  setPlay(choose(play, toy))
                  baby.feel('giggle', { ms: 900, move: 'bounce' })
                }}
              >
                <g className="fade" style={{ opacity: now === toy ? 0 : away ? 0.45 : 1 }}>
                  <Piece />
                </g>
              </Tap>
            </g>
          )
        })}

      {now === 'tickle' && !over && (
        <>
          <Halo {...spotAt} r={74} strength={2} solid />
          <Draggable drag={drag} id="feather" label="Feather" pose={{ x: 990, y: 640 }} size={190} arrive>
            <Feather />
          </Draggable>
        </>
      )}
      {now === 'bubbles' &&
        BUBBLES.map(({ x, y, r }, i) =>
          popped.includes(i) ? null : (
            <g key={i} transform={`translate(${x} ${y})`}>
              <Tap label={`Bubble ${i + 1}`} onTap={() => pop(i)}>
                <Fly ms={1500} delay={i * 140} frames={[{ transform: `translate(${1160 - x}px, ${600 - y}px) scale(0.15)`, opacity: 0 }, { transform: `translate(${(1160 - x) * 0.6}px, ${(600 - y) * 0.6 - 50}px) scale(0.6)`, opacity: 1, offset: 0.35 }, { transform: 'translate(0px, 0px) scale(1)', opacity: 1 }]} still={[{ opacity: 0 }, { opacity: 1 }]}>
                  <Bubble r={r} />
                </Fly>
              </Tap>
            </g>
          ),
        )}
      {now === 'tower' && !stack.length && (
        <g pointerEvents="none">
          <Halo x={TOWER.x} y={TOWER.y - 20} r={120} ry={46} strength={1.6} />
        </g>
      )}
      {now === 'tower' && <Here x={TOWER.x} y={top - 50} r={150} on={drag.held !== null} />}
      {now === 'tower' &&
        !fallen &&
        BLOCKS.map(({ size, tone, mark }, i) => {
          const placed = stacked.find((each) => each.i === i)
          return (
            <Draggable key={i} drag={drag} id={`block${i}`} label={`${mark} block`} pose={placed ?? { ...(LOOSE[i] ?? TOWER), rotate: i * 5 - 7 }} size={placed ? 100 : 160} arrive disabled={placed !== undefined}>
              <Block size={size} tone={tone} mark={mark} />
            </Draggable>
          )
        })}
      {fallen &&
        stacked.map(({ i, x, y }, n) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <Fly ms={1500} frames={[{ transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 }, { transform: `translate(${(n - 1) * 60 + 40}px, ${n * -20 - 30}px) rotate(${n * 30 + 20}deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(${(n - 1) * 120 + 80}px, ${TOWER.y - y - 40}px) rotate(${n * 90 + 90}deg)`, opacity: 1, offset: 0.75 }, { transform: `translate(${(n - 1) * 130 + 90}px, ${TOWER.y - y - 40}px) rotate(${n * 90 + 90}deg)`, opacity: 0 }]}>
              <Block {...(BLOCKS[i] ?? BLOCKS[0])} />
            </Fly>
          </g>
        ))}

      {step === 'choose' && wanted && <HintHand hint={hint} from={TOYS_AT[wanted]} />}
      {step === 'peek' && <HintHand hint={hint} from={{ x: BABY.x + 20, y: BABY.y - 250 }} />}
      {step === 'tickle' && (
        <HintHand hint={hint} from={{ x: 990, y: 640 }} to={spotAt}>
          <Feather />
        </HintHand>
      )}
      {step === 'bubbles' && BUBBLES[nextBubble] && <HintHand hint={hint} from={BUBBLES[nextBubble]} />}
      {step === 'tower' && (
        <HintHand hint={hint} from={LOOSE[nextBlock] ?? TOWER} to={{ x: TOWER.x, y: top - 60 }}>
          <Block {...(BLOCKS[nextBlock] ?? BLOCKS[0])} />
        </HintHand>
      )}
    </GameFrame>
  )
}
