import { Trail } from '../sim/trail.ts'

/** Over the lily pads, under the hill with Mole, and down the rapids on a raft. */
export function stream() {
  const t = new Trail('stream', 'stream')
  t.go(1200, 0, (s) => s.sign(660, 'raft').acorns([860, 46], [950, 46], [1040, 46]))
  t.gap(180, { depth: 110 }, (s) => s.critter('duck', 90, -112))
  t.go(520, 20, (s) => s.pile(260))
  // Lily pads, and frogs who like a tune.
  t.gap(820, { depth: 70 }, (s) =>
    s
      .ledge(90, 170, -14, 'pad', { thick: 20 })
      .ledge(330, 170, -14, 'pad', { thick: 20 })
      .ledge(570, 170, -14, 'pad', { thick: 20 })
      .arc(170, 80, 0, 0, 1)
      .arc(415, 80, 0, 0, 1)
      .arc(655, 80, 0, 0, 1),
  )
  t.go(760, 0, (s) => s.critter('frog', 200, 0, 60).critter('frog', 380, 0, 64).critter('frog', 560, 0, 67))
  t.gap(1080, { depth: 70 }, (s) =>
    s
      .ledge(80, 170, -14, 'pad', { thick: 20 })
      .ledge(330, 180, -14, 'pad', { thick: 20, motion: { kind: 'drift', reach: 60, seconds: 5.2 } })
      .ledge(620, 180, -14, 'pad', { thick: 20, motion: { kind: 'drift', reach: 70, seconds: 6.4 } })
      .ledge(880, 160, -14, 'pad', { thick: 20 })
      .critter('duck', 540, -74)
      // From pad to branch to branch.
      .ledge(180, 180, 160, 'branch')
      .ledge(480, 170, 270, 'branch')
      .ledge(790, 190, 380, 'branch')
      .acorns([270, 210], [565, 320], [840, 430])
      .golden(0, 930, 440),
  )
  // Mole can't see a thing without a light.
  t.go(1500, 0, (s) => s.gift('lantern', 480, 70).pile(760).snail(1010).ledge(1090, 210, 300, 'branch').acorns([1010, 190], [1010, 270]))
  const mouth = { x: t.x, y: t.y }
  t.go(900, 0, (s) => {
    s.hollow(70, 3910, 232, -330)
    s.ledge(20, 30, 214, 'door', { thick: 214, safe: false })
    s.ledge(60, 3860, 300, 'roof', { thick: 88 })
    s.critter('glowworm', 330, 120).critter('glowworm', 720, 140).acorns([420, 46], [510, 46], [600, 46])
    // Up on the hill: wobbly branches for the brave.
    s.arc(300, 350, 300, 60, 4)
    return s
  })
  const door = t.lastPiece - 1
  // A pit with a bridge: over it, or down into it.
  t.step(-230)
  t.go(860, 0, (s) =>
    s
      .ledge(210, 520, 230, 'plank', { thick: 24 })
      .golden(1, 70, 60)
      .curtain(6, 150, 170, 165)
      .critter('dormouse', 420)
      .acorns([300, 46], [540, 46]),
  )
  t.step(115).go(150, 0).step(115)
  t.go(1050, 0, (s) => s.critter('glowworm', 180, 120).badger(320, 480).arc(400, 150, 300, 30, 4).critter('glowworm', 960, 130))
  t.gap(160, { depth: 90 })
  t.go(840, 0, (s) => s.conkers(830, 800, 2.8).acorns([200, 46], [300, 46], [400, 46]))
  t.go(520, 0, (s) => s.pile(360).thing({ kind: 'friend', who: 'mole', x: mouth.x - 170, y: mouth.y, wants: 'lantern', door }))
  t.go(700, 60, (s) => s.sign(420, 'raft'))
  // All aboard.
  const long = 7600
  t.ride(long, 60, 300, [[0, 2500], [2500, 5100], [5100, long]], 120, (s) => {
    s.snag(900, -10).arc(780, 150, 260, 30, 3)
    s.ledge(1300, 260, 170, 'branch', { safe: false }).acorns([1370, 220], [1450, 220])
    s.snag(1900, -10)
    s.critter('duck', 2250, -62)
    s.arc(2480, 60, 300, 40, 4)
    s.snag(3150, -130).snag(3420, -130).arc(3100, 30, 420, 40, 5)
    s.ledge(3850, 210, 60, 'branch', { safe: false }).ledge(4180, 210, 170, 'branch', { safe: false }).ledge(4510, 230, 280, 'branch', { safe: false })
    s.acorns([3950, 110], [4280, 220]).golden(2, 4650, 340)
    s.critter('duck', 4900, -182)
    s.arc(5080, -50, 300, 40, 4)
    s.snag(5750, -250).snag(6080, -250).snag(6420, -250).arc(5700, -100, 800, 40, 8)
    return s.critter('frog', 7200, -245, 72)
  })
  t.go(700, 0, (s) => s.pile(380, true))
  return t.finish()
}
