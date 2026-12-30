/** The four races. Each starts with nothing but the go pad, brings in one thing at a time, and saves its best for last. */
import { Road, row, type Critter, type Placed, type Track, type TrackId } from './track.ts'

const critter = (at: number, who: Critter): Placed => ({ kind: 'critter', at, who })
const block = (at: number): Placed => ({ kind: 'block', at })
const puddle = (at: number, long: number): Placed => ({ kind: 'puddle', at, long })
const spring = (at: number, pops = 0): Placed => ({ kind: 'spring', at, pops })
const pinwheel = (at: number): Placed => ({ kind: 'pinwheel', at })
const wash = (at: number): Placed => ({ kind: 'wash', at })
const ramp = (at: number, high = 130, pops = 0): Placed => ({ kind: 'ramp', at, long: high * 2.5, high, pops })
/** Things to pop along a hop over whatever is ahead. */
const over = (at: number, pops: number): Placed[] => [{ kind: 'hop', at, pops }]

/** Hay, mud and a great leap over the duck pond. */
function farm(): Track {
  const road = new Road()
    .go(1800, 0, [critter(1250, 'hen'), critter(1640, 'hen')])
    .bumps(3, 70, 900, [...row(780, 3), critter(1800, 'cow'), ...row(2200, 3)])
    .go(1500, 0, [puddle(420, 300), critter(1150, 'pig')])
    .go(1500, 240, [...row(300, 3)])
    .go(1800, -330, [pinwheel(300), ...row(700, 5)])
    .go(1700, 0, [block(420), critter(800, 'hen'), block(1240)])
    .go(1900, 0, [ramp(300, 130, 5)])
    .bumps(2, 100, 1000, [critter(500, 'cow'), ...row(860, 3)])
    .go(2100, 0, [puddle(300, 420), critter(900, 'pig'), critter(1100, 'pig'), wash(1560)])
    .go(1500, 300)
    .go(1400, 0, [critter(350, 'cow'), pinwheel(1000)])
    .go(2000, -420, [...row(500, 7)])
  const nap = road.length + 700
  return road
    .go(1700, 0, [critter(1300, 'hen')])
    .go(1900, 0, [spring(420, 5), critter(1500, 'cow')])
    .go(2300, 0, [block(300), block(800), block(1300), ...over(1180, 3)])
    .bumps(4, 90, 760, [...row(640, 2), ...row(1400, 2), ...row(2160, 2)])
    .go(1800, 0, [puddle(300, 260), puddle(860, 260), critter(1400, 'hen')])
    .go(1900, 0, [spring(300, 4), spring(1010, 4)])
    .go(1700, 260, [critter(700, 'cow'), wash(1200)])
    .go(1700, -200, [pinwheel(200), ...row(600, 5)])
    .go(2300, 0, [ramp(300, 100, 4), ramp(1300, 130, 5)])
    .bumps(2, 110, 1100, [block(1100), critter(1600, 'pig')])
    .go(1600, 380)
    .go(2100, -560, [pinwheel(260), ...row(700, 6)])
    .go(2900, 0, [ramp(420, 190, 7), puddle(1010, 760), critter(2200, 'cow'), critter(2440, 'hen'), critter(2640, 'pig')])
    .go(1500, 0, [critter(700, 'hen')])
    .done('farm', { nap })
}

/** Sandcastles, rock pools and a long bounce along the parasols. */
function beach(): Track {
  const road = new Road()
    .go(1800, 0, [critter(1250, 'crab'), critter(1600, 'crab')])
    .bumps(2, 90, 1200, [...row(1080, 3), critter(1800, 'seal')])
    .go(1700, 0, [block(500), critter(900, 'crab'), block(1300)])
    .go(1800, 0, [puddle(300, 460), critter(1050, 'seal'), ...row(1250, 4)])
    .go(1900, 0, [spring(500, 5), critter(1550, 'crab')])
    .go(1500, 200, [...row(400, 4)])
    .go(1400, 0, [pinwheel(300), critter(900, 'seal')])
    .go(1900, -380, [...row(400, 7)])
    .go(2000, 0, [puddle(200, 900), critter(1500, 'crab'), critter(1700, 'crab')])
  const nap = road.length + 600
  return road
    .go(1700, 0, [critter(1200, 'crab')])
    .bumps(5, 80, 640, [...row(560, 2), ...row(1200, 2), ...row(1840, 2), ...row(2480, 2)])
    .go(2300, 0, [block(300), block(420), critter(800, 'seal'), block(1300), block(1420), block(1540)])
    .go(1900, 0, [ramp(300, 130, 5), puddle(720, 420), critter(1500, 'seal')])
    .go(1900, 280, [critter(600, 'crab'), ...row(900, 4)])
    .go(2100, -280, [pinwheel(200), pinwheel(900), ...row(1200, 5)])
    .go(2000, 0, [spring(300, 5), block(1010), critter(1500, 'crab')])
    .bumps(2, 130, 1300, [critter(650, 'seal'), ...row(1200, 3)])
    .go(1900, 0, [puddle(240, 300), puddle(840, 300), puddle(1440, 300)])
    .go(1900, 0, [ramp(300, 100), ramp(1050, 130, 4)])
    .go(1500, 260)
    .go(1900, -260, [pinwheel(300), ...row(700, 5)])
    .go(4700, 0, [
      ...[400, 1130, 1860, 2590].flatMap((at) => [spring(at, 4)]),
      puddle(700, 300), puddle(1430, 300), puddle(2160, 300), critter(3700, 'seal'), critter(4000, 'crab'), critter(4300, 'seal'),
    ])
    .go(1300, 0, [critter(700, 'crab')])
    .done('beach', { nap })
}

