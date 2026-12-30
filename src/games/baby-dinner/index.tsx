import { useState } from 'react'
import { mix, palette } from '../../art/palette.ts'
import { Halo } from '../../art/scenery.tsx'
import { burst, distance, Draggable, GameFrame, Guide, HintHand, playSound, say, Tap, useDrag, useHint, useStore, type Point, type SoundName } from '../../core/index.ts'
import { Baby, type Mood } from '../../worlds/baby-house/shared/Baby.tsx'
import { useAfter, useFeeling } from '../../worlds/baby-house/shared/feeling.ts'
import { Dollop, Flannel, Fly, Here, Jolt } from '../../worlds/baby-house/shared/props.tsx'
import { house, lookOf } from '../../worlds/baby-house/shared/saved.ts'
import { blend, Bottle, Bowl, FoodPiece, MASH, Masher, Spoon } from './art/food.tsx'
import { BOWL, CHAIR, Kitchen, SHELF, Tray } from './art/Kitchen.tsx'
import { lines } from './lines.ts'
import { addFood, drink, feed, FOODS, mash, nextTaste, pat, SPOONS, START, TASTES, wipe, type Food } from './logic.ts'

const MOUTH: Point = { x: CHAIR.x, y: CHAIR.y - 218 * CHAIR.scale }
const SPOON: Point = { x: BOWL.x + 30, y: BOWL.y - 100 }
const BOTTLE: Point = { x: 1080, y: 690 }
const CLOTH: Point = { x: 1100, y: 690 }
const shelf = (food: Food): Point => {
  const i = FOODS.indexOf(food)
  return { x: SHELF.x[i % 3] ?? 0, y: SHELF.y[Math.floor(i / 3)] ?? 0 }
}
const toBaby = (at: Point): Point => ({ x: (at.x - CHAIR.x) / CHAIR.scale, y: (at.y - CHAIR.y) / CHAIR.scale })
const NOISE: Partial<Record<Mood, SoundName>> = { happy: 'coo', giggle: 'giggle', chew: 'squish', sour: 'grumble', raspberry: 'raspberry', surprise: 'pop' }

