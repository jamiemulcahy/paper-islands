import { Trail } from '../sim/trail.ts'

/** Run, jump and bounce, over and under the hill, then a long slide down the leaves after a hare. */
export function meadow() {
  const t = new Trail('meadow', 'meadow')
  // Nothing here but running, and leaves to run through.
  t.go(1500, 0, (s) => s.tree(150, 2, 1.1).sign(760, 'plant').acorns([980, 46], [1080, 46], [1180, 46]).pile(1340))
  t.go(700, 130, (s) => s.tree(420, 0).acorns([250, 90], [350, 120], [450, 150]))
  t.step(44).go(420, 0, (s) => s.critter('ladybird', 250, 120).tree(280, 3, 0.8))
  // The first thing to jump, and a reason to.
  t.step(92).go(640, 0, (s) => s.arc(120, 60, 260, 40, 4).pile(500, true))
  t.go(560, -170, (s) => s.tree(300, 1, 1.05))
  t.gap(150)
  t.go(620, 40, (s) => s.acorns([200, 60], [290, 60]).tree(420, 2, 0.9))
  t.gap(190, {}, (s) => s.arc(10, 90, 170, 45, 3))
  t.go(420)
  // A snail, and what's up there. The log can be run through or over.
  t.go(2100, 0, (s) =>
    s
      .tree(120, 0, 1.2)
      .snail(330)
      .arc(330, 200, 0, 0, 1)
      .ledge(470, 520, 300, 'branch')
      .acorns([600, 350], [700, 350], [800, 350])
      .ledge(1110, 330, 340, 'branch', { rise: 20 })
      .arc(960, 370, 190, 40, 3)
      .ledge(700, 560, 128, 'log', { thick: 22 })
      .critter('dormouse', 960, 0)
      .acorns([860, 40], [1080, 40])
      .ledge(1560, 170, 430, 'branch', { motion: { kind: 'wobble' } })
      .ledge(1850, 150, 520, 'branch')
      .golden(0, 1925, 580)
      .curtain(1830, 220, 680, 200)
      .tree(1700, 1, 1.25)
      .tree(1000, 3, 1),
  )
  // He wants the apple. The snail knows how.
  t.go(1250, 0, (s) => {
    s.tree(700, 4, 1.15).snail(690).gift('apple', 700, 420).pile(1000)
    s.ledge(1130, 90, 105, 'stump', { thick: 105 })
    return s
  })
  const mouth = { x: t.x, y: t.y }
  t.go(1700, 0, (s) => {
    s.hollow(70, 1620, 250, 0)
    s.ledge(0, 30, 212, 'door', { thick: 212, safe: false })
    s.ledge(60, 1640, 306, 'roof', { thick: 94 })
    // The way over.
    s.ledge(-60, 130, 212, 'branch')
    s.golden(1, 900, 66).critter('glowworm', 520, 130).critter('glowworm', 1180, 150).acorns([360, 46], [450, 46], [1300, 46], [1390, 46])
    return s.arc(380, 360, 260, 60, 4).pile(1000).tree(760, 3, 0.9, 306).tree(1400, 1, 0.8, 306).acorns([1100, 352], [1200, 352])
  })
  const door = t.lastPiece - 2
  t.go(300, 0, (s) => s.thing({ kind: 'friend', who: 'hedgehog', x: mouth.x - 860, y: mouth.y, wants: 'apple', door }))
  // Mr Badger is busy.
  t.go(1500, 0, (s) => s.tree(200, 2, 1).badger(500, 560).arc(560, 190, 440, 60, 5).tree(1200, 0, 1.1))
  t.gap(170, { rise: 60 })
  t.go(420, 0, (s) => s.pile(200))
  // Wobbly branches above, lily pads below.
  t.gap(980, { depth: 150 }, (s) =>
    s
      .ledge(130, 170, -6, 'pad', { thick: 20 })
      .ledge(420, 170, -6, 'pad', { thick: 20 })
      .ledge(710, 170, -6, 'pad', { thick: 20 })
      .critter('frog', 520, -6, 64)
      .ledge(60, 150, 190, 'branch', { motion: { kind: 'wobble' } })
      .ledge(330, 150, 290, 'branch', { motion: { kind: 'wobble' } })
      .ledge(600, 150, 380, 'branch', { motion: { kind: 'wobble' } })
      .acorns([135, 250], [405, 350], [675, 440]),
  )
  t.go(700, 0, (s) => s.tree(380, 3, 1.1).ledge(20, 260, 400, 'branch').critter('owlet', 170, 400).acorns([90, 450], [250, 450]))
  // Conkers, all the way up.
  t.go(1900, 470, (s) => s.conkers(1880, 1850, 2.8).tree(500, 1, 1).tree(1300, 2, 1.1).ledge(620, 240, 360, 'branch').ledge(980, 260, 520, 'branch').acorns([700, 410], [780, 410], [1110, 570], [1190, 570]))
  // The top of the hill, and a hare with her acorn.
  t.go(900, 40, (s) => {
    const at = s.spot(520, 40)
    return s.tree(260, 0, 1.2).thing({ kind: 'hare', x: at.x, y: at.y, to: 0 })
  })
  t.go(1500, -520, (s) => s.arc(300, -40, 400, 0, 1).acorns([560, -130], [680, -172], [800, -214]), true)
  t.go(240, 62, undefined, true)
  t.gap(300, { depth: 220, rise: -90 }, (s) => s.arc(0, 130, 280, 60, 4))
  t.go(1500, -480, (s) => s.snag(760).arc(660, -100, 240, 70, 4), true)
  t.go(240, 74, undefined, true)
  t.gap(360, { depth: 220, rise: -120 }, (s) =>
    // Hold on from the ramp and she floats all the way up here.
    s.ledge(560, 460, 150, 'branch').golden(2, 960, 210).acorns([640, 200], [740, 200]).arc(20, 120, 320, 50, 4),
  )
  t.go(1700, -560, (s) => s.tree(420, 3, 1, -90).snag(900).acorns([1200, -350], [1300, -383], [1400, -416]), true)
  t.go(260, 70, undefined, true)
  t.gap(320, { depth: 240, rise: -150 })
  t.go(500, -60, (s) => s.pile(300, true).pile(420, true))
  const path = t.finish()
  return { ...path, things: path.things.map((thing) => (thing.kind === 'hare' ? { ...thing, to: path.finish.x + 330 } : thing)) }
}
