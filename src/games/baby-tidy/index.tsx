import { useState } from 'react'
import { Halo } from '../../art/scenery.tsx'
import { distance, Draggable, GameFrame, Guide, HintHand, inFront, playNote, playSound, say, Tap, useDrag, useHint, useStore, type Point } from '../../core/index.ts'
import { Baby } from '../../worlds/baby-house/shared/Baby.tsx'
import { Garment } from '../../worlds/baby-house/shared/clothes.tsx'
import { useAfter, useFeeling } from '../../worlds/baby-house/shared/feeling.ts'
import { Fly, Here, Jolt, Sock } from '../../worlds/baby-house/shared/props.tsx'
import { house, lookOf } from '../../worlds/baby-house/shared/saved.ts'
import { Airer, AIRER, BABY, BasketFront, BoxFront, HOMES, Peg, Thing, TidyRoom } from './art/TidyRoom.tsx'
import { lines } from './lines.ts'
import { FLOOR, homeOf, pair, prank, putAway, start, THINGS, upToSomething, type Home, type ThingId } from './logic.ts'

/** Where something rests once it's put away. */
function awayPose(id: ThingId): Point & { scale: number; rotate: number } {
  const home = homeOf(id)
  const place = THINGS.filter((thing) => thing.home === home).findIndex((thing) => thing.id === id)
  const { x, y } = HOMES[home]
  if (home === 'books') return { x: x - 98 + place * 98, y: y + 102, scale: 0.78, rotate: 0 }
  if (home === 'toys') return { x: x - 112 + place * 56, y: y - 70 - (place % 2) * 24, scale: 0.72, rotate: place * 9 - 18 }
  return { x: x - 84 + place * 56, y: y - 64 - (place % 2) * 14, scale: 0.6, rotate: place * 12 - 18 }
}
const homeAt = (at: Point): Home | null =>
  (Object.keys(HOMES) as Home[]).find((home) => {
    const { x, y, width, height } = HOMES[home]
    return Math.abs(at.x - x) < width / 2 + 32 && Math.abs(at.y - y) < height / 2 + 60
  }) ?? null
const onFloor = (id: ThingId): Point => FLOOR[THINGS.findIndex((thing) => thing.id === id)] ?? { x: 0, y: 0 }
const LOOSE: readonly Point[] = [{ x: 640, y: 866 }, { x: 990, y: 872 }, { x: 1340, y: 866 }]
let rounds = 0

