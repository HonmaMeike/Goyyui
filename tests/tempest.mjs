import { switchCar } from '../src/loadout.js'
import { legacyOf } from './catalog-fixture.mjs'
import { watchTrain, trialTrain } from './relic-fixture.mjs'
import { compareRelics, trialModes } from '../src/cataclysm/trial.js'
import { partCost } from '../src/fleetGear.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, stats, accrue, hour, sendTrip, travel } from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { currentLeg } from '../src/railNetwork.js'
import { beginLine, chapterAt } from '../src/line.js'
import { crossing, journeyWave, leaderTitle, updateOrder, onApproach } from '../src/lineBattle.js'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import {
  keepPlan,
  linkPlan,
  applyLinks,
  applyPlan,
  previewPlan,
  comparePlans,
  reorder,
} from '../src/fleetFormations.js'
import { rehearsal, catchUp, provision } from '../src/fleetPilot.js'
import { archiveFleet } from './journey-fixture.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import { selectGiant, stormDefaults, settleStorm, equipRelic } from '../src/cataclysm/records.js'
import { giants, awakenings, relics, artifact } from '../src/cataclysm/catalog.js'
import { sidestep, aimAt, warning, perfectWindow, siegeInfo, hitGiant } from '../src/cataclysm/siege.js'
import {
  gainCharge,
  driveInfo,
  stepDrive,
  timeCrystal,
  extraRate,
  pulseBonus,
  turboShot,
} from '../src/cataclysm/overdrive.js'
import { activeLinks, routes } from '../src/cataclysm/links.js'
import { toggleStep, readyCount, collectReady } from '../src/cataclysm/duty.js'

import { depthLife, depthForce, forecast, openingStrike } from '../src/cataclysm/abyss.js'
import { fieldAdvice } from '../src/cataclysm/briefing.js'

const day = Date.parse('2026-12-21T12:00:00Z')
const fresh = () => newFleet(day)
const restored = (s) => {
  assert(validFleet(s))
  const next = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  assert.deepEqual(next, s)
  return next
}
function run(b, end = () => b.result, act = () => {}) {
  for (let f = 0; f < 60 * 100 && !b.result && !end(); f++) {
    if (b.waiting) b.choose(0)
    if (b.ride?.incoming) crossing(b, 1, true)
    act(b)
    b.tick(1 / 60)
  }
  assert(end(), 'blocked at ' + b.time + 's, result ' + b.result?.win)
  return b
}
function road(s) {
  beginLine(s)
  return new Expedition(s)
}
function reach(s, index) {
  for (let i = 0; chapterAt(s) !== index && i < 5; i++) assert(run(road(s)).result.win)
  assert.equal(chapterAt(s), index)
  return s
}
function unlocked(id = 0) {
  const s = fresh()
  for (let i = 0; i < id; i++) {
    s.tempest.wins[i] = 1
    s.tempest.seen |= 1 << i
  }
  assert(selectGiant(s, id))
  return s
}