/** Jelly, chocolate, and icing as steep as it comes. */
function cakes(): Track {
  const road = new Road()
    .go(1800, 0, [critter(1250, 'mouse'), critter(1600, 'bee')])
    .go(1500, 300, [...row(500, 4)])
    .go(1900, -420, [...row(500, 7), pinwheel(200)])
    .go(1700, 0, [spring(420, 5), critter(1350, 'mouse')])
    .bumps(3, 120, 1000, [...row(880, 3), critter(1500, 'bee'), ...row(1880, 3)])
    .go(1900, 0, [puddle(300, 420), critter(1000, 'mouse'), block(1450)])
    .go(1300, 340)
    .go(900, 0, [critter(450, 'bee')])
    .go(1500, -420, [...row(300, 5)])
    .go(1700, 0, [spring(300, 4), spring(1000, 4)])
    .go(1800, 0, [block(300), block(800), critter(1150, 'mouse'), wash(1500)])
  const nap = road.length + 600
  return road
    .go(1700, 0, [critter(1250, 'bee')])
    .go(1500, 420, [...row(500, 4)])
    .go(1300, -300, [pinwheel(150)])
    .go(1300, 220)
    .go(1800, -460, [...row(400, 7)])
    .go(2100, 0, [ramp(500, 150, 5), puddle(1010, 420), critter(1800, 'mouse')])
    .bumps(4, 110, 780, [...row(660, 2), ...row(1440, 2), ...row(2220, 2)])
    .go(2200, 0, [block(300), spring(700, 5), block(1720)])
    .go(1900, 0, [puddle(200, 280), puddle(760, 280), critter(1300, 'mouse'), critter(1500, 'bee')])
    .go(1500, 380, [...row(500, 4)])
    .go(1000, 0, [critter(500, 'mouse'), pinwheel(800)])
    .go(1800, -500, [...row(400, 7)])
    .go(2200, 0, [spring(300, 4), spring(1010, 4), block(1720)])
    .go(1500, 420, [critter(750, 'bee')])
    .go(1300, 300, [...row(300, 5)])
    .go(1000, 0, [critter(300, 'mouse'), critter(500, 'bee'), pinwheel(850)])
    .go(2900, -900, [...row(500, 10, 170)])
    .go(2300, 0, [ramp(400, 190, 7), critter(2000, 'mouse')])
    .go(1400, 0, [critter(600, 'bee'), critter(800, 'mouse')])
    .done('cakes', { nap })
}

/** Everything floats: long, slow leaps from crater to crater. */
function moon(): Track {
  const road = new Road()
    .go(1900, 0, [critter(1250, 'moonling'), critter(1650, 'moonpup')])
    .bumps(2, 100, 1300, [...row(1180, 3), critter(1900, 'moonling')])
    .go(2100, 0, [block(500), ...over(260, 5), critter(1500, 'moonpup')])
    .go(1900, -260, [pinwheel(200), ...row(600, 6)])
    .go(2300, 0, [spring(500, 8), critter(2100, 'moonling')])
    .go(1700, 0, [puddle(300, 560), critter(1200, 'moonling'), critter(1380, 'moonling')])
    .go(1700, 300, [...row(500, 5)])
    .go(2600, 0, [ramp(300, 120, 7), critter(2000, 'moonpup')])
    .bumps(3, 130, 1100, [...row(980, 3), ...row(2080, 3)])
  const nap = road.length + 700
  return road
    .go(1900, 0, [critter(1400, 'moonling')])
    .go(2100, 0, [block(300), block(1100), ...over(880, 5), critter(1700, 'moonpup')])
    .go(1900, -320, [pinwheel(200), pinwheel(1000), ...row(1200, 5)])
    .go(3300, 0, [spring(300, 6), spring(1650, 6)])
    .go(1900, 340, [critter(700, 'moonling'), ...row(1000, 5)])
    .go(2100, 0, [puddle(300, 360), puddle(1100, 360), ...over(880, 4), critter(1800, 'moonpup')])
    .bumps(3, 160, 1300, [...row(1180, 3), critter(1950, 'moonling'), ...row(2480, 3)])
    .go(2500, 0, [ramp(300, 130, 6), critter(1900, 'moonling'), critter(2100, 'moonpup')])
    .go(1500, 340)
    .go(1900, -340, [pinwheel(300), ...row(700, 6)])
    .go(4300, 0, [ramp(400, 190, 10), puddle(1000, 1100), critter(3000, 'moonling'), critter(3200, 'moonpup'), critter(3400, 'moonling')])
    .go(1300, 0, [critter(700, 'moonpup')])
    .done('moon', { nap, gravity: 820, hop: 580 })
}

const LAID: Record<TrackId, () => Track> = { farm, beach, cakes, moon }
const known = new Map<TrackId, Track>()

export function trackOf(id: TrackId): Track {
  let track = known.get(id)
  if (!track) known.set(id, (track = LAID[id]()))
  return track
}
