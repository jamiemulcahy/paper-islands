import { useState } from 'react'
import { disc } from '../../art/cut.ts'
import { mix, palette } from '../../art/palette.ts'
import { Halo } from '../../art/scenery.tsx'
import { burst, distance, Draggable, GameFrame, Guide, HintHand, playSound, Tap, useDrag, useHint, useStore, type Point } from '../../core/index.ts'
import { Baby, NAPPIES } from '../../worlds/baby-house/shared/Baby.tsx'
import { useAfter, useFeeling } from '../../worlds/baby-house/shared/feeling.ts'
import { inside } from '../../worlds/baby-house/shared/marks.ts'
import { Dollop, Flannel, Fly, Here, Jolt, Thought, Whiff } from '../../worlds/baby-house/shared/props.tsx'
import { house, keep, lookOf } from '../../worlds/baby-house/shared/saved.ts'
import { BABY, Bin, BIN, Bundle, ChangingRoom, FoldedNappy, Muslin, PowderPot, TabStrip, ToyPiece, TRAY } from './art/Changing.tsx'
import { lines } from './lines.ts'
import { bin, give, puff, PUFFS, putOn, start, tab, TOYS, wipe, type Change } from './logic.ts'

const MIDDLE: Point = { x: BABY.x, y: BABY.y - 60 }
const CHEST: Point = { x: BABY.x, y: BABY.y - 200 }
const place = (i: number): Point => ({ x: TRAY.x[i] ?? 0, y: TRAY.y })
const CLOTH: Point = { x: TRAY.x[1], y: TRAY.y + 38 }
const tabAt = (side: 0 | 1): Point => ({ x: BABY.x + (side ? 1 : -1) * 112, y: BABY.y - 70 })
let rounds = 0