export default function BabyTidy() {
  const saved = useStore(house)
  const [tidy, setTidy] = useState(() => start(rounds))
  const [hops, setHops] = useState<Record<Home, number>>({ toys: 0, books: 0, washing: 0 })
  const [over, setOver] = useState<Home | null>(null)
  const [ended, setEnded] = useState(false)
  const { step } = tidy
  const mischief = upToSomething(tidy)
  const baby = useFeeling(step === 'done' ? 'happy' : 'calm')
  /** Socks wait on the floor in a different order from the ones on the airer. */
  const loose = [...tidy.socks.slice(1), ...tidy.socks.slice(0, 1)]
  const gap = (sock: number): Point => ({ x: AIRER.x[tidy.socks.indexOf(sock)]?.[1] ?? 0, y: AIRER.y })

  const drag = useDrag({
    onMove(id, at) {
      const next = at && !id.startsWith('sock') ? homeAt(at) : null
      if (next !== over) setOver(next)
    },
    onDrop(id, at) {
      if (id.startsWith('sock')) {
        const sock = Number(id.slice(4))
        const onto = tidy.socks.find((other) => distance(at, gap(other)) < 130 || distance(at, { x: gap(other).x - 160, y: AIRER.y }) < 80)
        if (onto === undefined) return false
        const next = pair(tidy, sock, onto)
        if (next === tidy) {
          baby.feel('surprise', { ms: 700 })
          return false
        }
        setTidy(next)
        playNote(72 + next.paired.length * 4)
        baby.feel('happy', { ms: 900, move: 'bounce' })
        return true
      }
      const thing = THINGS.find((each) => each.id === id)
      const home = homeAt(at)
      if (!thing || !home) return false
      const next = putAway(tidy, thing.id, home)
      if (next === tidy) {
        baby.feel('raspberry', { ms: 700, sound: 'raspberry' })
        return false
      }
      setTidy(next)
      setHops((now) => ({ ...now, [home]: now[home] + 1 }))
      if (!upToSomething(next)) baby.feel('happy', { ms: 700 })
      return true
    },
  })
  useAfter(mischief && !drag.held, 900, () => {
    setTidy(prank(tidy))
    baby.feel('giggle', { ms: 1800, sound: 'giggle', move: 'bounce' })
    say(lines.oops)
  })
  useAfter(step === 'done', 900, () => {
    playSound('chime')
    baby.feel('giggle', { ms: 1700, sound: 'giggle', move: 'bounce' })
  })
  useAfter(step === 'done', 3200, () => setEnded(true))
  const hint = useHint(step === 'done' || mischief ? null : step, step === 'done' ? undefined : lines[step])

  const first = tidy.floor[0]
  const firstSock = loose.find((sock) => !tidy.paired.includes(sock)) ?? 0
  const looseAt = (sock: number) => LOOSE[loose.indexOf(sock)] ?? { x: 0, y: 0 }
  const target = first && HOMES[homeOf(first)]
  const things = inFront(THINGS.filter(({ id }) => tidy.floor.includes(id)), drag.frontId)
  const lit = over && drag.held ? HOMES[over] : null

  return (
    <GameFrame
      backdrop={<TidyRoom />}
      ended={ended}
      goodbye={lines.goodbye}
      onAgain={() => {
        rounds += 1
        setTidy(start(rounds))
        setEnded(false)
      }}
      endingAt={{ x: 990, y: 806 }}
      endingScale={0.9}
    >
      <Guide x={900} y={188} scale={0.76} hint={hint} pose={step === 'done' ? 'happy' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} hops={step === 'done' ? 1 : tidy.pranks} />
      {/* All three, so it says where things go without saying which. */}
      {(Object.keys(HOMES) as Home[]).map((home) => (
        <Here key={home} x={HOMES[home].x} y={HOMES[home].y} r={190} on={drag.held !== null && step === 'sort'} />
      ))}
      <g className="fade" style={{ opacity: lit ? 1 : 0 }}>{lit && <Halo x={lit.x} y={lit.y} r={230} strength={1.8} />}</g>
      {tidy.away.map((id) => {
        const { x, y, scale, rotate } = awayPose(id)
        return (
          <g key={id} transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} pointerEvents="none" data-away={id}>
            {/* Drops in from above, and stays. */}
            <Fly ms={420} still={[{ opacity: 0 }, { opacity: 1 }]} frames={[{ transform: 'translate(0px, -110px)', opacity: 0 }, { transform: 'translate(0px, 0px)', opacity: 1, offset: 0.55 }, { transform: 'translate(0px, -16px)', opacity: 1, offset: 0.78 }, { transform: 'translate(0px, 0px)', opacity: 1 }]}>
              <Thing id={id} />
            </Fly>
          </g>
        )
      })}
      {(['toys', 'washing'] as const).map((home) => (
        <g key={home} transform={`translate(${HOMES[home].x} ${HOMES[home].y})`} pointerEvents="none">
          <Jolt count={hops[home]}>
            <g transform={`translate(${-HOMES[home].x} ${-HOMES[home].y})`}>{home === 'toys' ? <BoxFront /> : <BasketFront />}</g>
          </Jolt>
        </g>
      ))}

      <Tap label="Baby" hit={{ x: BABY.x - 170, y: BABY.y - 390, width: 340, height: 400 }} onTap={() => baby.feel('giggle', { sound: 'giggle', move: 'wriggle' })}>
        <g transform={`translate(${BABY.x} ${BABY.y}) scale(${BABY.scale})`}>
          <Baby
            look={lookOf(saved)}
            outfit={step === 'done' ? { ...saved.outfit, hat: undefined } : saved.outfit}
            mood={baby.mood}
            arms={mischief || baby.mood === 'giggle' ? 'up' : 'down'}
            bounces={baby.bounces}
            wriggles={baby.wriggles}
            over={
              // The very last thing to turn up is on the baby's head.
              step === 'done' && (
                <g className="arrive" transform="translate(0 -398) rotate(180) scale(1.5)">
                  <Garment slot="bottom" worn={{ style: 'shorts', tint: 2 }} />
                </g>
              )
            }
          />
        </g>
      </Tap>

      {step === 'sort' && first && hint.phase === 'glow' && <Halo {...onFloor(first)} r={120} strength={2} />}
      {things.map(({ id }) => (
        <Draggable key={id} drag={drag} id={id} label={id.replace('-', ' ')} pose={onFloor(id)} arrive={tidy.pranks > 0} disabled={mischief}>
          <Thing id={id} />
        </Draggable>
      ))}

      {step !== 'sort' && !ended && (
        <g className="arrive">
          <Airer />
          {tidy.socks.map((sock, i) => (
            <g key={sock}>
              <g transform={`translate(${AIRER.x[i]?.[0] ?? 0} ${AIRER.y})`} pointerEvents="none">
                <Sock kind={sock} />
                <Peg />
              </g>
              <g transform={`translate(${gap(sock).x} ${AIRER.y})`} pointerEvents="none">
                {!tidy.paired.includes(sock) && <path d="M-24 -44L24 -46Q24 -10 26 0Q48 8 58 22Q62 42 40 44L-6 46Q-24 44 -24 22Z" fill="#ffffff" fillOpacity={0.35} stroke="#ffffff" strokeWidth={4} strokeDasharray="10 9" />}
              </g>
            </g>
          ))}
          {step === 'socks' && hint.phase === 'glow' && <Halo {...looseAt(firstSock)} r={110} strength={2} />}
        </g>
      )}
      {step !== 'sort' &&
        !ended &&
        loose.map((sock) => {
          const hung = tidy.paired.includes(sock)
          return (
            <Draggable key={sock} drag={drag} id={`sock${sock}`} label={`Sock ${sock + 1}`} pose={hung ? gap(sock) : { ...looseAt(sock), rotate: 20, scale: 1.2 }} size={hung ? 100 : 160} disabled={hung} arrive>
              <Sock kind={sock} />
              {hung && <Peg />}
            </Draggable>
          )
        })}

      {step === 'sort' && first && target && (
        <HintHand hint={hint} from={onFloor(first)} to={{ x: target.x, y: target.y - 30 }}>
          <Thing id={first} />
        </HintHand>
      )}
      {step === 'socks' && (
        <HintHand hint={hint} from={looseAt(firstSock)} to={gap(firstSock)}>
          <Sock kind={firstSock} />
        </HintHand>
      )}
    </GameFrame>
  )
}
