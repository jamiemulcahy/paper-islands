import { useEffect, useRef, useState, type ReactNode } from 'react'
import { disc } from '../art/cut.ts'
import { babyName, childName, LONGEST_NAME, parseName, useChildName } from '../core/name.ts'
import { wakeUp } from '../core/playtime.ts'
import { changeSettings, PLAYTIME_CHOICES, useSettings } from '../core/settings.ts'
import { startAfresh, useStore, type Store } from '../core/storage.ts'
import { availableVoice } from '../core/voice.ts'
import { GAMES } from './registry.ts'
import { makeSum } from './sum.ts'

const HOLD_MS = 3000
const NOTE_MS = 4000

interface GrownUpsProps {
  asleep: boolean
  /** Something else has the corner, so the gate goes next to it. */
  besideButton?: boolean
  /** Hang the bedtime sign at the bottom, where whoever is asleep is at the top. */
  signLow?: boolean
}

/**
 * The way in for a parent: a small quiet mark, held for three seconds, then a sum written in words. Once playtime is
 * up it moves onto a sign in the middle, so that any grown-up she hands it to can see what has happened and what to do.
 */
export function GrownUps({ asleep, besideButton = false, signLow = false }: GrownUpsProps) {
  const [stage, setStage] = useState<'shut' | 'sum' | 'open'>('shut')
  const shut = () => setStage('shut')
  return (
    <>
      {asleep ? (
        <div className={signLow ? 'bedtime low' : 'bedtime'}>
          <div className="bedtime-sign">
            <svg className="bedtime-moon" viewBox="-50 -50 100 100" aria-hidden>
              <path d="M12 -42A43 43 0 1 0 40 20A36 36 0 0 1 12 -42Z" />
              <path d="M-26 6Q-19 13 -12 6M-13 20Q-7 24 -1 20" className="bedtime-face" />
            </svg>
            <h1>Playtime is over</h1>
            <p>Everyone’s gone to bed, because the playtime limit has been reached.</p>
            <HoldButton onHeld={() => setStage('sum')} place="sign" />
          </div>
        </div>
      ) : (
        <HoldButton onHeld={() => setStage('sum')} place={besideButton ? 'beside' : 'corner'} />
      )}
      {stage !== 'shut' && (
        <div className="grownups" data-scroll="" role="dialog" aria-label="Grown-ups">
          <div className="sheet">{stage === 'sum' ? <SumGate onPass={() => setStage('open')} onLeave={shut} /> : <Panel asleep={asleep} onLeave={shut} />}</div>
        </div>
      )}
    </>
  )
}

function HoldButton({ onHeld, place }: { onHeld(): void; place: 'corner' | 'beside' | 'sign' }) {
  const onSign = place === 'sign'
  const beside = place === 'beside'
  const [holding, setHolding] = useState(false)
  /** Let go too soon: say what it wants, quietly, for a little while. Counts up so each try gets its full time. */
  const [tries, setTries] = useState(0)
  const [told, setTold] = useState(0)
  const held = useRef(onHeld)
  useEffect(() => {
    held.current = onHeld
  })
  useEffect(() => {
    if (!holding) return
    const id = window.setTimeout(() => {
      setHolding(false)
      held.current()
    }, HOLD_MS)
    return () => window.clearTimeout(id)
  }, [holding])
  useEffect(() => {
    if (tries === 0) return
    const id = window.setTimeout(() => setTold(tries), NOTE_MS)
    return () => window.clearTimeout(id)
  }, [tries])
  const stop = () => {
    if (holding) setTries((n) => n + 1)
    setHolding(false)
  }
  return (
    <>
      <button
        type="button"
        className={onSign ? 'hold on-sign' : beside ? 'corner corner-left hold beside' : 'corner corner-left hold'}
        data-corner=""
        data-holding={holding || undefined}
        aria-label="Grown-ups: hold for three seconds"
        onPointerDown={() => setHolding(true)}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && !event.repeat && setHolding(true)}
        onKeyUp={stop}
        onBlur={stop}
      >
        <svg viewBox="-50 -50 100 100" aria-hidden>
          <path d={disc(0, 0, 34, 9, 0.02)} className="hold-paper" />
          <circle r={38} className="hold-ring" />
          {/* A garden gate. */}
          <path d="M-17 14V-10L-13 -14L-9 -10V14ZM-4 14V-15L0 -19L4 -15V14ZM9 14V-10L13 -14L17 -10V14ZM-20 -6H20V-2H-20ZM-20 5H20V9H-20Z" className="hold-mark" />
        </svg>
        {onSign && (
          <span>
            <b>Grown-ups:</b> {tries !== told ? 'keep holding for 3 seconds' : 'hold here for 3 seconds to wake everyone up'}
          </span>
        )}
      </button>
      {!onSign && (
        <p className={beside ? 'hold-note beside' : 'hold-note'} role="status" data-shown={tries !== told || undefined}>
          {tries !== told && 'Grown-ups: hold for 3 seconds'}
        </p>
      )}
    </>
  )
}