test('1.2 safety: decode exactly once, preserve pending journals, reject invalid additions', () => {
  const s = unlocked()
  run(road(s))
  const legacy = legacyOf(s)
  legacy.format = 11
  delete legacy.tempest
  const copy = structuredClone(legacy)
  const live = migrateFleet(legacy)
  assert.deepEqual(legacy, copy)
  assert.deepEqual(live, { ...s, format: 19, tempest: stormDefaults() })
  assert.equal(migrateFleet(live), live)
  restored(live)
  for (const invalid of [
    { quarry: 1 },
    { quarry: '0' },
    { quarry: 6 },
    { auto: -1 },
    { target: 3 },
    { seen: 64 },
    { wins: [1, 0, 0, 0, 0, 0] },
    { order: ['star', 'star'] },
    { order: ['money'] },
    { heads: [2, 0, 0, 0] },
    { scar: 2 },
    { artifacts: 64 },
    { lock: true },
    { socket: 1 },
    { dry: 3 },
    { fx: { ...s.tempest.fx, shake: 1 } },
    { report: { ...s.tempest.report, kills: -1 } },
    { unknown: 1 },
  ])
    assert(!validFleet({ ...live, tempest: { ...live.tempest, ...invalid } }), JSON.stringify(invalid))
  assert(!validFleet(migrateFleet({ ...legacy, tempest: undefined })))
  assert(!selectGiant(live, 5))
  assert(!selectGiant(live, '2'))
})
for (const part of [0, 1])
  test('five-leg siege: sever node ' + part + ', reload actual archive, no replayed loot', () => {
    let s = unlocked()
    s.speed = part + 1
    assert(!currentLeg(s))
    reach(s, 2)
    const b = road(s)
    const leader = journeyWave(s, [])
    assert.equal(leaderTitle(leader, 'rust'), giants[0].name)
    assert(!aimAt(b, 1))
    run(b, () => !!b.siege)
    assert(aimAt(b, part))
    assert(!aimAt(b, 2))
    const prior = structuredClone(s)
    rehearsal(s)
    comparePlans(s, b.stage, b.leg)
    assert.deepEqual(s, prior)
    run(b, () => b.siege.fleeing)
    assert.equal(s.tempest.scar, 0, 'written only at arrival')
    const aborted = restored(s)
    assert.equal(aborted.tempest.seen, 0)
    run(b)
    assert(b.result.win)
    assert.equal(s.tempest.scar, 1 << part)
    assert(b.result.arrival.story.storm.surprise)
    assert.equal(s.tempest.artifacts, 0)
    s = restored(s)
    const ambush = run(road(s))
    assert(ambush.result.win)
    assert.equal(ambush.drive.dodges, 1)
    assert.equal(ambush.drive.linked, 1)
    s = restored(s)
    const final = road(s)
    run(final, () => !!final.siege)
    assert.equal(siegeInfo(final).inherited, 1 << part)
    assert(!aimAt(final, part))
    assert.equal(final.siege.parts[part].hp, 0)
    assert.notEqual(final.siege.attack, part)
    assert.equal(final.siege.e.hp, Math.round(final.siege.e.max * 0.8))
    const retry = restored(s)
    const failed = road(retry)
    run(failed, () => !!failed.siege)
    failed.finish(false)
    assert.equal(retry.tempest.scar, 1 << part)
    assert.equal(retry.tempest.wins[0], 0)
    assert.equal(retry.tempest.artifacts, 0)
    restored(retry)
    run(final)
    assert(final.result.win)
    assert.equal(s.tempest.wins[0], 1)
    assert.equal(s.tempest.scar, 0)
    assert.equal(s.tempest.quarry, -1)
    assert.equal(artifact(s), 'chain')
    const after = restored(s)
    final.finish(true)
    assert.deepEqual(after, s)
    assert(selectGiant(s, 1))
  })
for (const def of giants)
  test(def.name + ' has its own attack cycle, telegraphs, counters and a vulnerable core', () => {
    const id = giants.indexOf(def),
      s = unlocked(id)
    assert(selectGiant(s, -1))
    reach(s, 4)
    assert(selectGiant(s, id))
    s.line.auto = false
    const kinds = new Set()
    beginLine(s)
    const b = new Expedition(s, (k, v) => {
      if (k === 'cataclysm' && v.id === id) kinds.add(v.i)
    })
    run(b, () => !!b.siege)
    const { e } = b.siege
    assert.equal(e.giant, id)
    // Hold fire and observe all three timings without hitting an HP gate.
    b.shield = 1e6
    b.kit.turrets = []
    b.mainRound = null
    b.inFlight = []
    if (id === 2) {
      run(b, () => !!b.siege.dive)
      const positions = []
      run(
        b,
        () => !b.siege.dive,
        () => positions.push(e.y),
      )
      assert(positions[0] > 3 && positions.at(-1) > 3)
      assert(Math.min(...positions) > 1 && Math.min(...positions) < 1.6)
      for (let i = 1; i < positions.length; i++) assert(Math.abs(positions[i] - positions[i - 1]) < 0.18)
    }
    run(b, () => kinds.size === 3)
    assert.equal(siegeInfo(b).id, id)
    if (id === 3) assert(b.wave.filter((w) => w.kind === 'fly').length >= 2)
    if (id === 4) assert(b.siege.session >= 3)
    run(b, () => !!warning(b))
    assert(sidestep(b))
    assert.equal(b.siege.dodge, 1)
    assert(!sidestep(b))
    run(b, () => !warning(b))
    run(b, () => warning(b) && e.wait <= perfectWindow(b))
    assert(sidestep(b))
    assert.equal(b.siege.dodge, 2)
    assert.equal(b.drive.dodges, 1)
    run(b, () => !warning(b))
    run(b, () => !!warning(b))
    assert(b.use('pulse'))
    assert.equal(b.drive.interrupts, 1)
    assert(b.siege.stun > 0)
    assert(!warning(b))
    assert(aimAt(b, 2))
    b.hurt(e, e.max * 4, 'pulse')
    if (id === 5) {
      assert.equal(b.siege.phase, 2)
      assert(e.hp > 0)
      b.hurt(e, e.max * 10, 'pulse')
    }
    assert(e.hp <= 0)
  })
