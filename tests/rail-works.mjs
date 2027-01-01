import test from 'node:test'
import assert from 'node:assert/strict'
import { accrue, newFleet, collect, railHonours, goalState, takeGoal, travel } from '../src/fleetState.js'
import { validFleet, migrateFleet, FleetSlot } from '../src/fleetSave.js'
import { catchUp, rehearsal } from '../src/fleetPilot.js'
import { dutyInterval } from '../src/fleetOrders.js'
import { beginLine } from '../src/line.js'
import { crossing as engage } from '../src/lineBattle.js'
import { boardParallel, rejoin } from '../src/crossing.js'
import { Pursuit, recommendedThreat } from '../src/huntBattle.js'
import { Expedition } from '../src/fleetBattle.js'
import { currentLeg, shortestPaths, expressRoutes, setItinerary, validPath } from '../src/railNetwork.js'
import { settleLeg } from '../src/roadEvents.js'
import {
  workShift,
  setPriority,
  available,
  summary,
  collectWorks,
  shiftLength,
  stops,
  bridgePlan,
  commission,
  buildWorks,
  project,
  workOrder,
  lightHub,
  worksDefaults,
  serviceStop,
  bridgePath,
  departureAid,
  supportValues,
  coinUnit,
  alloyUnit,
} from '../src/railWorks.js'
import {
  startFreighter,
  stepFreighter,
  guardStatus,
  guardTrain,
  freightBonus,
  impactTimes,
  pinpoint,
} from '../src/freightRun.js'
import { beforeBridge, visitYard, restoreYard } from './revival-fixture.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { arrive } from './network-fixture.mjs'

