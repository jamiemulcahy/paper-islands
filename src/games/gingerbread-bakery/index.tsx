import { useEffect, useRef, useState, type ReactNode } from 'react'
import { distance, Draggable, GameFrame, Guide, HintHand, inFront, jolt, numberLine, playNote, playSound, say, Tap, useDrag, useHint, useReducedMotion, useStore, type Drag, type Hint, type Point, type Pose } from '../../core/index.ts'
import { disc } from '../../art/cut.ts'
import { mix, palette } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo } from '../../art/scenery.tsx'
import { BakingTray, Biscuit, MadeBiscuit, ON_BISCUIT, Plate } from './art/Biscuit.tsx'
import { ICING_NAMES, IcedButton } from './art/IcedButton.tsx'
import { Order } from './art/Order.tsx'
import { COUNTER, CounterEdge, Dish, PartyLamps, Saucer, Shelf, Shop, Tin } from './art/Shop.tsx'
import { Paws, Visitor } from './art/Visitor.tsx'
import { lines, orderLine } from './lines.ts'
import { drop, enough, forSaving, foundHard, give, learn, nextVisitor, resume, spares, startRound, VISITS, type Guest, type Made, type Placed, type Round, type Skill } from './logic.ts'
import { savedBakery, savedSkill } from './saved.ts'

const VISITOR: Point = { x: 330, y: COUNTER }
const CARD: Point = { x: 330, y: 462 }
const PLATE: Point = { x: 330, y: 764 }
const PLATE_R = 162
const TRAY: Point = { x: 850, y: 700 }
const DISH: Point = { x: 1346, y: 726 }
const TIN: Point = { x: 1352, y: 446 }
const SAUCER: Point = { x: 1256, y: 446 }
const PARTY = { xs: [196, 486, 776, 1066], plate: 598 } as const

const ON_PLATE: Pose = { ...PLATE, scale: (PLATE_R * 0.72) / 220 }
/** Giving means the plate or the visitor, not just anywhere on that side. */
function givenAt({ x, y }: Point, reach: number): boolean {
  const visitor = Math.abs(x - VISITOR.x) < 180 + reach && y > 130 - reach && y < 570 + reach
  return visitor || distance({ x, y }, PLATE) < PLATE_R + 20 + reach
}

const NAMES: Record<Guest, string> = { rabbit: 'Rabbit', hedgehog: 'Hedgehog', fox: 'Fox', deer: 'Deer', owl: 'Owl' }

const dishSpot = (icing: number): Pose => ({ x: DISH.x + (icing % 2 ? 87 : -87), y: DISH.y + (icing < 2 ? -87 : 87) })
/** As big as it can be without lying over a neighbour, so a tap always lifts the button it lands on. */
const touchSize = (button: Placed, all: readonly Placed[]) => Math.min(...all.filter((other) => other.id !== button.id).map((other) => distance(button, other)), 104)

/** Counting climbs gently, one note for each button. */
const CLIMB = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93]

/** making → giving (the biscuit settles on the plate) → thanking → leaving → the next visitor, or party → done */
type Phase = 'making' | 'giving' | 'thanking' | 'leaving' | 'party' | 'done'