test('offline conductor resolves the same encounters and never writes during a rehearsal', () => {
  const s = unlocked()
  s.line.active = true
  s.tempest.loop = true
  s.pilot.on = true
  s.pilot.priority = 'even'
  const before = restored(s)
  rehearsal(s)
  assert.deepEqual(s, before)
  const { report } = catchUp(s, s.lastAt + 5 * 300000)
  assert.equal(report.wins, 5)
  assert.equal(s.tempest.report.giants, 1)
  assert.equal(s.tempest.report.relics, 1)
  assert.equal(s.tempest.quarry, 1)
  assert.equal(s.tempest.wins[0], 1)
  const copy = restored(s)
  catchUp(s, s.lastAt)
  assert.deepEqual(s, copy)
})
test('third dry salvage guaranteed, prioritizes unowned artifacts, lock survives reload', () => {
  const s = unlocked()
  s.tempest.loop = true
  const win = (seed) => settleStorm(s, { id: s.tempest.quarry, scar: 0, chapter: 4 }, seed)
  assert(win(99).loot.equipped)
  assert.equal(win(99).loot, null)
  assert.equal(win(99).loot, null)
  assert(win(99).loot)
  for (let i = 0; i < 4; i++) assert(!win(0).loot.duplicate)
  assert.equal(s.tempest.artifacts, 63)
  assert(win(0).loot.duplicate)
  assert(equipRelic(s, 5))
  s.tempest.lock = true
  assert(!equipRelic(s, -1))
  assert.equal(s.tempest.socket, 5)
  assert.equal(compareRelics(s, 'normal').next().value, null)
  restored(s)
})

