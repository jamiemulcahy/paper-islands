import { useEffect, useState } from 'react'
import { Halo } from '../../art/scenery.tsx'
import { Draggable, GameFrame, Guide, HintHand, playSound, say, Tap, useDrag, useHint, useStore, useTimeIsUp } from '../../core/index.ts'
import { Baby } from '../../worlds/baby-house/shared/Baby.tsx'
import { Garment } from '../../worlds/baby-house/shared/clothes.tsx'
import { useAfter, useFeeling } from '../../worlds/baby-house/shared/feeling.ts'
import { Here } from '../../worlds/baby-house/shared/props.tsx'
import { house, keep, lookOf, MOST_PHOTOS } from '../../worlds/baby-house/shared/saved.ts'
import { SLOTS, STYLES, type Outfit, type Slot } from '../../worlds/baby-house/shared/wardrobe.ts'
import { Camera, CAMERA, DressingRoom, PEGS, PhotoFrame, Tab, TAB } from './art/DressingRoom.tsx'
import { lines } from './lines.ts'
import { BABY, ENOUGH, FULL, onBaby, PLENTY, repaint, startTints, takeOff, touched, wear, wornCount } from './logic.ts'

const SLOT_NAMES: Record<Slot, string> = { hat: 'Hats', top: 'Tops', bottom: 'Trousers and skirts', feet: 'Shoes', extra: 'Extras' }
const peg = (i: number) => ({ x: PEGS.x[i % 2] ?? 0, y: PEGS.y[Math.floor(i / 2)] ?? 0 })
/** Milliseconds without a touch that count as a pause. */
const QUIET = 2500

type Phase = 'dressing' | 'photo' | 'done'