const now = Date.UTC(2026, 11, 21, 12)
const hour = 3600000
const clone = structuredClone
const baseline = beforeBridge(now)
function unlocked() {
  const s = clone(baseline)
  restoreYard(s, 0)
  return s
}
function crossing() {
  const s = unlocked()
  assert(setItinerary(s, bridgePath(s, 0), false, true))
  beginLine(s)
  return s
}
test('the first connection always works for free, and an offline departure is never required', () => {
  const s = newFleet(now)
  s.coins = 0
  assert(validFleet(s))
  assert.equal(stops(s, 0), 1)
  assert.equal(stops(s, 1), 0)
  assert.deepEqual(s.works, worksDefaults())
  assert.equal(project(s, 1, 0).reason, 'start')
  assert(!workOrder(s, 0, 3))
  assert(!lightHub(s, 2))
  assert(lightHub(s, 0))
  assert(!lightHub(s, 0))
  assert.equal(s.coins, 0)
  assert.equal(s.works.priority, 0)
  assert.equal(project(s, 0, 1).reason, 'visit')
  assert.equal(project(s, 1, 0).reason, 'visit')
  assert.equal(serviceStop(s, 0), 1)
  assert(!commission(s, 0))
  assert(!bridgePath(s, 0))
  assert(!setPriority(s, 1))
  assert(!setPriority(s, 0))
  assert(!lightHub(s, -1))
  assert(!project(s, 0, 5))
  assert(!workOrder(s, 0, 4))
  assert(!commission(s, 5))
  assert(validFleet(s))
})
test('the starter train can restore and cross the first viaduct on automatic fire without draws or offline income', () => {
  const s = newFleet(now)
  assert(lightHub(s, 0))
  let duels = 0
  const ride = (path) => {
    assert(setItinerary(s, path, false, true))
    assert(travel(s, s.stage, s.auto))
    beginLine(s)
    s.line.standby = false
    let b
    for (const stop of path.slice(1)) {
      b = new Expedition(s)
      assert.equal(b.leg.to, stop)
      for (let frame = 0; frame < 60 * (b.limit + 2) && !b.result; frame++) {
        if (b.waiting) assert(b.choose(0))
        b.tick(1 / 60)
        const rival = b.ride.incoming
        if (rival?.left !== 0 || rival.engaged || b.result) continue
        assert(engage(b, recommendedThreat(s, rival.id)))
        const duel = new Pursuit(s, rival.id, s.line.duel.level)
        boardParallel(b, duel)
        for (let i = 0; i < 60 * 180 && !duel.result; i++) duel.tick(1 / 60)
        assert(duel.result?.win)
        assert(rejoin(b, duel))
        duels++
      }
      assert(b.result?.win)
      assert(validFleet(s))
    }
    assert.equal(s.network.plan, null)
    return b
  }
  for (const to of [1, 5]) {
    // Both destinations are suggested by the workshop before its first build.
    assert.equal(project(s, 0, 2).reason, 'visit')
    assert.equal(serviceStop(s, 0), to)
    const n = s.network
    ride(shortestPaths(n.lines, n.at, n.bridges)[to])
  }
  const coins = s.coins
  for (const site of [1, 2]) assert(buildWorks(s, workOrder(s, 0, site)))
  assert.equal(s.coins, coins - 320)
  assert(commission(s, 0))
  const last = ride(bridgePath(s, 0))
  assert.equal(last.leg.line, 52)
  assert.equal(last.freighter.crates, 3)
  assert.equal(last.freighter.perfect, 0)
  assert.equal(s.network.express, 1)
  assert.equal(s.network.legs, 4)
  assert.equal(s.draws, 0)
  assert(duels >= 1)
})
test('a multi-building quote enforces visits, hub dependencies, cost, stale clicks and exact receipts', () => {
  const s = clone(baseline)
  assert.equal(stops(s, 0), 3)
  assert(!workOrder(s, 0, 3))
  assert.equal(project(s, 0, 2).reason, 'hub')
  assert(lightHub(s, 0))
  const quote = workOrder(s, 0, 3)
  assert.deepEqual(quote.level, [2, 1, 1])
  assert.equal(quote.cost, 480 + 120 + 200)
  const before = clone(s)
  assert(!buildWorks(s, { ...quote, cost: 1 }))
  const fake = clone(quote)
  fake.rows[1].k = 2
  assert(!buildWorks(s, fake))
  assert.deepEqual(s, before)
  const poor = clone(s)
  poor.coins = quote.cost - 1
  assert(!buildWorks(poor, quote))
  assert.deepEqual(poor.works, s.works)
  assert(buildWorks(s, workOrder(s, 0, 1)))
  assert(!buildWorks(s, quote))
  const left = workOrder(s, 0, 3)
  assert.equal(left.cost, 680)
  assert(buildWorks(s, left))
  assert(!buildWorks(s, left))
  assert.equal(s.coins, before.coins - 800)
  assert(!workOrder(s, 0, 3))
  assert(commission(s, 0))
  assert(!commission(s, 0))
  assert(validFleet(s))
})
test('missing terminal suggestions and bridge itineraries leave the current train untouched', () => {
  const s = clone(baseline)
  assert(setItinerary(s, [1, 0, 2], false, true))
  const orig = clone(s.network.plan)
  restoreYard(s, 0)
  assert.deepEqual(bridgePath(s, 0), [1, 5])
  assert.equal(serviceStop(s, 0, true), undefined)
  const next = serviceStop(s, 1, true)
  assert(bridgePlan(s, 1).missing.includes(next))
  assert.deepEqual(s.network.plan, orig)
  assert(validFleet(s))
  const all = beforeBridge(now, 4, true)
  for (const i of expressRoutes.keys()) {
    const path = bridgePath(all, i)
    assert.equal(path[0], all.network.at)
    assert(validPath(all.network.lines, path, all.network.bridges))
    assert.deepEqual(
      path.slice(-2).sort((a, b) => a - b),
      expressRoutes[i].slice(0, 2),
    )
  }
})
test('all 15 buildings reach their third level at eight stamps with no currency beyond coins', () => {
  const s = beforeBridge(now, 4, true)
  const n = s.network
  s.pilot.on = true
  s.coins = 100000
  for (let i = 0; i < 5; i++) {
    while (stops(s, i) < 8) {
      const path = shortestPaths(n.lines, n.at, n.bridges)[serviceStop(s, i)]
      assert(setItinerary(s, path, false, true))
      while (n.plan) arrive(s)
    }
    assert.equal(serviceStop(s, i), undefined)
    const cash = s.coins
    const t2 = workOrder(s, i, 3)
    assert.deepEqual(t2.level, [2, 2, 2])
    assert(buildWorks(s, t2))
    assert(buildWorks(s, workOrder(s, i, 3)))
    assert(!workOrder(s, i, 3))
    assert.equal(cash - s.coins, 8560)
    assert.deepEqual(s.works.yards[i].level, [3, 3, 3])
    assert(validFleet(s))
  }
  assert.deepEqual(summary(s), { coins: 0, alloy: 0, perHour: 4290, perSix: 16.5 })
  workShift(s, shiftLength * 10)
  assert.deepEqual(collectWorks(s), { coins: 51480, alloy: 33 })
  assert(validFleet(s))
})
test('the yard ledger preserves sub-unit fractions, caps at twelve hours and shares the existing clock guard', () => {
  const s = unlocked()
  const a = clone(s)
  accrue(s, now + 20001)
  assert.equal(available(s.works.yards[0]).coins, 2)
  assert.deepEqual(collectWorks(s), { coins: 2, alloy: 0 })
  assert(!collectWorks(s))
  assert(validFleet(s))
  const at = now + 4 * hour
  for (const t of [now - 2, now + 21000, at, at - 10000, at]) accrue(s, t)
  accrue(a, at)
  const parts = collectWorks(s)
  assert.deepEqual(parts, { coins: 1438, alloy: 1 })
  assert.deepEqual(collectWorks(a), { coins: 1440, alloy: 1 })
  assert.deepEqual(s.works, a.works)
  const split = clone(s)
  for (let i = 1; i <= 24; i++) accrue(split, at + hour * i)
  accrue(s, at + 24 * hour)
  assert.deepEqual(s.works, split.works)
  assert.equal(s.works.yards[0].elapsed, shiftLength)
  assert.equal(s.bank, split.bank)
  const oldBank = s.bank
  assert.deepEqual(collectWorks(s), { coins: 4320, alloy: 3 })
  assert.equal(s.bank, oldBank)
  accrue(s, s.lastAt + hour)
  const works = clone(s.works)
  collect(s)
  assert.deepEqual(s.works, works)
  assert(validFleet(s))
})
test('moving the crew applies to future production only and preserves inactive or overflow wallets', () => {
  const s = beforeBridge(now, 1, true)
  workShift(s, 2 * hour)
  assert(setPriority(s, 1))
  workShift(s, 2 * hour)
  assert.equal(summary(s).perHour, 600)
  for (const y of s.works.yards.slice(0, 2)) assert.deepEqual(available(y), { coins: 1200, alloy: 0 })
  assert.deepEqual(s.works.yards[2], worksDefaults().yards[2])
  const loaded = clone(s)
  loaded.coins = Number.MAX_SAFE_INTEGER
  assert(!collectWorks(loaded))
  assert.deepEqual(loaded.works, s.works)
  workShift(s, 2 * hour)
  const old = clone(s)
  s.freight.alloy = Number.MAX_SAFE_INTEGER
  assert(!collectWorks(s))
  assert.equal(s.coins, old.coins)
  assert.deepEqual(s.works, old.works)
  assert(validFleet(old))
})
test('old profiles migrate exactly once, including active routes, without allowing fields smuggled from newer versions', () => {
  const s = clone(baseline)
  assert(setItinerary(s, [1, 0, 5], true, true, true))
  const file = JSON.parse(archiveFleet(s)),
    old = file.run.data
  old.format = 13
  delete old.bell
  delete old.infinity
  delete old.tide
  delete old.works
  for (const k of ['bridges', 'express', 'redExpress']) delete old.network[k]
  const copy = clone(old)
  const slot = new FleetSlot(null)
  const read = slot.parse(JSON.stringify(file))
  assert.equal(read.sourceFormat, 13)
  assert(read.migrated)
  assert.deepEqual(read.value.run.data, s)
  assert.equal(migrateFleet(s), s)
  assert.deepEqual(migrateFleet(old), s)
  assert.deepEqual(old, copy)
  old.works = worksDefaults()
  assert.equal(slot.parse(JSON.stringify(file)).problem, 'bad')
  delete old.works
  old.network.bridges = 0
  assert.equal(slot.parse(JSON.stringify(file)).problem, 'bad')
  delete old.network.bridges
  old.format = 20
  assert.equal(slot.parse(JSON.stringify(file)).problem, 'newer')
})
test('reject impossible station levels, unbuilt bridges, disabled production and fabricated unclaimed stock', () => {
  const s = unlocked()
  const failures = [
    (w) => (w.extra = true),
    (w) => w.yards.push(w.yards[0]),
    (w) => w.yards.pop(),
    (w) => (w.priority = -1),
    (w) => (w.priority = 4),
    (w) => (w.priority = 0.1),
    (w, y) => (y.level = [1, 1, 0]),
    (w, y) => (y.level = [2, 2, 2]),
    (w, y) => (y.level = [1, 2, 1]),
    (w, y) => (y.level = [1, 1, 1, 0]),
    (w, y) => (y.elapsed = shiftLength + 1),
    (w, y) => (y.elapsed = -1),
    (w, y) => (y.coins = coinUnit),
    (w, y) => (y.alloy = alloyUnit),
    (w) => (w.yards[2].coins = 1),
    (w) => (w.yards[4].level[0] = 1),
  ]
  for (const fail of failures) {
    const t = clone(s)
    fail(t.works, t.works.yards[0])
    assert(!validFleet(t), String(fail))
  }
  assert(validFleet(s))
})
test('each regional aid applies at departure, once, and never to a free practice run', () => {
  const s = beforeBridge(now, 4, true)
  for (const [i, [a, b]] of expressRoutes.entries()) {
    const train = clone(s)
    train.network.at = a
    assert(setItinerary(train, [a, b], false, true))
    const preview = clone(train)
    preview.works = worksDefaults()
    const base = new Expedition(preview),
      live = new Expedition(train)
    assert.equal(live.aid.realm, i)
    assert.equal(live.aid.value, supportValues[i][1] / 100)
    train.works.yards[i].level[0] = 2
    live.refit()
    assert.equal(live.aid.level, 1)
    const eq = (a, b) => assert(Math.abs(a - b) < 1e-6, String([a, b]))
    if (i === 0) eq(live.shield - base.shield, 0.06 * base.kit.hp)
    if (i === 1 || i === 3) {
      for (const kind of ['pulse', 'burst']) {
        const damage = (x) => x.hurt({ hp: 1e4, kind: 'bug', id: 7 }, 50, kind)
        eq(damage(live), damage(base) * (i === 1 ? 1.03 : kind === 'pulse' ? 1.06 : 1))
      }
    }
    if (i === 2) {
      for (const x of [base, live]) {
        for (let z = 0; !x.enemies.length && z < 200; z++) x.tick(1 / 60)
        assert(x.use('pulse'))
      }
      eq(live.cool.pulse, base.cool.pulse * 0.96)
    }
    if (i === 4) eq(live.force({}, 100), base.force({}, 100) * 0.97)
  }
  assert.equal(departureAid(s, null), null)
  assert.equal(new Expedition(s).aid, null)
})
test('three incoming hits, press timing, cash limits and duplicate guards remain deterministic across frame rates', () => {
  const make = () => ({
    freighter: startFreighter({ line: 52 }),
    ride: {},
    s: { line: { auto: false }, pilot: { on: false } },
    time: 0,
    notify() {},
  })
  assert.equal(startFreighter({ line: 51 }), null)
  for (const fps of [12, 24, 30, 60, 120]) {
    for (const speed of [1, 2]) {
      const b = make()
      while (b.time < 36) {
        b.time += speed / fps
        stepFreighter(b)
        const state = guardStatus(b)
        if (state?.precise) {
          assert(guardTrain(b))
          assert(!guardTrain(b))
        }
      }
      assert.equal(freightBonus(b.freighter), 45)
      assert(!guardStatus(b))
      assert(!guardTrain(b))
    }
  }
  const b = make()
  b.time = impactTimes[0] - pinpoint - 0.08
  assert(guardTrain(b))
  b.waiting = true
  b.time = impactTimes[0]
  stepFreighter(b)
  assert.equal(b.freighter.index, 0)
  b.waiting = false
  stepFreighter(b)
  b.time = impactTimes[1]
  assert(!guardTrain(b))
  stepFreighter(b)
  b.time = impactTimes[2] - 0.1
  assert(guardTrain(b))
  b.time += 5
  for (let k = 0; k < 4; k++) stepFreighter(b)
  assert.equal(freightBonus(b.freighter), 25)
  assert.equal(b.freighter.crates, 2)
  for (const [crates, perfect] of [
    [4, 5],
    [0, 1],
    [2, -1],
    [1, 0.5],
    [Infinity, 3],
  ]) {
    assert.equal(freightBonus({ ...b.freighter, crates, perfect }), 0)
  }
  for (const engage of [
    (b) => (b.s.line.auto = true),
    (b) => (b.s.pilot.on = true),
    (b) => (b.preview = true),
    (b) => (b.ride.call = {}),
    (b) => (b.ride.incoming = {}),
    (b) => (b.siege = { e: { hp: 30 } }),
    (b) => (b.ambush = { active: true }),
  ]) {
    const busy = make()
    engage(busy)
    busy.time = 37
    stepFreighter(busy)
    assert.equal(freightBonus(busy.freighter), 30, String(engage))
  }
})
test('only a completed express leg gives escort coins, paid once, additive with mail and route risk', () => {
  for (const risk of [true, false]) {
    for (const mail of [true, false]) {
      for (const path of [
        [1, 5],
        [1, 0],
      ]) {
        const s = unlocked()
        assert(setItinerary(s, path, risk, true))
        s.network.plan.pick = 0
        const f = { index: 3, crates: 3, perfect: 3 }
        const leg = currentLeg(s)
        const result = settleLeg(s, leg, 1, 1000, mail, f)
        const expected = (risk ? 1050 : 680) + (mail ? 250 : 0) + (path[1] === 5 ? 450 : 0)
        assert.equal(result.row.bonus, expected)
        assert.equal(!!result.escort, path[1] === 5)
        assert(!settleLeg(s, leg, 1, 1000, mail, f))
      }
    }
  }
})
test('online auto, projected patrol and one offline dispatch settle the same express crossing and stock once', () => {
  const s = crossing()
  s.pilot.on = true
  s.pilot.team = false
  const copy = clone(s)
  const preview = rehearsal(s)
  assert.equal(freightBonus(preview.freighter), 30)
  assert.deepEqual(copy, s)
  const live = arrive(copy)
  assert.equal(live.result.arrival.escort.extra, 30)
  const end = s.lastAt + dutyInterval
  assert.equal(catchUp(s, end).report.wins, 1)
  assert.equal(s.network.express, 1)
  assert.equal(s.network.log[0].bonus, copy.network.log[0].bonus)
  assert.equal(s.coins, copy.coins)
  assert.equal(s.works.yards[0].elapsed, dutyInterval)
  assert.equal(summary(s).coins, 30)
  const after = clone(s)
  assert(!catchUp(s, end).report)
  assert.deepEqual(s, after)
  assert(validFleet(s))
})
test('five high-risk round trips earn all fifteen seals, shared between tasks and the pass book', () => {
  const s = beforeBridge(now, 4, true)
  const n = s.network
  const forged = clone(s)
  forged.claimed.push('silverPass')
  assert(!validFleet(forged))
  assert(goalState(s, railHonours[0]).ready)
  assert(!goalState(s, railHonours[2]).ready)
  s.pilot.on = true
  for (const i of [4, 3, 2, 1, 0]) {
    const path = bridgePath(s, i)
    if (path.length > 2) {
      assert(setItinerary(s, path.slice(0, -1), false, true))
      while (n.plan) arrive(s)
    }
    const legs = path.slice(-2)
    for (const risk of [false, true]) {
      assert(setItinerary(s, risk ? legs.slice().reverse() : legs, risk, true))
      const b = arrive(s)
      assert.equal(b.result.arrival.escort.extra, 30)
      assert.equal(b.leg.line, 52 + i)
      assert.equal(b.leg.risk, risk)
    }
  }
  assert.equal(n.express, 31)
  assert.equal(n.redExpress, 31)
  for (const g of railHonours) {
    assert(goalState(s, g).ready)
    const was = clone(s)
    assert(takeGoal(s, g.id))
    for (const [k, v] of Object.entries(g.reward)) assert.equal(s[k], was[k] + v)
    assert(!takeGoal(s, g.id))
    assert(validFleet(s))
    assert(new FleetSlot(null).parse(archiveFleet(s)).value)
  }
})