export default function GingerbreadBakery() {
  const skill = useStore(savedSkill)
  const [round, setRound] = useState<Round>(() => {
    const { draft } = savedBakery.get()
    return draft ? resume(draft) : startRound(savedSkill.get())
  })
  const [upcoming, setUpcoming] = useState<Round | null>(null)
  const [phase, setPhase] = useState<Phase>('making')
  /** The buttons ride on the biscuit while it's moving. Otherwise each can be picked up. */
  const [aboard, setAboard] = useState(false)
  /** The visitor whose card has had its moment. */
  const [read, setRead] = useState(-1)
  const [greeted, setGreeted] = useState(false)
  const [hops, setHops] = useState(0)
  const [hellos, setHellos] = useState(0)

  const making = phase === 'making'
  const party = phase === 'party' || phase === 'done'
  const turn = Math.max(0, making ? round.served.length : round.served.length - 1)
  const guest = round.guests[turn] ?? 'rabbit'
  const shape = round.shapes[turn] ?? 'person'
  const biscuitId = `biscuit-${turn}`

  const hand = (id: string, at: Point): boolean => {
    // The whole biscuit is big, so it gets more leeway than one button does.
    const offered = givenAt(at, id === biscuitId ? 70 : 0)
    if (id === biscuitId && !offered) return false
    // Her finger often lands on a button when she means the biscuit. Taking it to the visitor gives the whole thing.
    if (offered && (id === biscuitId || round.placed.some((button) => button.id === id))) {
      const { given, round: next } = give(round)
      setRound(next)
      if (!given) {
        say(lines.more)
        return false
      }
      finishVisit(next)
      setPhase('giving')
      return true
    }
    const next = drop(round, id, { x: at.x - TRAY.x, y: at.y - TRAY.y })
    if (!next) return false
    const count = next.placed.length
    setRound(next)
    savedBakery.set((saved) => ({ ...saved, draft: forSaving(next) }))
    if (count > round.placed.length) playNote(CLIMB[Math.min(count, CLIMB.length) - 1] ?? 72)
    if (count !== round.placed.length && count > 0 && count <= 10) say(numberLine(count))
    return true
  }

  /** Everything is remembered as she lets go, so leaving during the thank-you loses nothing. */
  const finishVisit = (next: Round) => {
    const smooth = !foundHard(next)
    const learned: Skill = learn(skill, next.target, smooth)
    if (next.served.length >= VISITS) {
      savedSkill.set({ ...learned, rounds: learned.rounds + 1 })
      savedBakery.set({ draft: null, finished: next.served })
      return
    }
    const after = nextVisitor(next, learned)
    setUpcoming(after)
    savedSkill.set(learned)
    savedBakery.set((saved) => ({ ...saved, draft: forSaving(after) }))
  }

  const drag = useDrag({
    onDrop: hand,
    onPick(id) {
      setRead(turn)
      if (id === biscuitId) setAboard(true)
      else if (read !== turn && round.placed.length === 0) say(orderLine(round.target)) // She was quicker than the asking.
    },
  })
  const offering = drag.held?.id === biscuitId

  useEffect(() => {
    if (!aboard || offering || !making) return
    const id = window.setTimeout(() => setAboard(false), 680) // Once it has drifted home.
    return () => window.clearTimeout(id)
  }, [aboard, offering, making])

  const extra = making ? 0 : spares(round).length
  useEffect(() => {
    const after = (ms: number, act: () => void) => {
      const id = window.setTimeout(act, ms)
      return () => window.clearTimeout(id)
    }
    switch (phase) {
      case 'giving':
        return after(640, () => {
          setPhase('thanking')
          setHops((n) => n + 1)
          playSound('chime')
          say(extra === 0 ? lines.thanks : extra === 1 ? lines.spare : lines.spares)
        })
      case 'thanking':
        return after(extra ? 3200 : 2500, () => setPhase('leaving'))
      case 'leaving':
        return after(480, () => {
          setAboard(false)
          if (upcoming) {
            setRound(upcoming)
            setUpcoming(null)
            setPhase('making')
          } else {
            setPhase('party')
            playSound('chime')
            say(lines.party)
          }
        })
      case 'party':
        return after(2600, () => setPhase('done'))
    }
  }, [phase, extra, upcoming])

  useEffect(() => {
    if (!greeted) return
    const id = window.setTimeout(() => setGreeted(false), 1100)
    return () => window.clearTimeout(id)
  }, [greeted])

  // Her very first visitor also shows how to hand it over. After that, deciding when it's ready is hers.
  const ready = enough(round)
  const teaching = skill.rounds === 0 && turn === 0 && ready
  const hint = useHint(!making ? null : teaching ? 'give' : `add-${turn}`, teaching ? lines.give : orderLine(round.target))
  // Later visitors only need the card pointed out. The hand comes back if she waits a while.
  const pointingAtCard = hint.phase === 'show' && turn > 0 && read !== turn
  const demonstrating = hint.phase === 'show' && !pointingAtCard

  const again = () => {
    setRead(-1)
    setRound(startRound(skill, { last: guest, tooMany: foundHard(round) ? round.target : null }))
    setPhase('making')
  }

  const pleased = phase === 'giving' || phase === 'thanking' || phase === 'leaving'
  const loose = !aboard && making
  const riding = phase === 'thanking' || phase === 'leaving' ? round.placed.filter((button) => button.slot < round.target) : round.placed
  const buttons = [...(loose ? round.placed : []), ...round.dish]
  const biscuit = { id: biscuitId }
  // Always first, so it's never moved in the page while she has hold of it. While she does, it's drawn on top.
  const pieces: ({ id: string } | Placed)[] = [biscuit, ...inFront(buttons, drag.frontId)]

  return (
    <GameFrame
      backdrop={<Shop />}
      scenery={
        <>
          {!party && (
            <g key={`visitor-${turn}`} className="fade" style={{ opacity: phase === 'leaving' ? 0 : 1 }}>
              <ComeIn>
                <g transform={`translate(${VISITOR.x} ${VISITOR.y})`}>
                  <Hop count={hellos + (pleased ? 1 : 0)}>
                    <Visitor guest={guest} happy={pleased || greeted} />
                  </Hop>
                </g>
                <CardMoment on={pointingAtCard} hint={hint} done={() => setRead(turn)}>
                  <Order target={round.target} placed={round.placed} glow={round.short && making} />
                </CardMoment>
                <g transform={`translate(${CARD.x} ${CARD.y - 121})`}>
                  <Paws guest={guest} half={132} />
                </g>
              </ComeIn>
            </g>
          )}
          {party && <Party served={round.served} />}
          <Tin {...TIN} />
          {party && (
            <g className="arrive" transform={`translate(${SAUCER.x} ${SAUCER.y - 52})`}>
              <Paper d={disc(0, 0, 32, 4, 0.02)} fill={mix('ginger', 'honey', 0.15)} lift={2} />
              <g transform="scale(0.3)">
                <IcedButton icing={0} />
              </g>
            </g>
          )}
          <Saucer {...SAUCER} />
          <g className="fade" style={{ opacity: party ? 0 : 1 }}>
            <Shelf />
            <BakingTray {...TRAY} />
            {/* Where a button goes. */}
            <g className="fade" style={{ opacity: making && drag.held && !offering ? 1 : 0 }}>
              <Rim {...TRAY} r={215} />
            </g>
            <g className="fade" style={{ opacity: hint.phase === 'glow' && !ready ? 1 : 0 }}>
              <Rim {...DISH} r={208} />
            </g>
            <g transform={`translate(${DISH.x} ${DISH.y})`}>
              <Dish />
            </g>
            <g className="fade" style={{ opacity: making && (offering || (hint.phase === 'glow' && ready)) ? 1 : 0 }}>
              <Rim {...PLATE} r={PLATE_R} />
            </g>
            <g transform={`translate(${PLATE.x} ${PLATE.y})`}>
              <Plate shape={shape} r={PLATE_R} />
            </g>
          </g>
        </>
      }
      ended={phase === 'done'}
      goodbye={lines.goodbye}
      onAgain={again}
      endingAt={{ x: 631, y: 820 }}
    >
      {making && !drag.held && (
        <Tap
          label={NAMES[guest]}
          hit={{ x: 150, y: 150, width: 360, height: 420 }}
          onTap={() => {
            playSound('tap')
            say(orderLine(round.target))
            setGreeted(true)
            setHellos((n) => n + 1)
          }}
        >
          {null}
        </Tap>
      )}
      <Guide
        x={1424}
        y={446}
        scale={0.92}
        facing="left"
        hint={hint}
        pose={phase === 'thanking' || party ? 'happy' : demonstrating ? 'point' : drag.held ? 'look' : 'watch'}
        hops={hops}
      />

      {!party &&
        pieces.map((piece) => {
          if (piece.id === biscuitId)
            return (
              <Draggable key={piece.id} drag={drag} id={piece.id} label="Biscuit" pose={making ? TRAY : ON_PLATE} size={430} lift={loose || making ? 0.96 : 1} arrive disabled={!making}>
                <g className="fade" style={{ opacity: phase === 'leaving' ? 0 : 1 }}>
                  <Biscuit shape={shape} />
                  {!loose &&
                    riding.map((button) => (
                      <g key={button.id} transform={`translate(${button.x} ${button.y}) scale(${ON_BISCUIT})`}>
                        <IcedButton icing={button.icing} />
                      </g>
                    ))}
                </g>
              </Draggable>
            )
          const button = piece as Placed | Round['dish'][number]
          const placed = 'slot' in button
          return (
            <Draggable
              key={button.id}
              drag={drag}
              id={button.id}
              label={ICING_NAMES[button.icing] ?? 'Button'}
              pose={placed ? { x: TRAY.x + button.x, y: TRAY.y + button.y, scale: ON_BISCUIT } : dishSpot(button.icing)}
              size={placed ? touchSize(button, round.placed) : 168}
              lift={placed ? 1.25 : 1.1}
              arrive={!placed}
              disabled={!making}
            >
              <IcedButton icing={button.icing} />
            </Draggable>
          )
        })}

      {phase === 'thanking' && spares(round).map((button, i) => <Spare key={button.id} drag={drag} button={button} place={i} />)}

      {demonstrating &&
        (ready ? (
          <HintHand hint={hint} from={TRAY} to={PLATE}>
            <g transform="scale(0.62)">
              <Biscuit shape={shape} />
            </g>
          </HintHand>
        ) : (
          <HintHand hint={hint} from={dishSpot(0)} to={{ x: TRAY.x, y: TRAY.y + 30 }}>
            <IcedButton icing={0} />
          </HintHand>
        ))}
    </GameFrame>
  )
}

