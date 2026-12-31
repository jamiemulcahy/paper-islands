/** The three flights, written as phrases one after another, like a tune. */
import { HIGHEST, LOWEST, type Flight, type FlightId, type Thing } from './flight.ts'

const START = 640
const GAP = 150

class Writer {
  readonly things: Thing[] = []
  x = START + 1000

  private gem(x: number, up: number, tone: number): void {
    this.things.push({ kind: 'gem', x, up: Math.min(HIGHEST, Math.max(LOWEST, up)), tone })
  }
  rest(by = 420): this {
    this.x += by
    return this
  }
  /** A line of gems from one height to another. */
  line(tone: number, count: number, from: number, to = from): this {
    for (let i = 0; i < count; i++) this.gem(this.x + i * GAP, from + ((to - from) * i) / Math.max(1, count - 1), tone)
    this.x += count * GAP
    return this
  }
  /** Over a hill (or under one, with `by` below nothing). */
  arch(tone: number, count: number, foot: number, by: number): this {
    for (let i = 0; i < count; i++) this.gem(this.x + i * GAP, foot + by * Math.sin((i / (count - 1)) * Math.PI), tone)
    this.x += count * GAP
    return this
  }
  /** Up and down, up and down. */
  wave(tone: number, count: number, middle: number, swing: number, waves: number): this {
    for (let i = 0; i < count; i++) this.gem(this.x + i * GAP, middle + swing * Math.sin((i / (count - 1)) * Math.PI * 2 * waves), tone)
    this.x += count * GAP
    return this
  }
  /** Two ways to go, in two colours. Which she takes shows in the lantern she lights. */
  fork(high: number, low: number, count: number): this {
    const spread = (i: number) => Math.sin((i / (count - 1)) * Math.PI) * 60
    for (let i = 0; i < count; i++) {
      this.gem(this.x + i * GAP, 450 + spread(i), high)
      this.gem(this.x + i * GAP, 190 - spread(i), low)
    }
    this.x += count * GAP
    return this
  }
  /** A ring to go through, with gems strung out behind it to catch at speed. */
  hoop(up: number, tone: number, count = 7): this {
    this.things.push({ kind: 'hoop', x: this.x, up })
    for (let i = 0; i < count; i++) this.gem(this.x + 420 + i * GAP * 1.15, up, tone)
    this.x += 420 + count * GAP * 1.15
    return this
  }
  lanterns(count: number, from: number, to = from, adrift = false, gap = 330): this {
    for (let i = 0; i < count; i++) this.things.push({ kind: 'lantern', x: this.x + i * gap, up: from + ((to - from) * i) / Math.max(1, count - 1), adrift })
    this.x += count * gap
    return this
  }
  /** A few of something, `gap` apart, at the height that suits them. */
  some(kind: 'mallow' | 'corn' | 'balloon' | 'rocket', count = 1, gap = 420): this {
    const up = { mallow: 120, corn: 130, balloon: 150, rocket: 90 }[kind]
    for (let i = 0; i < count; i++) this.things.push({ kind, x: this.x + i * gap, up })
    this.x += count * gap
    return this
  }
  ice(tone: number, count = 1, from = 110, to = from, gap = 460): this {
    for (let i = 0; i < count; i++) this.things.push({ kind: 'ice', x: this.x + i * gap, up: from + ((to - from) * i) / Math.max(1, count - 1), tone })
    this.x += count * gap
    return this
  }
  cloud(up: number, rain = false): this {
    this.things.push({ kind: 'cloud', x: this.x, up, rain })
    this.x += 560
    return this
  }
  flight(id: FlightId): Flight {
    return { id, start: START, finish: this.x + 1500, things: [...this.things].sort((a, b) => a.x - b.x) }
  }
}

const valley = () =>
  new Writer()
    .line(0, 5, 200, 260).rest()
    .lanterns(3, 210).rest(200)
    .arch(3, 9, 180, 220).rest(300)
    .some('mallow').line(1, 6, 220).rest(300)
    .hoop(320, 0).rest()
    .some('corn', 3, 380).rest(200)
    .wave(2, 13, 300, 120, 1.5).rest(300)
    .some('balloon').arch(4, 7, 220, 160).rest(300)
    .lanterns(5, 190, 380, false, 300).rest(200)
    .cloud(330).line(3, 6, 330, 220).rest()
    .fork(1, 4, 9).rest()
    .some('mallow', 2, 520).rest(200)
    .hoop(260, 2).rest(300)
    .cloud(400, true).line(0, 5, 330, 280).rest()
    .some('corn', 4, 330).rest(300)
    .wave(1, 15, 300, 130, 2).rest(300)
    .some('balloon').lanterns(4, 240, 240, false, 300).rest(300)
    .fork(0, 2, 9).rest(300)
    .hoop(360, 3).rest(200)
    .lanterns(6, 200, 340, false, 280)
    .flight('valley')

const peaks = () =>
  new Writer()
    .line(2, 5, 220, 280).rest()
    .ice(0, 2).rest(200)
    .wave(4, 11, 290, 110, 1).rest(300)
    .some('mallow').line(2, 5, 200, 260).rest(200)
    .cloud(300).cloud(400).line(1, 6, 400, 260).rest(300)
    .hoop(300, 4).rest(300)
    .ice(3, 3, 130, 330).rest(200)
    .arch(0, 11, 200, 260).rest(300)
    .some('balloon').line(2, 5, 280).rest(200)
    .cloud(350, true).cloud(300, true).line(3, 5, 280, 240).rest()
    .fork(4, 0, 9).rest(300)
    .some('mallow', 3, 440).rest(200)
    .lanterns(4, 260, 420, true).rest(200)
    .hoop(400, 1).rest(300)
    .ice(1, 1, 130).ice(2, 1, 280).ice(4, 1, 130).rest(200)
    .wave(3, 15, 310, 130, 2).rest(300)
    .some('balloon').cloud(420).line(0, 6, 420, 300).rest(300)
    .fork(3, 2, 9).rest(300)
    .hoop(260, 4).rest(200)
    .lanterns(5, 240, 360, true, 300)
    .flight('peaks')

const stars = () =>
  new Writer()
    .line(1, 5, 220, 300).rest()
    .some('rocket', 2, 520).rest(200)
    .arch(2, 9, 200, 240).rest(300)
    .lanterns(4, 260, 400, true).rest(200)
    .hoop(400, 3).rest(300)
    .some('balloon').wave(0, 11, 300, 110, 1).rest(300)
    .some('mallow').some('rocket', 2, 460).rest(300)
    .fork(2, 1, 9).rest(300)
    .cloud(300, true).cloud(420).line(4, 6, 420, 280).rest(300)
    .some('rocket', 3, 400).rest(300)
    .hoop(280, 0).rest(100)
    .hoop(400, 1).rest(300)
    .some('balloon').lanterns(6, 200, 420, true, 280).rest(200)
    .wave(3, 15, 310, 130, 2).rest(300)
    .some('mallow', 2, 520).rest(200)
    .fork(4, 3, 9).rest(300)
    .cloud(350, true).line(2, 5, 300).rest(300)
    .some('rocket', 5, 320).rest(200)
    .lanterns(5, 400, 240, true, 300)
    .flight('stars')

const MAKE: Record<FlightId, () => Flight> = { valley, peaks, stars }
const made = new Map<FlightId, Flight>()
export function flightOf(id: FlightId): Flight {
  let flight = made.get(id)
  if (!flight) made.set(id, (flight = MAKE[id]()))
  return flight
}