test('all eight awakenings carry separate power, timing and side effects, once per gauge', () => {
  const damage = []
  for (const k of awakenings.keys()) {
    const s = fresh()
    s.arena.engines[k] = 1
    s.arena.owned.head = k
    const events = []
    const b = new Expedition(s, (key, v) => {
      if (key === 'overload') events.push(v.index)
    })
    const e = b.enemies[0]
    e.hp = e.max = 1e7
    b.hp *= 0.42
    assert(!b.use('awaken'))
    gainCharge(b, 150)
    assert.equal(driveInfo(b).charge, 100)
    b.waiting = true
    assert(!b.use('awaken'))
    b.waiting = false
    assert(b.use('awaken'))
    assert(!b.use('awaken'))
    assert.equal(driveInfo(b).cast, awakenings[k][0])
    for (let i = 0; i < 180; i++) stepDrive(b, 1 / 60)
    assert.equal(events.length, [1, 1, 5, 2, 1, 10, 1, 3][k])
    assert(b.dealt > 0)
    damage.push(b.dealt)
    if (k === 0) assert(extraRate(b) > 1)
    if (k === 1) assert(b.shield && b.drive.mirror)
    if (k === 2) assert(e.exposed > 0)
    if (k === 3) assert(!e.glacier && e.slow > 0)
    if (k === 4) assert(e.embers[0].time > 2)
    if (k === 6) assert(b.hp / b.kit.hp > 0.7)
    assert.equal(driveInfo(b).ultimates, 1)
    assert(!b.use('awaken'))
  }
  assert.equal(new Set(damage).size, 8)
})
test('independent artifact slot: autoload, repeat pulse, single rescue, vortex, time crystal and targeting', () => {
  for (const i of relics.keys()) {
    const s = fresh()
    assert(!equipRelic(s, i))
    s.tempest.artifacts |= 1 << i
    assert(equipRelic(s, i))
    const events = []
    const b = new Expedition(s, (k) => events.push(k))
    const e = b.enemies[0]
    assert.equal(artifact(s), relics[i][2])
    if (i === 0 || i === 3) {
      for (let j = 0; j < 24; j++) turboShot(b, b.kit.turrets[0], e)
      if (!i) assert.equal(extraRate(b), 1.25)
      else assert(events.includes('vortex'))
    }
    if (i === 1) {
      assert.equal(pulseBonus(b, e), 1)
      assert.equal(pulseBonus(b, e), 1.18)
      assert.equal(pulseBonus(b, { id: 987 }), 1)
    }
    if (i === 2) {
      b.suffer(e, 1e6)
      assert.equal(b.hp, b.kit.hp * 0.3)
      b.suffer(e, 1e6)
      assert.equal(b.hp, 0)
    }
    if (i === 4) {
      b.cool = { pulse: 5, repair: 1 }
      timeCrystal(b)
      assert.deepEqual(b.cool, { pulse: 1, repair: 0 })
    }
    if (i === 5) {
      b.enemies.push({ ...e, id: 555, kind: 'queen', age: 2, z: -9 })
      b.tick(1 / 60)
      assert.equal([...b.cannons.values()][0].last, 555)
    }
  }
})
test('recommended consists preserve mounted gear, remember heads, and turn links off across broken cars', () => {
  const s = huntTrain(15, 0)
  assert(switchCar(s, 'hauler', 'sky') && switchCar(s, 'cargo', 'carrier'))
  s.arena.engines[1] = s.arena.engines[2] = 1
  s.arena.grants = s.arena.played = s.arena.serial = 2
  const cars = s.cars.map((c) => c.id)
  const before = structuredClone(s)
  for (const i of routes.keys()) {
    const plan = linkPlan(s, i)
    assert.deepEqual(plan.cars.map((c) => c.id).sort(), [...cars].sort())
    assert.equal(plan.cars[0].id, 'engine')
    assert.equal(plan.links.length, 4)
    assert.deepEqual(s, before)
  }
  assert(keepPlan(s, 0))
  assert(applyLinks(s, 2))
  assert.equal(s.arena.owned.head, 1)
  assert(stats(s).links.repair)
  assert(!stats(s, new Set(['medic'])).links.repair)
  assert(keepPlan(s, 2))
  const linked = restored(s)
  assert(applyPlan(linked, 0))
  assert.equal(linked.arena.owned.head, 0)
  assert.deepEqual(linked.cars, before.cars)
  assert(applyPlan(linked, -1))
  assert.equal(linked.arena.owned.head, 1)
  assert.deepEqual(linked.cars, s.cars)
  assert(!previewPlan(linked, 2).changed)
  const old = stats(s).perMin
  assert(reorder(s, 'hauler', 'medic'))
  assert(!activeLinks(s.cars).some((x) => x.key === 'freight'))
  assert(stats(s).perMin < old)
  restored(s)
})
test('custom purchase list is opt-in, honors coin floor, and never draws on its own', () => {
  const s = fresh()
  s.pilot.on = true
  s.pilot.reserve = 5000
  s.gear.gun.parts.burst = partCost(1)
  const money = s.coins
  assert(!provision(s))
  assert(toggleStep(s, 'engine'))
  assert(!provision(s))
  assert(toggleStep(s, 'star'))
  const buy = provision(s)
  assert.equal(buy.id, 'burst')
  assert.equal(s.coins, money)
  assert.equal(s.gear.gun.draws, 0)
  assert.equal(s.gear.gun.parts.burst, 0)
  assert(!toggleStep(s, 'not-a-policy'))
})
test('collect-all only redeems ready deliveries and free gifts, no haste or double award', () => {
  const s = fresh()
  const id = s.copies.findIndex(
    (n, i) => n && !s.cars.some((c) => c.work === i || c.mounts.some((m) => m.op === i)),
  )
  if (id >= 0) assert(sendTrip(s, 0, id))
  assert(readyCount(s, {}, day) > 0)
  const slots = s.trips.length
  const receipt = collectReady(s, {}, day)
  assert(receipt.rows.includes('每日补给'))
  assert.equal(s.trips.length, slots)
  assert.equal(s.orders, 0)
  assert.equal(s.draws, 0)
  assert.equal(readyCount(s, {}, day), 0)
  assert(!collectReady(s, {}, day))
  accrue(s, s.lastAt + hour * 12)
  assert(collectReady(s, {}, day).rows.includes('巡航收益'))
  assert(!s.trips.length)
  restored(s)
})