/** A visitor steps up to the counter: a short slide and a fade. */
function ComeIn({ children }: { children: ReactNode }) {
  const group = useRef<SVGGElement>(null)
  const still = useReducedMotion()
  const [slide] = useState(!still)
  useEffect(() => {
    group.current?.animate(
      [{ opacity: 0, transform: `translate(${slide ? -90 : 0}px, 0px)` }, { opacity: 1, transform: 'translate(0px, 0px)' }],
      { duration: 600, easing: 'ease-out' },
    )
  }, [slide])
  return <g ref={group}>{children}</g>
}

/** One small hop each time `count` goes up: hello, or thank you. */
function Hop({ count, children }: { count: number; children: ReactNode }) {
  const element = useRef<SVGGElement>(null)
  const seen = useRef(count)
  useEffect(() => {
    if (count > seen.current) jolt(element.current, 'hop')
    seen.current = count
  }, [count])
  return <g ref={element}>{children}</g>
}

/** Lamplight round the edge of the dish or the plate. */
const Rim = ({ x, y, r }: Point & { r: number }) => <Halo x={x} y={y} r={r * 1.36} solid />

/** The card, which glows for a moment when a new visitor asks. */
function CardMoment({ on, hint, done, children }: { on: boolean; hint: Hint; done(): void; children: ReactNode }) {
  const finish = useRef(() => {})
  useEffect(() => {
    finish.current = () => {
      done()
      hint.finish()
    }
  })
  useEffect(() => {
    if (!on) return
    const id = window.setTimeout(() => finish.current(), 2400)
    return () => window.clearTimeout(id)
  }, [on])
  return (
    <g transform={`translate(${CARD.x} ${CARD.y})`}>
      <g className="fade" style={{ opacity: on ? 1 : 0 }} fill={palette.honey}>
        <path d="M-226 -100Q-226 -138 -186 -138L186 -138Q226 -138 226 -100L226 100Q226 138 186 138L-186 138Q-226 138 -226 100Z" opacity={0.5} />
        <path d="M-214 -94Q-214 -126 -180 -126L180 -126Q214 -126 214 -94L214 94Q214 126 180 126L-180 126Q-214 126 -214 94Z" />
      </g>
      {children}
    </g>
  )
}