function SumGate({ onPass, onLeave }: { onPass(): void; onLeave(): void }) {
  const [sum, setSum] = useState(() => makeSum())
  const [typed, setTyped] = useState('')
  const press = (digit: number) => {
    const next = typed + digit
    if (next.length < String(sum.answer).length) return setTyped(next)
    if (Number(next) === sum.answer) return onPass()
    setTyped('')
    setSum(makeSum())
  }
  return (
    <div className="gate">
      <p className="question">{sum.question}</p>
      <p className="typed" aria-live="polite">
        {typed || '\u00a0'}
      </p>
      <div className="keys">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit) => (
          <button key={digit} type="button" onClick={() => press(digit)}>
            {digit}
          </button>
        ))}
      </div>
      <button type="button" className="plain" onClick={onLeave}>
        Back
      </button>
      <button type="button" className="plain" onClick={() => setTyped('')}>
        Rub out
      </button>
    </div>
  )
}

function Panel({ asleep, onLeave }: { asleep: boolean; onLeave(): void }) {
  const { sound, voice, playtime } = useSettings()
  const [hasVoice] = useState(() => availableVoice() !== null)
  return (
    <div>
      <h1>For grown-ups</h1>
      {asleep && (
        <section>
          <p>Everything is asleep because the {playtime}-minute playtime is over. Waking everyone starts the count again.</p>
          <button
            type="button"
            className="wide"
            onClick={() => {
              wakeUp()
              onLeave()
            }}
          >
            Wake everyone up
          </button>
        </section>
      )}
      <NameField id="child-name" label="Child’s first name" store={childName}>
        Appears on the boat and the village signpost. It’s saved only on this device and never sent anywhere.
      </NameField>
      <NameField id="baby-name" label="The baby’s name" store={babyName}>
        What your child calls the baby in the Baby House. Appears over its front door, and stays on this device too.
      </NameField>
      <section>
        <Switch on={sound} onChange={(on) => changeSettings({ sound: on })}>
          Sound
        </Switch>
        <Switch on={voice} onChange={(on) => changeSettings({ voice: on })}>
          Pip’s voice
        </Switch>
        {!hasVoice && <p className="note">This device has no UK voice installed, so Pip stays quiet and shows the moves instead.</p>}
      </section>
      <section>
        <h2 id="playtime">Playtime</h2>
        <div className="choices" role="radiogroup" aria-labelledby="playtime">
          {PLAYTIME_CHOICES.map((minutes) => (
            <button
              key={minutes}
              type="button"
              role="radio"
              aria-checked={playtime === minutes}
              onClick={() => {
                changeSettings({ playtime: minutes })
                wakeUp()
              }}
            >
              {minutes === 0 ? 'Off' : `${minutes} min`}
            </button>
          ))}
        </div>
        <p className="note">
          When time is up, the game in progress finishes, then every world goes to sleep until you wake them here. There’s no warning and no
          clock to watch. Changing this starts the count again.
        </p>
      </section>
      <section>
        <h2>What each game practises</h2>
        <dl>
          {GAMES.map((game) => (
            <div key={game.id}>
              <dt>{game.title}</dt>
              <dd>{game.practises}</dd>
            </div>
          ))}
        </dl>
        <p className="note">Sitting alongside and chatting about it does more than any game can.</p>
      </section>
      <section>
        <ResetButton />
        <p className="note">Everything stays on this device.</p>
      </section>
      <button type="button" className="wide" onClick={onLeave}>
        Done
      </button>
    </div>
  )
}

function NameField({ id, label, store, children }: { id: string; label: string; store: Store<string>; children: ReactNode }) {
  const name = useStore(store)
  return (
    <section>
      <h2>
        <label htmlFor={id}>{label}</label>
      </h2>
      <input
        id={id}
        type="text"
        value={name}
        maxLength={LONGEST_NAME}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        onChange={(event) => store.set(parseName(event.target.value) ?? '')}
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
      />
      <p className="note">{children}</p>
    </section>
  )
}

function Switch({ on, onChange, children }: { on: boolean; onChange(on: boolean): void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => onChange(!on)}>
      <span>{children}</span>
      <i aria-hidden>{on ? 'On' : 'Off'}</i>
    </button>
  )
}

function ResetButton() {
  const [state, setState] = useState<'idle' | 'sure' | 'done'>('idle')
  const name = useChildName()
  if (state === 'done') return <p>Cleared. Every world is as it was at the start.</p>
  if (state === 'idle')
    return (
      <button type="button" className="plain" onClick={() => setState('sure')}>
        Clear the things {name || 'your child'} has made
      </button>
    )
  return (
    <div>
      <p>This removes everything made so far from every world, and every game goes back to its easiest. It can’t be undone.</p>
      <button
        type="button"
        className="plain"
        onClick={() => {
          startAfresh()
          setState('done')
        }}
      >
        Yes, clear it
      </button>
      <button type="button" className="plain" onClick={() => setState('idle')}>
        Keep it
      </button>
    </div>
  )
}