test('route choices carry forward, the first encounter always requires a real part break', () => {
  const squad = unlocked()
  run(road(squad))
  const branch = (side) => {
    const s = structuredClone(squad)
    const setup = road(s)
    assert(updateOrder(setup, side))
    assert(!updateOrder(setup, 3 - side))
    run(setup)
    assert.equal(s.line.forks[0], side)
    const b = road(restored(s))
    run(b, () => !!b.siege)
    const g = b.siege,
      e = g.e
    assert.equal(hitGiant(b, 999, 'pulse'), 0)
    assert.equal(b.use('pulse'), false)
    g.intro = 0
    const start = g.parts[0].hp
    hitGiant(b, 10, 'burst')
    return { b, e, g, delta: start - g.parts[0].hp }
  }
  const shelter = branch(1),
    breaker = branch(2)
  assert(Math.abs(breaker.delta - shelter.delta * 1.2) < 1e-6)
  assert(shelter.b.shield >= shelter.b.kit.hp * 0.2)
  const { g, b, e } = breaker
  e.hp = 0.46
  const live = hitGiant(b, 0.65, 'burst')
  assert.equal(live, 0)
  assert(!g.fleeing)
  g.parts[g.aim].hp = 0.2
  assert.equal(hitGiant(b, 10, 'burst'), e.hp)
  assert(g.fleeing)
})
test('the rescue, route and fourth-leg evasive window never ask for input together', () => {
  for (const speed of [1, 2]) {
    const s = unlocked()
    s.speed = speed
    reach(s, 3)
    s.line.auto = false
    const b = road(s)
    let warningAt = 0,
      blocked = false
    run(
      b,
      () => b.result,
      () => {
        const r = b.ride
        if (r.call || r.incoming || b.time < r.safeUntil) assert(!warning(b))
        if (!b.ambush || b.ambush.active) {
          assert(onApproach(b))
          blocked = true
        }
        if (warning(b) && !warningAt) {
          warningAt = b.time
          assert(warningAt >= Math.max(r.safeUntil, 9.6))
          assert(!r.incoming && !r.call)
        }
        if (b.hp < b.kit.hp * 0.59) b.use('repair')
        if (b.time > 3) b.use('pulse')
        b.use('awaken')
        if (warning(b) && warning(b).e.wait < 0.42 && !warning(b).dodge) assert(sidestep(b))
      },
    )
    assert(blocked && warningAt)
    assert(b.result.win)
    assert.equal(b.drive.dodges, 1)
    assert(!b.ambush.active)
    restored(s)
  }
})