/** A button more than was asked for, on its way from the plate to Pip's saucer. */
function Spare({ drag, button, place }: { drag: Drag; button: Placed; place: number }) {
  const [moved, setMoved] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setMoved(true), 450 + Math.min(place, 4) * 140)
    return () => window.clearTimeout(id)
  }, [place])
  const scale = ON_PLATE.scale ?? 1
  const pose: Pose = moved
    ? { x: SAUCER.x + ((place % 3) - 1) * 40 + (Math.floor(place / 3) % 2) * 14, y: SAUCER.y - 48 - Math.floor(place / 3) * 30, scale: 0.42 }
    : { x: PLATE.x + button.x * scale, y: PLATE.y + button.y * scale, scale: ON_BISCUIT * scale }
  return (
    <Draggable drag={drag} id={`spare-${button.id}`} label="Spare button" pose={pose} disabled>
      <IcedButton icing={button.icing} />
    </Draggable>
  )
}

/** All four behind the counter, each with the biscuit she made. */
function Party({ served }: { served: readonly Made[] }) {
  return (
    <g className="arrive" data-party="">
      <PartyLamps />
      {served.map((made, i) => (
        <g key={made.guest} transform={`translate(${PARTY.xs[i] ?? 0} ${COUNTER}) scale(0.84)`}>
          <Visitor guest={made.guest} happy />
        </g>
      ))}
      <CounterEdge />
      {served.map((made, i) => (
        <g key={made.guest} transform={`translate(${PARTY.xs[i] ?? 0} 0)`}>
          <g transform={`translate(0 ${PARTY.plate})`}>
            <Plate shape={null} r={92} />
            <g transform="scale(0.32)">
              <MadeBiscuit made={made} />
              {/* A first bite. */}
              <path d={disc(214, -36, 27, 2) + disc(214, -78, 25, 5) + disc(204, -4, 18, 7)} fill={palette.snow} />
            </g>
          </g>
          <g transform={`translate(0 ${COUNTER - 6}) scale(0.84)`}>
            <Paws guest={made.guest} half={124} />
          </g>
        </g>
      ))}
    </g>
  )
}