export default function BabyDress() {
  const saved = useStore(house)
  const [outfit, setOutfit] = useState<Outfit>(() => house.get().outfit)
  const [tints, setTints] = useState(startTints)
  const [open, setOpen] = useState<Slot>('top')
  const [changes, setChanges] = useState(0)
  const [phase, setPhase] = useState<Phase>('dressing')
  const dressing = phase === 'dressing'
  const baby = useFeeling(phase === 'dressing' ? 'calm' : 'happy')

  const change = (next: Outfit) => {
    setOutfit(next)
    keep({ outfit: next })
    setChanges((n) => n + 1)
  }
  const drag = useDrag({
    onDrop(id, at) {
      if (!onBaby(at)) return false
      change(wear(outfit, open, id, tints))
      // Something silly deserves a laugh.
      const silly = id === 'moustache' || id === 'dino' || id === 'bear'
      baby.feel(silly ? 'giggle' : 'happy', { move: 'bounce', sound: silly ? 'giggle' : undefined })
      return true
    },
  })

  const ready = wornCount(outfit) >= ENOUGH && changes > 0
  const timeUp = useTimeIsUp()
  const [due, setDue] = useState(false)
  if (dressing && ready && !due && (timeUp || changes >= PLENTY)) setDue(true)
  const hint = useHint(!dressing ? null : !ready ? 'dress' : due ? 'time-for-photo' : 'photo', ready ? lines.photo : lines.dress, { insist: due, whenQuiet: ready ? 9000 : undefined })

  const snap = () => {
    playSound('shutter')
    keep({ outfit, photos: [outfit, ...house.get().photos].slice(0, MOST_PHOTOS) })
    setPhase('photo')
    say(lines.lovely)
  }
  useAfter(phase === 'photo', 3000, () => {
    playSound('chime')
    setPhase('done')
  })
  // She could go on for ever. After plenty of changes the camera clicks by itself, but only once she pauses.
  const [paused, setPaused] = useState(false)
  const runOut = dressing && ready && changes >= FULL
  useEffect(() => {
    if (!runOut) return
    let id = window.setTimeout(() => setPaused(true), QUIET)
    const busy = () => {
      window.clearTimeout(id)
      id = window.setTimeout(() => setPaused(true), QUIET)
    }
    window.addEventListener('pointerdown', busy, true)
    window.addEventListener('pointerup', busy, true)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('pointerdown', busy, true)
      window.removeEventListener('pointerup', busy, true)
    }
  }, [runOut])
  useAfter(paused && dressing, 0, snap)

  const again = () => {
    setOutfit({})
    setTints(startTints)
    setOpen('top')
    setChanges(0)
    setDue(false)
    setPaused(false)
    setPhase('dressing')
  }

  const rail = STYLES[open].map((style, i) => ({ style: style as string, ...peg(i), worn: outfit[open]?.style === style }))
  const demo = rail.find((each) => !each.worn)

  return (
    <GameFrame backdrop={<DressingRoom />} ended={phase === 'done'} goodbye={lines.goodbye} onAgain={again} endingAt={{ x: 1290, y: 560 }}>
      <Here x={BABY.x} y={BABY.y - 270} r={400} on={drag.held !== null} />
      <Guide x={222} y={410} scale={0.92} hint={hint} pose={phase === 'done' ? 'happy' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} hops={dressing ? 0 : 1} />
      <g transform={`translate(${CAMERA.x} ${CAMERA.y})`}>
        <g className="fade" style={{ opacity: hint.phase === 'glow' && ready ? 1 : 0 }}>
          <Halo x={0} y={0} r={170} strength={2} />
        </g>
        <Tap label={ready ? 'Take a photo' : 'Camera, not ready yet'} disabled={!dressing} hit={{ x: -110, y: -90, width: 220, height: 180 }} onTap={ready ? snap : () => { playSound('tap'); hint.replay() }}>
          <Camera ready={ready} />
        </Tap>
      </g>

      <Tap
        takes
        label="Baby"
        hit={{ x: BABY.x - 230, y: BABY.y - 560, width: 460, height: 580 }}
        onTap={(at) => {
          const slot = dressing ? touched(outfit, at) : null
          if (!slot) return baby.feel('giggle', { sound: 'giggle', move: 'wriggle' })
          const next = repaint(outfit, slot)
          const worn = next[slot]
          playSound('place')
          change(next)
          if (worn) setTints((now) => ({ ...now, [worn.style]: worn.tint }))
          baby.feel('happy', { ms: 700, move: 'bounce' })
        }}
      >
        <g transform={`translate(${BABY.x} ${BABY.y}) scale(${BABY.scale})`}>
          <Baby look={lookOf(saved)} mood={drag.held ? 'surprise' : baby.mood} outfit={outfit} arms={drag.held ? 'up' : phase === 'photo' ? 'out' : 'down'} bounces={baby.bounces} wriggles={baby.wriggles} />
        </g>
      </Tap>

      {phase !== 'done' && (
        <g className="fade" style={{ opacity: dressing ? 1 : 0 }}>
          {SLOTS.map((slot, i) => (
            <g key={slot} transform={`translate(${TAB.x} ${TAB.y[i] ?? 0})`}>
              <Tap
                label={SLOT_NAMES[slot]}
                disabled={!dressing}
                onTap={() => {
                  playSound('page')
                  setOpen(slot)
                }}
              >
                <Tab slot={slot} open={slot === open} />
              </Tap>
            </g>
          ))}
          {hint.phase === 'glow' && !ready && demo && <Halo x={demo.x} y={demo.y} r={130} strength={2} />}
          {rail.map(({ style, x, y, worn }) =>
            worn ? (
              // Its place on the rail. Touching it brings it back.
              <g key={style} transform={`translate(${x} ${y})`}>
                <Tap
                  label={`Take off the ${style}`}
                  disabled={!dressing}
                  hit={{ x: -92, y: -100, width: 184, height: 200 }}
                  onTap={() => {
                    playSound('drift')
                    baby.feel('happy', { ms: 600, move: 'bounce' })
                    change(takeOff(outfit, open))
                  }}
                >
                  <g opacity={0.24}>
                    <Garment slot={open} worn={{ style, tint: tints[style] ?? 0 }} />
                  </g>
                </Tap>
              </g>
            ) : (
              <Draggable key={style} drag={drag} id={style} label={style} pose={{ x, y }} size={184} arrive disabled={!dressing}>
                <Garment slot={open} worn={{ style, tint: tints[style] ?? 0 }} />
              </Draggable>
            ),
          )}
        </g>
      )}
      {!dressing && (
        <g className="arrive" pointerEvents="none">
          <PhotoFrame />
        </g>
      )}

      {ready ? (
        <HintHand hint={hint} from={{ x: CAMERA.x + 20, y: CAMERA.y + 10 }} />
      ) : (
        demo && (
          <HintHand hint={hint} from={demo} to={{ x: BABY.x + 40, y: BABY.y - 160 }}>
            <Garment slot={open} worn={{ style: demo.style, tint: tints[demo.style] ?? 0 }} />
          </HintHand>
        )
      )}
    </GameFrame>
  )
}
