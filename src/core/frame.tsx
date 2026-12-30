import { useEffect, useState, type ReactNode } from 'react'
import { disc, slab } from '../art/cut.ts'
import { mix, palette, shade } from '../art/palette.ts'
import { Paper } from '../art/Paper.tsx'
import { Card } from '../art/scenery.tsx'
import { Answers } from './answers.tsx'
import { playSound } from './audio.ts'
import type { Point } from './geometry.ts'
import { timeIsUp } from './playtime.ts'
import { go, useGoHome, useHome } from './route.ts'
import { changeSettings, useSettings } from './settings.ts'
import { Stage } from './stage.tsx'
import { Tap } from './tap.tsx'
import { say, type LineId } from './voice.ts'

/** A quiet round button in the corner of the screen, for home and sound. */
export function CornerButton(props: { side: 'left' | 'right'; label: string; onPress(): void; children: ReactNode }) {
  const { side, label, onPress, children } = props
  const [pressed, setPressed] = useState(false)
  return (
    <button
      type="button"
      className={`corner corner-${side}`}
      data-corner=""
      data-pressed={pressed || undefined}
      aria-label={label}
      onPointerDown={() => setPressed(true)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      // On lifting, not on touching, so a brushing wrist can slide away.
      onPointerUp={() => {
        if (pressed) onPress()
        setPressed(false)
      }}
      onClick={(event) => {
        if (event.detail === 0) onPress() // Keyboard.
      }}
    >
      <svg viewBox="-50 -50 100 100" aria-hidden>
        {children}
      </svg>
    </button>
  )
}

/** `quiet` is for the hub, where it shouldn't outshine the houses. */
export function SoundButton({ quiet = false }: { quiet?: boolean }) {
  const { sound } = useSettings()
  const ink = quiet ? palette.haze : sound ? palette.night : palette.dusk
  return (
    <CornerButton side="right" label={sound ? 'Turn sound off' : 'Turn sound on'} onPress={() => changeSettings({ sound: !sound })}>
      <Paper d={disc(0, 0, 41, 6, 0.02)} fill={quiet ? mix('dusk', 'night', 0.35) : palette.snow} lift={2} edge={!quiet} />
      <path d="M-25 -9L-13 -10L2 -23Q6 -25 6 -20L6 20Q6 25 2 23L-13 10L-25 9Q-28 0 -25 -9Z" fill={ink} />
      {sound ? (
        <path d="M14 -10Q21 0 14 10M21 -18Q34 0 21 18" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
      ) : (
        <path d="M15 -8L29 8M29 -8L15 8" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
      )}
    </CornerButton>
  )
}

/** The little house that means home, about 100 wide, centred on 0,0. */
export function HomeMark({ evening = false }: { evening?: boolean }) {
  return (
    <g>
      <Paper d={slab(-33, -12, 66, 48, 3)} fill={shade.plaster} lift={1.5} />
      <Paper d="M-50 -6Q-24 -30 0 -48Q26 -28 50 -6L41 1Q18 -18 0 -31Q-20 -17 -41 1Z" fill={mix('plum', 'ginger', 0.3)} lift={1.5} />
      <path d={slab(-24, -3, 20, 19, 4)} fill={evening ? shade.darkGlass : palette.honey} />
      <path d="M8 36L8 12Q8 2 17 2Q26 2 26 12L26 36Z" fill={mix('berry', 'plum', 0.12)} />
    </g>
  )
}

/** The little paper boat that means the start page, drawn to match HomeMark. */
export function BoatMark({ evening = false }: { evening?: boolean }) {
  return (
    <g>
      <Paper d={slab(-6, -50, 6, 66, 2)} fill={shade.woodDark} lift={0} />
      <Paper d="M5 -48Q38 -22 42 8L5 10Z" fill={evening ? palette.honey : mix('snow', 'haze', 0.7)} lift={1.5} />
      <Paper d="M-11 -34L-11 9L-38 8Q-32 -16 -11 -34Z" fill={mix('honey', 'ginger', 0.2)} lift={1.5} />
      <Paper d="M-52 14Q0 24 54 12Q48 36 32 44L-30 44Q-46 36 -52 14Z" fill={mix('berry', 'plum', 0.12)} lift={1.5} />
    </g>
  )
}

/** Shows where home is from here: the house for a world with a hub, the boat for the start page. */
function WayHome({ evening }: { evening?: boolean }) {
  return useHome() === '/' ? <BoatMark evening={evening} /> : <HomeMark evening={evening} />
}

/** From a world's hub back to the start page. Same corner as home in a game, but a different picture. */
export function StartButton() {
  return (
    <CornerButton
      side="left"
      label="All the worlds"
      onPress={() => {
        playSound('page')
        go('/')
      }}
    >
      <Paper d={disc(0, 0, 41, 4, 0.02)} fill={palette.snow} lift={2} />
      <g transform="translate(0 2) scale(0.56)">
        <BoatMark />
      </g>
    </CornerButton>
  )
}

export function HomeButton() {
  const goHome = useGoHome()
  return (
    <CornerButton
      side="left"
      label="Home"
      onPress={() => {
        playSound('page')
        goHome()
      }}
    >
      <Paper d={disc(0, 0, 41, 4, 0.02)} fill={palette.snow} lift={2} />
      <g transform="translate(0 2) scale(0.54)">
        <WayHome />
      </g>
    </CornerButton>
  )
}

export interface GameFrameProps {
  backdrop?: ReactNode
  night?: string
  dim?: number
  dimTo?: string
  scenery?: ReactNode
  children: ReactNode
  /** The round is over and the finished picture is showing. Brings in the two choices. */
  ended: boolean
  /** The wind-down line. Point it at something off-screen: "Shall we look at the real tree?" */
  goodbye: LineId
  /** Start a fresh round. */
  onAgain(): void
  /** Middle of the pair of choices, in stage units. Keep them off the finished picture. */
  endingAt?: Point
  /** Make the pair smaller where the picture needs the room. Not below 0.75: they must stay easy to touch. */
  endingScale?: number
}

/** Wraps a game: the stage, home, sound, and the ending. */
export function GameFrame({ ended, goodbye, onAgain, endingAt = { x: 800, y: 760 }, endingScale = 1, children, ...stage }: GameFrameProps) {
  return (
    <>
      <Stage {...stage}>
        {children}
        {ended && <Ending goodbye={goodbye} onAgain={onAgain} at={endingAt} scale={endingScale} />}
        <Answers />
      </Stage>
      {!ended && <HomeButton />}
      <SoundButton />
    </>
  )
}

const CARD = 230
const GAP = 40

function Ending({ goodbye, onAgain, at, scale }: { goodbye: LineId; onAgain(): void; at: Point; scale: number }) {
  const goHome = useGoHome()
  // Decided once, as the round ends: a choice never vanishes from under her finger.
  const [timeUp] = useState(timeIsUp)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const speak = window.setTimeout(() => say(goodbye), 700)
    // A finger still busy from the game shouldn't choose by accident.
    const wake = window.setTimeout(() => setReady(true), 900)
    return () => {
      window.clearTimeout(speak)
      window.clearTimeout(wake)
    }
  }, [goodbye])

  const shift = timeUp ? 0 : (CARD + GAP) / 2
  const hit = { x: -CARD / 2, y: -CARD / 2, width: CARD, height: CARD }
  return (
    <g className="arrive" data-ending="">
      <g transform={`translate(${at.x} ${at.y}) scale(${scale})`}>
        {!timeUp && (
          <g transform={`translate(${-shift} 0)`}>
            <Tap
              label="Again"
              hit={hit}
              disabled={!ready}
              onTap={() => {
                playSound('tap')
                onAgain()
              }}
            >
              <Card width={CARD} height={CARD} seed={2} />
              <Paper
                d="M-10 -66A66 66 0 1 0 62 -22L38 -14A41 41 0 1 1 -8 -41L-8 -22L34 -54L-10 -88Z"
                fill={palette.pine}
                lift={2}
                transform="translate(0 4) scale(0.92)"
              />
            </Tap>
          </g>
        )}
        <g transform={`translate(${shift} 0)`}>
          <Tap
            label="Home"
            hit={hit}
            disabled={!ready}
            onTap={() => {
              playSound('page')
              goHome()
            }}
          >
            <Card width={CARD} height={CARD} seed={5} />
            <g transform="translate(0 8) scale(1.45)">
              <WayHome evening={timeUp} />
            </g>
          </Tap>
        </g>
      </g>
    </g>
  )
}