export default function BabyNappy() {
  const saved = useStore(house)
  const [change, setChange] = useState(() => start(rounds))
  const [ended, setEnded] = useState(false)
  const [binned, setBinned] = useState(0)
  const [overBin, setOverBin] = useState(false)
  const { step } = change
  const baby = useFeeling(step === 'done' ? 'happy' : step === 'toy' ? 'fuss' : step === 'open' ? 'sour' : 'calm')

  const wiped = (next: Change, at: Point) => {
    setChange(next)
    burst(at, { r: 74, tone: palette.snow })
    playSound('scrub')
    if (next.step === 'toy') return playSound('grumble')
    if (next.jam.length % 2 === 0) baby.feel('giggle', { ms: 900, sound: 'giggle', move: 'wriggle' })
  }
  const drag = useDrag({
    onMove(id, at) {
      if (id === 'bundle') {
        const over = at !== null && distance(at, BIN) < 330
        if (over !== overBin) setOverBin(over)
      }
      if (id !== 'flannel' || !at) return
      const next = wipe(change, inside(at, BABY), 48)
      if (next !== change) wiped(next, at)
    },
    onDrop(id, at) {
      if (id === 'bundle') {
        if (distance(at, { x: BIN.x, y: BIN.y - 40 }) > 260) return false
        setChange(bin(change))
        setBinned((n) => n + 1)
        baby.feel('happy', { sound: 'burp' }) // The bin's opinion.
        return true
      }
      if (id === 'flannel') {
        const next = wipe(change, inside(at, BABY), 88)
        if (next !== change) wiped(next, at)
        return false
      }
      if (distance(at, CHEST) > 330) return false
      const toy = TOYS.find((each) => each === id)
      if (toy) {
        const next = give(change, toy)
        if (next === change) {
          baby.feel('raspberry', { ms: 900, sound: 'raspberry', move: 'wriggle' })
          return false
        }
        setChange(next)
        baby.feel('giggle', { sound: toy === 'rattle' ? 'rattle' : 'squeak', move: 'bounce' })
        return true
      }
      const nappy = Number(id.slice(5))
      setChange(putOn(change, nappy))
      keep({ nappy })
      baby.feel('happy', { sound: 'coo' })
      return true
    },
  })
  useAfter(step === 'done', 500, () => {
    playSound('chime')
    baby.feel('giggle', { ms: 1600, move: 'bounce' })
  })
  useAfter(step === 'done', 3000, () => setEnded(true))
  const hint = useHint(step === 'done' ? null : step, step === 'done' ? undefined : lines[step])

  const doTab = (side: 0 | 1) => {
    const next = tab(change, side)
    setChange(next)
    playSound('pop')
    burst(tabAt(side), { r: 46 })
    if (step === 'open') baby.feel('surprise', { ms: 500 })
  }
  const doPuff = () => {
    const next = puff(change)
    setChange(next)
    playSound('drift')
    if (next.puffs >= PUFFS) baby.feel('surprise', { ms: 1300, sound: 'sneeze', move: 'bounce' })
    else baby.feel('giggle', { ms: 700 })
  }
  const glow = (when: boolean, at: Point, r = 130) => (
    <g className="fade" style={{ opacity: when && hint.phase === 'glow' ? 1 : 0 }}>
      <Halo {...at} r={r} strength={2} />
    </g>
  )
  const jam = (head: boolean) =>
    step === 'wipe' &&
    change.jam
      .filter((mark) => mark.head === head)
      .map((mark) => (
        <g key={mark.id} transform={`translate(${mark.x} ${mark.y})`} data-jam="">
          <Dollop tone={mix('berry', 'plum', 0.2)} size={mark.size} seed={mark.id + 2} />
        </g>
      ))
  const wearing = step === 'open' ? saved.nappy : change.nappy
  const tabbed = step === 'open' || step === 'fasten' || step === 'done'
  const tabTone = mix(NAPPIES[(wearing ?? 0) % 3]?.fill ?? palette.snow, 'honey', 0.35)
  const demoTab = change.tabs[0] ? 1 : 0

  return (
    <GameFrame
      backdrop={<ChangingRoom />}
      ended={ended}
      goodbye={lines.goodbye}
      onAgain={() => {
        rounds += 1
        setChange(start(rounds))
        setEnded(false)
      }}
      endingAt={{ x: 1336, y: 400 }}
    >
      <Here {...CHEST} on={drag.held !== null && step !== 'bin'} />
      <Here {...BIN} r={250} on={drag.held !== null && step === 'bin'} />
      <Guide x={186} y={568} scale={0.9} hint={hint} facing={step === 'open' || step === 'bin' ? 'left' : 'right'} pose={step === 'done' ? 'happy' : drag.held ? 'look' : hint.phase === 'show' && step !== 'open' && step !== 'bin' ? 'point' : 'watch'} hops={step === 'done' ? 1 : 0} />

      <Tap takes label="Baby" hit={{ x: BABY.x - 170, y: BABY.y - 510, width: 340, height: 330 }} onTap={() => baby.feel('giggle', { sound: 'giggle', move: 'wriggle' })}>
        <g transform={`translate(${BABY.x} ${BABY.y}) scale(${BABY.scale})`}>
          <Baby
            look={lookOf(saved)}
            mood={baby.mood}
            under={wearing === null ? 'none' : 'nappy'}
            nappy={wearing ?? 0}
            arms={change.given && step !== 'done' ? 'hold' : step === 'toy' || step === 'done' ? 'up' : baby.mood === 'giggle' ? 'out' : 'down'}
            bounces={baby.bounces}
            wriggles={baby.wriggles}
            over={jam(true)}
            front={
              <>
                {wearing === null && <Muslin />}
                {tabbed && ([0, 1] as const).map((side) => <TabStrip key={side} side={side ? 1 : -1} done={step === 'done' || (step === 'open') !== change.tabs[side]} tone={tabTone} />)}
                {jam(false)}
                {change.given && step !== 'done' && (
                  <g transform="translate(4 -118) rotate(-12)">
                    <ToyPiece toy={change.given} />
                  </g>
                )}
              </>
            }
          />
        </g>
      </Tap>
      {(step === 'open' || step === 'fasten') &&
        ([0, 1] as const).map((side) => (
          <g key={side} transform={`translate(${tabAt(side).x} ${tabAt(side).y})`}>
            {glow(!change.tabs[side], { x: 0, y: 0 }, 90)}
            <Tap label={`${side ? 'Right' : 'Left'} tab`} disabled={change.tabs[side]} hit={{ x: side ? -100 : -110, y: -80, width: 210, height: 160 }} onTap={() => doTab(side)}>
              {null}
            </Tap>
          </g>
        ))}
      {step === 'open' &&
        [-1, 1].map((side) => (
          <g key={side} transform={`translate(${BABY.x + side * 208} ${BABY.y - 150}) scale(1.5)`}>
            <Whiff x={70} y={0} strength={1} />
          </g>
        ))}
      <Thought x={960} y={250} shown={step === 'toy'}>
        <g transform="translate(-2 0) scale(0.92)">
          <ToyPiece toy={change.wish} />
        </g>
      </Thought>

      <g transform={`translate(${BIN.x} ${BIN.y})`}>
        <Tap
          takes
          label="Bin"
          hit={{ x: -110, y: -110, width: 220, height: 250 }}
          onTap={() => {
            playSound('burp')
            setBinned((n) => n + 1)
          }}
        >
          <Jolt count={binned} kind="squash">
            <Bin open={step === 'bin' && (overBin || drag.held?.id === 'bundle')} />
          </Jolt>
        </Tap>
      </g>
      {binned > 0 && (
        <g key={`whiff${binned}`} transform={`translate(${BIN.x} ${BIN.y - 80})`}>
          <Fly ms={1500} frames={[{ transform: 'translate(0px, 30px)', opacity: 0 }, { transform: 'translate(0px, -30px)', opacity: 1, offset: 0.35 }, { transform: 'translate(0px, -110px)', opacity: 0 }]}>
            <Whiff x={0} y={0} strength={1} />
          </Fly>
        </g>
      )}

      {step === 'bin' && (
        <>
          {glow(true, MIDDLE)}
          <Draggable drag={drag} id="bundle" label="Old nappy" pose={MIDDLE} size={190} arrive>
            <Whiff x={0} y={-66} strength={1} />
            <Bundle />
          </Draggable>
        </>
      )}
      {step === 'wipe' && (
        <>
          {glow(true, place(1))}
          <Draggable drag={drag} id="flannel" label="Flannel" pose={CLOTH} size={190} arrive>
            <Flannel />
          </Draggable>
        </>
      )}
      {step === 'toy' && (
        <>
          {glow(true, place(TOYS.indexOf(change.wish)))}
          {TOYS.map((toy, i) => (
            <Draggable key={toy} drag={drag} id={toy} label={toy} pose={place(i)} arrive>
              <ToyPiece toy={toy} />
            </Draggable>
          ))}
        </>
      )}
      {step === 'powder' && (
        <g transform={`translate(${TRAY.x[1]} ${TRAY.y})`} className="arrive">
          {glow(true, { x: 0, y: 0 })}
          <Tap label="Powder" hit={{ x: -100, y: -110, width: 200, height: 200 }} onTap={doPuff}>
            <Jolt count={change.puffs} kind="squash">
              <PowderPot />
            </Jolt>
          </Tap>
        </g>
      )}
      {change.puffs > 0 && (step === 'powder' || step === 'fresh') && (
        <g key={`puff${change.puffs}`} transform={`translate(${MIDDLE.x} ${MIDDLE.y})`}>
          {[[-150, -80, 46], [-60, -150, 58], [50, -140, 54], [150, -70, 46], [0, -60, 62]].map(([x = 0, y = 0, r = 0], i) => (
            <Fly key={i} ms={change.puffs === PUFFS ? 1700 : 1200} frames={[{ transform: 'translate(0px, 0px) scale(0.3)', opacity: 0 }, { transform: `translate(${x * 0.7}px, ${y * 0.7}px) scale(1)`, opacity: 0.92, offset: 0.3 }, { transform: `translate(${x * 1.3}px, ${y * 1.5}px) scale(1.25)`, opacity: 0 }]}>
              <path d={disc(0, 0, r, i + 2, 0.06)} fill={mix('snow', '#ffffff', 0.5)} />
            </Fly>
          ))}
        </g>
      )}
      {step === 'fresh' && (
        <>
          {glow(true, place(1))}
          {[0, 1, 2].map((kind) => (
            <Draggable key={kind} drag={drag} id={`nappy${kind}`} label={`Nappy ${kind + 1}`} pose={place(kind)} arrive>
              <g transform="scale(0.9)">
                <FoldedNappy kind={kind} />
              </g>
            </Draggable>
          ))}
        </>
      )}

      {(step === 'open' || step === 'fasten') && <HintHand hint={hint} from={tabAt(demoTab)} />}
      {step === 'bin' && (
        <HintHand hint={hint} from={MIDDLE} to={{ x: BIN.x, y: BIN.y - 90 }}>
          <Bundle />
        </HintHand>
      )}
      {step === 'wipe' && (
        <HintHand hint={hint} from={CLOTH} to={CHEST}>
          <Flannel />
        </HintHand>
      )}
      {step === 'toy' && (
        <HintHand hint={hint} from={place(TOYS.indexOf(change.wish))} to={CHEST}>
          <ToyPiece toy={change.wish} />
        </HintHand>
      )}
      {step === 'powder' && <HintHand hint={hint} from={place(1)} />}
      {step === 'fresh' && (
        <HintHand hint={hint} from={place(1)} to={MIDDLE}>
          <FoldedNappy kind={1} />
        </HintHand>
      )}
    </GameFrame>
  )
}