export default function BabyDinner() {
  const saved = useStore(house)
  const [meal, setMeal] = useState(START)
  const [near, setNear] = useState(false)
  /** Sucking on the bottle. */
  const [milk, setMilk] = useState(1)
  const [spray, setSpray] = useState(0)
  const [ended, setEnded] = useState(false)
  const { step } = meal
  const baby = useFeeling(step === 'done' ? 'happy' : step === 'pat' ? 'fuss' : 'calm')
  const drinking = step === 'drink' && milk < 1

  const drag = useDrag({
    onMove(id, at) {
      if (id === 'flannel') {
        const next = at ? wipe(meal, toBaby(at), 52) : meal
        if (at && next !== meal) wiped(next, at)
        return
      }
      if (id === 'spoon' || id === 'bottle') {
        const close = at !== null && distance(at, MOUTH) < 330
        if (close !== near) setNear(close)
      }
    },
    onDrop(id, at) {
      if (id === 'spoon') {
        if (distance({ x: at.x - 44, y: at.y }, MOUTH) > 200) return false
        const taste = nextTaste(meal)
        const mood = TASTES[taste]
        setMeal(feed(meal))
        baby.feel(mood, { ms: 1500, sound: NOISE[mood], move: mood === 'chew' ? undefined : mood === 'raspberry' || mood === 'sour' ? 'wriggle' : 'bounce' })
        if (mood === 'raspberry') setSpray((n) => n + 1)
        return false // The spoon goes back for more.
      }
      if (id === 'bottle') {
        if (distance(at, MOUTH) > 230) return false
        playSound('pour')
        setMilk(0.05)
        return true
      }
      if (id === 'flannel') {
        const next = wipe(meal, toBaby(at), 90)
        if (next !== meal) wiped(next, at)
        return false
      }
      if (distance(at, { x: BOWL.x, y: BOWL.y - 30 }) > 210) return false
      const food = FOODS.find((each) => each === id)
      if (food) setMeal(addFood(meal, food))
      return true
    },
  })
  const wiped = (next: typeof meal, at: Point) => {
    setMeal(next)
    burst(at, { r: 74, tone: palette.snow })
    playSound('scrub')
    if (next.splats.length % 2 === 1) baby.feel('giggle', { ms: 700 })
  }
  // Three good gulps.
  const gulp = () => baby.feel('chew', { ms: 700, sound: 'squish', move: 'bounce' })
  useAfter(drinking, 500, gulp)
  useAfter(drinking, 1200, gulp)
  useAfter(drinking, 1900, gulp)
  useAfter(drinking, 2600, () => {
    setMeal(drink(meal))
    baby.feel('happy', { ms: 800, sound: 'coo' })
  })
  useAfter(step === 'done', 700, () => {
    playSound('chime')
    baby.feel('giggle', { move: 'bounce' })
  })
  useAfter(step === 'done', 3000, () => setEnded(true))

  const hint = useHint(step === 'done' || drinking ? null : step, step === 'done' ? undefined : lines[step])
  const tone = blend(meal.bowl)
  const mashing = step === 'mash'
  const doMash = () => {
    playSound('squish')
    setMeal(mash(meal))
  }
  const doPat = () => {
    const next = pat(meal)
    setMeal(next)
    if (next.step === 'wipe') {
      baby.feel('surprise', { ms: 1300, sound: 'burp', move: 'bounce' })
      setSpray((n) => n + 1)
      say(lines.burp)
    } else {
      playSound('tap')
      baby.feel('open', { ms: 260, move: 'bounce' })
    }
  }
  const left = step === 'pick' || mashing ? 1 : step === 'feed' ? 1 - meal.eaten / (SPOONS + 0.5) : 0
  const demo = FOODS.find((food) => !meal.bowl.includes(food)) ?? 'banana'
  const tummy = { x: CHAIR.x, y: CHAIR.y - 130 }
  const mood: Mood = drinking ? 'chew' : near ? 'open' : baby.mood

  return (
    <GameFrame
      backdrop={<Kitchen />}
      ended={ended}
      goodbye={lines.goodbye}
      onAgain={() => {
        setMeal(START)
        setMilk(1)
        setEnded(false)
      }}
      endingAt={{ x: 1246, y: 560 }}
    >
      <Here x={MOUTH.x} y={MOUTH.y - 20} on={drag.held !== null && step !== 'pick'} />
      <Here x={BOWL.x} y={BOWL.y - 20} r={270} on={drag.held !== null && step === 'pick'} />
      <Guide x={194} y={426} scale={0.9} hint={hint} pose={step === 'done' ? 'happy' : hint.phase === 'show' ? 'point' : drag.held ? 'look' : 'watch'} hops={step === 'done' ? 1 : 0} />

      <Tap
        takes
        label={step === 'pat' ? 'Pat the baby' : 'Baby'}
        hit={{ x: CHAIR.x - 180, y: CHAIR.y - 480, width: 360, height: 410 }}
        onTap={() => (step === 'pat' ? doPat() : baby.feel('giggle', { sound: 'giggle', move: 'wriggle' }))}
      >
        <g transform={`translate(${CHAIR.x} ${CHAIR.y}) scale(${CHAIR.scale})`}>
          <Baby
            look={lookOf(saved)}
            mood={mood}
            outfit={{ ...saved.outfit, hat: undefined, extra: { style: 'bib', tint: 2 } }}
            legs={false}
            arms={drinking ? 'mouth' : near ? 'out' : step === 'pat' ? 'hold' : mood === 'giggle' || mood === 'surprise' ? 'up' : 'down'}
            bounces={baby.bounces}
            wriggles={baby.wriggles}
            over={meal.splats.map((splat) => (
              <g key={splat.id} transform={`translate(${splat.x} ${splat.y})`} data-splat="">
                <Dollop tone={mix(MASH[splat.food], tone, 0.5)} size={splat.size} seed={splat.id} />
              </g>
            ))}
          />
        </g>
      </Tap>
      <g className="fade" style={{ opacity: hint.phase === 'glow' && step === 'pat' ? 1 : 0 }}>
        <Halo {...tummy} r={130} strength={2} />
      </g>
      <Tray />
      {spray > 0 && (
        <g key={`spray${spray}`} transform={`translate(${MOUTH.x} ${MOUTH.y})`}>
          {[[-190, 60], [-120, 130], [130, 140], [200, 40], [40, 160]].map(([x = 0, y = 0], i) => (
            <Fly key={i} ms={800} frames={[{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: `translate(${x * 0.7}px, ${y * 0.3 - 40}px)`, opacity: 1, offset: 0.5 }, { transform: `translate(${x}px, ${y}px)`, opacity: 0 }]}>
              <Dollop tone={step === 'feed' || step === 'drink' ? tone : '#ffffff'} size={0.5} seed={i} />
            </Fly>
          ))}
        </g>
      )}

      {step !== 'done' && (
        <g>
          <g transform={`translate(${BOWL.x} ${BOWL.y})`}>
            <g className="fade" style={{ opacity: hint.phase === 'glow' && mashing ? 1 : 0 }}>
              <Halo x={0} y={-30} r={220} strength={2} />
            </g>
            <Tap label={mashing ? 'Mash' : 'Bowl'} hit={{ x: -150, y: mashing ? -210 : -70, width: 300, height: mashing ? 300 : 160 }} disabled={!mashing} onTap={doMash}>
              {mashing && (
                <Jolt count={meal.mashed} kind="hop">
                  <g transform={`translate(${meal.mashed % 2 ? 34 : -20} -8) rotate(${meal.mashed % 2 ? 8 : -6})`}>
                    <Masher />
                  </g>
                </Jolt>
              )}
              <Jolt count={meal.mashed + meal.bowl.length} kind="squash">
                <Bowl foods={meal.bowl} mashed={meal.mashed} left={left} />
              </Jolt>
            </Tap>
          </g>
          {step === 'pick' && hint.phase === 'glow' && <Halo {...shelf(demo)} r={130} strength={2} />}
          {FOODS.filter((food) => !meal.bowl.includes(food)).map((food) => (
            <Draggable key={food} drag={drag} id={food} label={food} pose={shelf(food)} size={176} disabled={step !== 'pick'}>
              <g opacity={step === 'pick' ? 1 : 0.55}>
                <FoodPiece food={food} />
              </g>
            </Draggable>
          ))}
          {step === 'feed' && (
            <>
              {hint.phase === 'glow' && <Halo {...SPOON} r={150} strength={2} />}
              <Draggable drag={drag} id="spoon" label="Spoon" pose={{ ...SPOON, rotate: -24 }} size={190} arrive>
                <Spoon tone={tone} />
              </Draggable>
            </>
          )}
          {step === 'drink' && (
            <>
              {hint.phase === 'glow' && <Halo {...BOTTLE} r={150} strength={2} />}
              <Draggable drag={drag} id="bottle" label="Bottle" pose={drinking ? { x: MOUTH.x + 92, y: MOUTH.y + 10 } : { ...BOTTLE, rotate: 4 }} size={200} arrive disabled={drinking}>
                <Bottle full={milk} />
              </Draggable>
            </>
          )}
          {step === 'wipe' && (
            <>
              {hint.phase === 'glow' && <Halo {...CLOTH} r={150} strength={2} />}
              <Draggable drag={drag} id="flannel" label="Flannel" pose={CLOTH} size={190} arrive>
                <Flannel />
              </Draggable>
            </>
          )}
        </g>
      )}

      {step === 'pick' && (
        <HintHand hint={hint} from={shelf(demo)} to={{ x: BOWL.x, y: BOWL.y - 60 }}>
          <FoodPiece food={demo} />
        </HintHand>
      )}
      {mashing && <HintHand hint={hint} from={{ x: BOWL.x + 10, y: BOWL.y - 70 }} />}
      {step === 'feed' && (
        <HintHand hint={hint} from={SPOON} to={{ x: MOUTH.x + 60, y: MOUTH.y }}>
          <Spoon tone={tone} />
        </HintHand>
      )}
      {step === 'drink' && (
        <HintHand hint={hint} from={BOTTLE} to={{ x: MOUTH.x + 92, y: MOUTH.y + 10 }}>
          <Bottle full={1} />
        </HintHand>
      )}
      {step === 'pat' && <HintHand hint={hint} from={tummy} />}
      {step === 'wipe' && (
        <HintHand hint={hint} from={CLOTH} to={MOUTH}>
          <Flannel />
        </HintHand>
      )}
    </GameFrame>
  )
}