test('abyss is voluntary, never offered on a first encounter or a preview, and a defeat keeps rank', () => {
  const s = unlocked()
  reach(s, 4)
  const first = road(s)
  assert(!updateOrder(first, 'abyss'))
  run(first)
  assert(first.result.win)
  // Revisit a cleared difficulty while hunting the same giant. Auto
  // advancement would put this unmodified starter into higher tiers.
  assert(travel(s, 1))
  assert(selectGiant(s, 0))
  reach(s, 4)
  const again = road(restored(s))
  assert(updateOrder(again, 'beacon'))
  assert(!updateOrder(again, 'abyss'))
  const trial = road(s)
  trial.preview = true
  assert(!updateOrder(trial, 'abyss'))
  trial.preview = false
  assert(updateOrder(trial, 'abyss'))
  assert(!updateOrder(trial, 'abyss'))
  assert(!updateOrder(trial, 'beacon'))
  assert.equal(trial.ride.depth, 1)
  assert(!s.line.beacon)
  run(trial, () => !!trial.siege)
  trial.finish(false)
  assert.equal(s.tempest.depth[0], 0)
  assert.equal(s.tempest.wins[0], 1)
  assert.equal(road(restored(s)).ride.depth, 0)
  const invalid = structuredClone(s)
  invalid.tempest.depth[0] = 1
  assert(!validFleet(invalid))
})
test('a high-power train must still break two seals on each of the six abyss rematches', () => {
  for (const [id, def] of giants.entries()) {
    const s = unlocked(id)
    assert(selectGiant(s, -1))
    reach(s, 4)
    assert(selectGiant(s, id))
    const t = s.tempest
    t.seen |= 1 << id
    t.wins[id] = 4
    t.depth[id] = 3
    t.scar = 1
    s.line.auto = false
    const b = road(s)
    assert(updateOrder(b, 'abyss'))
    b.shield = 100000
    run(b, () => !!b.siege && b.siege.intro <= 0)
    const g = b.siege,
      e = g.e
    assert.equal(g.depth, 4)
    assert(aimAt(b, 2))
    for (const seal of [2, 1]) {
      // Test a worst case burst of many hits on the same tick.
      for (let i = 0; i < 100; i++) b.hurt(e, e.max * 5, 'awaken')
      assert(g.locked, def.name)
      assert.equal(g.plates, seal)
      assert(Math.abs(e.hp - (e.max * seal) / 3) < 1e-6, [def.name, seal, e.hp, e.max].join(' '))
      run(b, () => warning(b))
      assert(g.e.mark)
      if (seal === 2) {
        assert(b.use('pulse'))
      } else {
        run(b, () => g.e.wait <= 0.59)
        assert(sidestep(b))
        assert.equal(g.dodge, 2)
        run(b, () => !g.locked)
      }
      assert(!g.locked && g.stun > 0)
      assert.equal(g.plates, seal - 1)
    }
    b.hurt(e, e.max * 10, 'awaken')
    // The train still has to reach the station after defeating the giant.
    run(b, () => b.voyage.hunt <= b.time)
    assert(!b.result && !siegeInfo(b).active)
    assert.equal(t.depth[id], 3)
    assert.equal(t.wins[id], 4)
    run(b)
    assert(b.result.win)
    assert.equal(b.voyage.progress, 1)
    const row = b.result.arrival
    assert.equal(row.story.storm.depth, 4)
    assert(row.loot.stars >= 26 && row.loot.alloy >= 10)
    assert.equal(t.depth[id], 4)
    assert.equal(t.wins[id], 5)
    restored(s)
  }
})

test('depth pressure is opt-in, keeps early layers stable and makes late hull grow faster than attack', () => {
  assert.equal(depthLife(0), 1)
  assert.equal(depthForce(0), 1)
  for (const layer of [1, 2, 3]) {
    assert.equal(depthLife(layer), 1.46 + Math.log2(layer) * 0.31)
    assert.equal(depthForce(layer), 1.21 + Math.log2(layer) * 0.17)
    assert.equal(openingStrike(layer), 0)
  }
  let prev = 3
  for (const layer of [4, 5, 6, 12, 16, 32, 64, 128, 256, 512, 1024, 1e6, Number.MAX_SAFE_INTEGER]) {
    assert(Number.isFinite(depthLife(layer)) && Number.isFinite(depthForce(layer)))
    assert(depthForce(layer) > depthForce(prev))
    assert(depthLife(layer) / depthLife(prev) > depthForce(layer) / depthForce(prev))
    prev = layer
  }
})

test('the deep-layer forecast matches the next live strike and skips a gun lost two stops ago', () => {
  const base = unlocked()
  assert(selectGiant(base, -1))
  reach(base, 4)
  for (const [id, def] of giants.entries()) {
    for (const [layer, first] of [
      [4, 1],
      [5, 2],
      [6, 0],
      [8, 2],
    ]) {
      for (const scar of [0, 1, 2]) {
        const s = structuredClone(base)
        const t = s.tempest
        for (let i = 0; i < id; i++) t.wins[i] = 1
        t.seen = (1 << (id + 1)) - 1
        t.wins[id] = layer
        t.depth[id] = layer - 1
        assert(selectGiant(s, id))
        t.scar = scar
        const b = road(restored(s))
        const wanted = first < 2 && scar === 1 << first ? first + 1 : first
        assert.equal(forecast(def, layer, scar), def.skills[wanted])
        assert(updateOrder(b, 'abyss'))
        assert(fieldAdvice(b).includes('首招「' + def.skills[wanted] + '」'))
        run(b, () => !!b.siege)
        assert.equal(b.siege.attack, wanted)
        assert.equal(b.siege.inherited, scar)
      }
    }
  }
})

