import { Trail } from '../sim/trail.ts'

const LEAVES = { look: 'leaves', depth: 480 } as const

/** Gliding from bough to bough, a lost chick to bring home, and a long flight on a leaf. */
export function treetops() {
  const t = new Trail('treetops', 'treetops', 'bough')
  t.go(1250, 0, (s) => s.sign(700, 'leaf').acorns([880, 46], [970, 46], [1060, 46]))
  t.gap(170, LEAVES, (s) => s.arc(0, 100, 170, 40, 3))
  t.go(620, 30, (s) => s.pile(320).critter('ladybird', 480))
  // Wide enough to want the leaf. Down below is a way back up, so there is nothing to fear from falling short.
  t.gap(430, { ...LEAVES, rise: -30 }, (s) => s.arc(20, 190, 360, 20, 4).ledge(10, 300, -190, 'branch').ledge(330, 110, -110, 'branch').acorns([110, -140], [190, -140]))
  t.go(720, 0, (s) => s.critter('moth', 420, 190).pile(260))
  t.step(95).go(420, 0, (s) => s.arc(60, 60, 240, 30, 3))
  t.step(95).go(620, 20)
  // Leaves blowing upwards: hold on and up she goes.
  t.gap(820, LEAVES, (s) =>
    s
      .ledge(120, 170, -14, 'branch')
      .ledge(520, 170, -14, 'branch')
      .updraft(310, 200, -190, 700)
      .acorns([410, 40], [410, 140], [410, 240], [410, 340])
      .ledge(590, 210, 400, 'branch')
      .golden(0, 700, 462)
      .critter('moth', 640, 520),
  )
  // Somebody small is a long way from home.
  t.go(1050, 0, (s) => s.gift('chick', 560, 34).sign(860, 'nest').acorns([260, 46], [340, 46]))
  t.gap(980, LEAVES, (s) =>
    s
      .ledge(80, 170, 0, 'branch', { motion: { kind: 'wobble' } })
      .ledge(330, 170, 50, 'branch', { motion: { kind: 'wobble' } })
      .ledge(580, 170, 50, 'branch', { motion: { kind: 'wobble' } })
      .ledge(820, 130, 10, 'branch', { motion: { kind: 'wobble' } })
      .acorns([165, 70], [415, 120], [665, 120])
      .ledge(20, 760, -240, 'branch')
      .ledge(800, 150, -130, 'branch')
      .critter('dormouse', 420, -240)
      .acorns([240, -190], [600, -190]),
  )
  t.go(1150, 40, (s) => s.gust(120, 900, 20, 420, -230).acorns([420, 52], [540, 58], [660, 62], [780, 66]).conkers(1140, 1000, 3.2))
  // Up inside the old tree on a rising leaf. Halfway, there's a hole with someone at home.
  t.gap(150, LEAVES)
  t.go(1000, 0, (s) =>
    s
      .ledge(806, 178, 10, 'leaf', { motion: { kind: 'lift', rise: 420 }, thick: 30 })
      .ledge(990, 110, 430, 'stump', { thick: 1100, oneWay: false, safe: true })
      .acorns([895, 160], [895, 260], [895, 360])
      .ledge(420, 250, 240, 'branch')
      .critter('owlet', 480, 240)
      .golden(1, 580, 300)
      .curtain(400, 250, 420, 210),
  )
  t.step(430)
  // Home to the nest, and a lift across the valley.
  t.go(760, 0, (s) => {
    const p = (dx: number, h: number) => {
      const { x, y } = s.spot(dx, h)
      return [x, y] as const
    }
    return s.acorns([300, 46], [380, 46]).thing({
      kind: 'friend', who: 'pigeon', ...s.spot(590, 0), wants: 'chick',
      flight: [p(590, 40), p(900, 190), p(1400, 60), p(1900, 260), p(2400, 330), p(2900, 120), p(3340, 40)],
    })
  })
  t.gap(2400, { ...LEAVES, depth: 700, help: false }, (s) => s.arc(220, 190, 420, -30, 5).acorns([1080, 270], [1180, 300], [1280, 335], [1640, 390], [1740, 380], [1840, 340]))
  t.go(1100, 0, (s) => s.pile(420).badger(560, 420).arc(620, 190, 300, 50, 4))
  t.gap(180, LEAVES)
  t.step(80).go(460, 0, (s) => s.critter('owlet', 300))
  t.step(90).go(420)
  // Now the great leaf. Hold on to rise, let go to sink.
  t.step(90).go(720, 0, (s) => {
    const { x, y } = s.spot(600, 0)
    return s.sign(300, 'leaf').thing({ kind: 'flight', x, y, to: x + 9000, landY: y + 420 })
  })
  t.gap(8780, { look: 'leaves', depth: 760, help: false, rise: -420 }, (s) => {
    // A trail to follow, up and down, that gets a little bolder.
    for (let i = 0; i < 46; i++) {
      const x = 420 + i * 165
      s.acorns([x, 130 + (120 + i * 3.2) * Math.sin(i * 0.42)])
    }
    s.cone(2300, 300).cone(3300, -60).cone(4300, 330).cone(4900, 20).cone(5900, 340).cone(6500, -40).cone(7300, 220)
    s.critter('moth', 1500, 430).critter('moth', 3800, -120).critter('moth', 6100, 120)
    return s.golden(2, 5250, 560).updraft(5000, 200, 160, 460)
  })
  t.on('earth')
  t.go(900, 0, (s) => s.pile(330, true))
  return t.finish()
}