function trialReport(s, mode) {
  const snapshot = structuredClone(s)
  const progress = []
  const trials = compareRelics(s, mode)
  let step = trials.next()
  while (!step.done) {
    if (step.value) progress.push(step.value)
    step = trials.next()
  }
  assert.deepEqual(s, snapshot)
  if (step.value) {
    const total = step.value.rows.length
    assert.deepEqual(
      progress,
      step.value.rows.map((_, i) => ({ done: i + 1, total })),
    )
  } else assert.deepEqual(progress, [])
  return step.value
}

test('component trials use this train and route, not the last loss, without committing a result', () => {
  const s = trialTrain()
  assert.equal(s.tempest.quarry, 2)
  assert.deepEqual(trialModes(s), ['normal', 'beacon', 'abyss'])
  const normal = trialReport(s, 'normal')
  assert.equal(normal.current, 0)
  assert.equal(normal.best, 3)
  const deep = trialReport(s, 'abyss')
  assert.equal(deep.best, 4)
  const beacon = trialReport(s, 'beacon')
  assert.equal(beacon.best, 2)
  for (const report of [normal, beacon, deep]) {
    assert.deepEqual(
      report.rows.map((row) => row.index),
      [0, 1, 2, 3, 4, 5],
    )
    const selected = report.rows[report.best]
    assert(selected.win && selected.remaining > report.rows[report.current].remaining)
  }
  const withoutHistory = structuredClone(s)
  withoutHistory.pilot.loss = null
  assert.deepEqual(trialReport(withoutHistory, 'normal'), normal)
  s.line.beacon = true
  assert.deepEqual(trialModes(s), ['beacon'])
  assert.equal(trialReport(s, 'normal'), null)
  assert.equal(trialReport(s, 'abyss'), null)
  assert(trialReport(s, 'beacon'))
  s.line.beacon = false
  assert(selectGiant(s, -1))
  assert.deepEqual(trialModes(s), ['normal', 'beacon'])
  assert.equal(trialReport(s, 'abyss'), null)
  restored(s)
})

test('an unviable rematch gives no recommendation and leaves the player free to choose', () => {
  const s = watchTrain(198)
  assert.equal(s.stage, 19)
  assert.equal(trialReport(s, 'normal').best, null)
  assert(travel(s, 15))
  const normal = trialReport(s, 'normal')
  assert.equal(normal.best, 4)
  assert.deepEqual(
    normal.rows.filter((row) => row.win).map((row) => row.index),
    [4],
  )
  const r = trialReport(s, 'abyss')
  assert.equal(r.best, null)
  assert.equal(r.rows.length, 6)
  assert(r.rows.every((row) => !row.win && row.remaining === 0))
  assert(equipRelic(s, 5))
  restored(s)
})

test('trials respect a lock and missing components, include an empty baseline and cancel mid-run', () => {
  const s = fresh()
  assert.equal(trialReport(s, 'normal'), null)
  s.tempest.artifacts = 9
  assert.deepEqual(trialModes(s), ['normal'])
  assert.equal(trialReport(s, 'abyss'), null)
  assert.equal(trialReport(s, 'beacon'), null)
  const old = structuredClone(s)
  const work = compareRelics(s, 'normal')
  assert.equal(work.next().done, false)
  work.return()
  assert.deepEqual(s, old)
  const report = trialReport(s, 'normal')
  assert.deepEqual(
    report.rows.map((r) => r.index),
    [-1, 0, 3],
  )
  assert(equipRelic(s, 3))
  const repeat = trialReport(s, 'normal')
  assert.deepEqual(repeat.rows, report.rows.slice(1))
  s.tempest.lock = true
  assert.equal(trialReport(s, 'normal'), null)
  s.tempest.lock = false
  const other = structuredClone(s)
  other.line.duel = { state: 'active' }
  assert.deepEqual(trialModes(other), [])
  other.line.duel.state = 'trail'
  assert.equal(trialReport(other, 'normal'), null)
  restored(s)
})
