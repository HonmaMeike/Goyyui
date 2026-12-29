import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { newFleet, travel, capacity, goals, goalState, takeGoal, upgrade } from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { barrier } from '../src/fleetRoutes.js'
import { trial } from '../src/fleetFormations.js'
import { afterBattle, rehearsal, catchUp, recommend } from '../src/fleetPilot.js'
import { dutyInterval } from '../src/fleetOrders.js'
import { FleetSlot, migrateFleet, validFleet } from '../src/fleetSave.js'
import {
  cancelItinerary,
  setItinerary,
  networkDefaults,
  pathsBetween,
  lineId,
  tracks,
  stations,
  entryAt,
  drawSeed,
  clockAt,
  clockText,
  night,
  forecastLeg,
  validPath,
  visited,
} from '../src/railNetwork.js'
import {
  settleLeg,
  canRespond,
  frontierPower,
  frontierRegen,
  frontierSpeed,
  frontierDamage,
  weatherAt,
  ambushWon,
} from '../src/roadEvents.js'
import { arrive, ready } from './network-fixture.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { expanded } from './catalog-fixture.mjs'
const stamp = 1735689600000
const sleeping = () => {
  const s = newFleet(stamp)
  travel(s, 1)
  return s
}
function until(b, cond) {
  for (let i = 0; i < 60 * (b.limit + 1) && !cond(); i++) b.tick(1 / 60)
  assert(cond())
}
function ring(s, to, risk = false) {
  assert(setItinerary(s, [s.network.at, to], risk, false))
  const b = new Expedition(s)
  until(b, () => b.waiting)
  assert(validFleet(s))
  return b
}
function resume(s) {
  const copy = new FleetSlot(null).parse(archiveFleet(s))
  assert(!copy.problem && !copy.migrated)
  return copy.value.run.data
}

test('0.8.0 production archive preserves hunt record, AP path, magazine, gacha, order and wallet through a second export', () => {
  const text = readFileSync('tests/fixtures/rail-fleet-0.8.0.json', 'utf8')
  const old = JSON.parse(text).run.data
  assert.equal(old.format, 7)
  const slot = new FleetSlot(null)
  const { value, migrated, sourceFormat } = slot.parse(text)
  assert(migrated && sourceFormat === 7)
  const s = value.run.data
  assert.equal(s.format, 17)
  assert.deepEqual(s, expanded(old))
  assert(s.hunt.records[0].wins && !Object.keys(s.hunt.rigs).length)
  assert.deepEqual(s.network, networkDefaults(old.lastAt))
  assert.equal(migrateFleet(s), s)
  assert.deepEqual(resume(s), s)
  assert(!validFleet(migrateFleet({ ...old, network: s.network })))
  const future = JSON.parse(archiveFleet(s))
  future.run.data.format = 18
  assert.equal(slot.parse(JSON.stringify(future)).problem, 'newer')
})

test('determinism across processes, connected layouts and open path choices for every station pair', () => {
  const run = () => execFileSync(process.execPath, ['scripts/route-check.mjs'], { encoding: 'utf8' })
  const result = run()
  assert.equal(result, run())
  assert.equal(JSON.parse(result).sha256, '431cdac7ffb16b96a036e6c2db9ea07576dd521addcc6de29eae465887f8b18e')
  const n = networkDefaults(stamp)
  assert.deepEqual(
    Array.from({ length: 6 }, (_, i) => drawSeed(n.seed, i, 4, 0)),
    [1728201390, 774596194, 1167219215, 1962997168, 1237637176, 3371212262],
  )
  assert.deepEqual(pathsBetween(0, 0, 7)[0], [0, 5, 7])
  assert.deepEqual(pathsBetween(0, 1, 2)[0], [1, 0, 2])
  assert.deepEqual(pathsBetween(3, 1, 2)[0], [1, 2])
  assert(!validPath(0, [0, 1, 2]))
  assert(validPath(3, [0, 1, 2]))
  for (const path of [null, [], [1], [1, 2, 1], [0, 1, 0], [0, 7], [0, 1.3], [0, -1], [0, '1'], [2, 4]]) {
    assert(!setItinerary(sleeping(), path, false, false))
  }
  assert(!setItinerary(sleeping(), [0, 1], false, false, true))
  assert(!setItinerary(sleeping(), [0, 1], 0, true))
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => clockText(clockAt(n))),
    ['05:00', '08:00', '11:00', '14:00', '17:00', '20:00', '23:00', '02:00', '05:00'],
  )
  assert(night(clockAt(6, 10)))
  assert.equal(clockText(clockAt(6, 12)), '01:00')
  assert.equal(clockAt(2, 180), 14)
})
test('manual radio freezes the battle, survives a restart and grants an escort exactly once at the destination', () => {
  const s = sleeping(),
    b = ring(s, 1)
  assert.equal(b.leg.event, 0)
  assert.equal(b.region, 'wind')
  assert.equal(s.network.plan.pick, -1)
  const snapshot = JSON.stringify([s, b.enemies, b.hp, b.time, b.cool])
  for (let i = 0; i < 60; i++) b.tick(1)
  assert(!b.use('pulse') && !b.target(b.enemies[0]?.id) && !b.jump(1, false))
  assert.equal(snapshot, JSON.stringify([s, b.enemies, b.hp, b.time, b.cool]))
  assert(!b.choose(2) && !b.choose(10) && !b.choose(-1) && !b.choose('1'))
  const copy = resume(s)
  const r = new Expedition(copy)
  until(r, () => r.waiting)
  const old = copy.stars,
    oldCount = r.wave.length
  assert(r.choose(1))
  assert(!r.choose(1))
  assert.equal(r.wave.length, oldCount + 3)
  assert.equal(copy.stars, old)
  const reload = resume(copy)
  const win = arrive(reload)
  assert.equal(win.wave.length, r.wave.length)
  assert.equal(win.result.arrival.loot.stars, 8)
  assert.equal(reload.stars, old + win.result.reward.stars + 8)
  assert.equal(reload.network.saved, 1)
  assert.equal(reload.network.at, 1)
  assert.equal(reload.network.lines, 1)
  assert.equal(visited(reload), 2)
  assert.deepEqual(entryAt(reload.network, 0).sky, 'rain')
  assert(s.network.at === 0 && copy.network.at === 0)
  const frozen = structuredClone(reload)
  assert.equal(settleLeg(reload, win.leg, 1, 500), null)
  win.finish(true)
  assert.deepEqual(reload, frozen)
})
test('merchant requires explicit funds, rejects duplicates, and replay cannot buy or collect a second time', () => {
  const s = sleeping()
  assert(setItinerary(s, [0, 1], false, true))
  arrive(s)
  while (forecastLeg(s.network, 1, 0, false).event !== 1) s.network.seed++
  const b = ring(s, 0)
  const held = s.coins
  s.coins = 159
  assert(!canRespond(s, b.leg, 1) && !b.choose(1))
  assert(!b.choose(2) && b.waiting)
  s.coins = held
  assert(b.choose(2))
  assert.equal(s.coins, held - 200)
  assert.equal(s.freight.alloy, 5)
  assert(!b.choose(1) && !b.choose(2))
  const before = structuredClone(s)
  rehearsal(s)
  recommend(s)
  trial(s, 1)
  assert.deepEqual(s, before)
  const reloaded = resume(s)
  const cleared = arrive(reloaded)
  assert.equal(reloaded.freight.alloy, 5)
  assert.equal(reloaded.coins, s.coins + cleared.result.reward.coins + cleared.result.arrival.loot.coins)
  assert(!cleared.result.arrival.row.opened && !cleared.result.arrival.row.first)
  assert.equal(reloaded.network.log[0].pick, 2)
})
test('bridge consumes a single kit and grants freight only after survival, no route overwrite', () => {
  const s = sleeping()
  const b = ring(s, 3)
  assert.equal(b.leg.event, 4)
  assert(!b.choose(1))
  s.freight.repair = 1
  assert(b.choose(1))
  assert.equal(s.freight.repair, 0)
  assert.equal(s.freight.fuel, 0)
  assert(!setItinerary(s, [0, 5], false, true))
  const copy = resume(s)
  arrive(copy)
  assert.equal(copy.freight.fuel, 1)
  assert.equal(copy.freight.alloy, 3)
  assert.equal(copy.freight.repair, 0)
  b.hp = 0
  b.tick(1 / 60)
  assert.equal(s.network.plan, null)
  assert.equal(s.network.at, 0)
  assert.equal(s.network.legs, 0)
  assert.equal(s.freight.fuel, 0)
  assert.equal(s.freight.alloy, 0)
  assert(validFleet(s))
})
test('all station boons, snow, dust, lightning, rain and mist follow the real battle clock', () => {
  const s = sleeping(),
    b = ring(s, 2)
  assert.equal(b.leg.event, 2)
  assert.equal(weatherAt(b.leg, 2.9), 'clear')
  assert.equal(weatherAt(b.leg, 19), 'clear')
  const target = { id: 228, kind: 'bug', z: 8.1 }
  assert.equal(frontierPower(b, target, 'burst', false), 1.12 * 0.75)
  b.focus = 228
  assert.equal(frontierPower(b, target, 'burst', false), 1.12)
  b.focus = -1
  b.kit.values.radar = 0.1
  assert.equal(frontierPower(b, target, 'burst', false), 1.12)
  assert(b.choose(0))
  assert.equal(frontierSpeed(b), 1.25)
  const rain = ring(sleeping(), 1)
  assert.equal(frontierPower(rain, target, 'arc', false), 1.35)
  assert.equal(frontierPower(rain, target, 'gauss', false), 1.35)
  assert.equal(frontierSpeed(rain), 1.12)
  assert(rain.choose(0))
  assert.equal(rain.shield, rain.kit.hp * 0.12)
  const snow = ring(sleeping(), 3)
  assert.equal(frontierSpeed(snow), 0.9)
  assert(snow.choose(0))
  assert.equal(frontierDamage(snow), 0.85)
  assert(snow.use('pulse'))
  assert.equal(snow.cool.pulse, snow.kit.pulseCd * 0.8)
  const storm = ring(sleeping(), 5)
  assert(storm.choose(1))
  assert(storm.use('pulse'))
  assert.equal(frontierPower(storm, target, 'pulse', false), 1.4 * 1.5 * 1.8)
  assert(storm.cool.pulse > 0)
  until(storm, () => storm.time >= 12)
  assert.equal(storm.cool.pulse, 0)
  assert(storm.charged)
  const lab = ready(stamp)
  while (
    forecastLeg(lab.network, 5, 4, false).event !== 3 ||
    forecastLeg(lab.network, 5, 4, false).sky !== 'mist'
  )
    lab.network.seed++
  const fog = ring(lab, 4)
  assert(fog.choose(0))
  assert.equal(frontierRegen(fog), fog.kit.hp * (0.006 + 0.012))
  fog.hp -= 10
  assert(fog.use('repair'))
  assert.equal(fog.cool.repair, 12)
  const home = sleeping()
  assert(setItinerary(home, [0, 1], false, true))
  arrive(home)
  assert(setItinerary(home, [1, 0], false, true))
  const central = new Expedition(home)
  assert.equal(central.shield, central.kit.hp * 0.12)
  assert.equal(frontierDamage(ring(ready(stamp), 6, true)), 1.2 * 0.85)
})

test('a hidden engine is guarded until both wings fall. Smart use of the storm recovers the first train', () => {
  function battle(tactical) {
    const s = ready(stamp)
    const b = ring(s, 7, true)
    assert.equal(b.leg.event, 7)
    assert(b.choose(1))
    until(b, () => b.enemies.some((e) => e.warden))
    const eye = b.enemies.find((e) => e.warden)
    assert.equal(barrier(b, eye), 0.8)
    assert.equal(b.enemies.filter((e) => e.wing).length, 2)
    if (tactical) {
      until(b, () => b.time >= 6.15)
      assert(b.use('pulse'))
      assert(!eye.mark && eye.wait >= 3)
      assert(b.mainRound)
      until(b, () => !b.mainRound)
      assert.equal(barrier(b, eye), 0)
      until(b, () => b.time >= 12)
      assert.equal(b.cool.pulse, 0)
      assert(b.use('pulse'))
      b.use('repair')
    }
    until(b, () => !!b.result)
    assert.equal(b.result.win, tactical)
    assert.deepEqual(resume(s), s)
    if (tactical) {
      assert.equal(eye.phase, 2)
      assert.equal(s.network.guards, 1)
      assert.equal(s.network.signals & 128, 128)
      assert.equal(b.result.arrival.loot.stars, 18)
      assert.equal(s.network.at, 7)
      assert(takeGoal(s, 'eclipse'))
      assert(!takeGoal(s, 'eclipse'))
    } else {
      assert.equal(s.network.at, 5)
      assert.equal(s.network.guards, 0)
      assert.equal(s.network.plan, null)
    }
  }
  battle(false)
  battle(true)
})
test('ambush only pays its distinct bonus on a won duel followed by arrival', () => {
  for (const won of [false, true]) {
    const s = ready(stamp)
    const b = ring(s, 6, true)
    assert(!ambushWon(b))
    assert(b.choose(1))
    if (won) {
      assert(ambushWon(b))
      assert(!ambushWon(b))
    }
    assert.equal(s.network.victories, 0)
    const copy = resume(s)
    const end = arrive(copy)
    assert.equal(end.result.arrival.loot.medals || 0, won ? 2 : 0)
    assert.equal(copy.network.victories, +won)
    assert.equal(copy.network.log[0].pick, won ? 2 : 1)
  }
})
test('offline duty equals the running round trip including weather, awards, terminal and exactly-once bookkeeping', () => {
  const online = ready(stamp)
  assert(upgrade(online, 'engine'))
  online.pilot.on = true
  online.pilot.team = false
  const path = [5, 0, 1]
  assert(setItinerary(online, path, false, true, true))
  const offline = resume(online),
    keys = ['stage', 'wins', 'best', 'kills', 'stars', 'coins', 'medals', 'tickets', 'network', 'freight']
  for (let i = 0; i < 16; i++) {
    const b = arrive(online)
    assert.equal(b.leg.pick, 0)
    afterBattle(b, false)
    const duty = catchUp(offline, offline.lastAt + dutyInterval)
    assert.equal(duty.report.wins, 1)
    assert.equal(duty.report.losses, 0)
    assert.equal(online.network.at, [0, 1, 0, 5][i % 4])
    for (const k of keys) assert.deepEqual(online[k], offline[k], k)
    assert.deepEqual(online.pilot.stats, offline.pilot.stats)
    assert(validFleet(offline))
  }
  assert.deepEqual(path, [5, 0, 1])
  assert.equal(offline.network.log.length, 8)
  const copy = resume(offline)
  const gap = catchUp(copy, copy.lastAt + 2 * capacity)
  assert.equal(gap.report.wins, 144)
  assert.equal(copy.network.legs, 161)
  assert(validFleet(copy))
  const before = structuredClone(copy)
  assert.equal(catchUp(copy, copy.lastAt).report, null)
  assert.deepEqual(copy, before)
  assert(cancelItinerary(copy))
  assert(!cancelItinerary(copy))
  assert(setItinerary(copy, [5, 0, 1], false, true))
  assert.equal(catchUp(copy, copy.lastAt + 4 * dutyInterval).report.wins, 4)
  assert.equal(copy.network.at, 1)
  assert.equal(copy.network.plan, null)
  assert.equal(copy.network.legs, 163)
  assert(validFleet(copy))
})
test('manual radio, manual response and even the lead-in never run forward or spend on offline duty', () => {
  const s = sleeping()
  s.pilot.on = true
  s.pilot.priority = 'even'
  s.pilot.reserve = 0
  assert(setItinerary(s, [0, 5, 7], true, false))
  const b = new Expedition(s)
  for (const state of ['before', 'waiting', 'resolved']) {
    if (state === 'waiting') until(b, () => b.waiting)
    if (state === 'resolved') assert(b.choose(0))
    const copy = resume(s),
      before = structuredClone(copy)
    assert.equal(catchUp(copy, copy.lastAt + capacity).report, null)
    assert(copy.bank > 0)
    for (const k of ['network', 'stage', 'wins', 'coins', 'freight', 'pilot', 'cars', 'lab'])
      assert.deepEqual(copy[k], before[k])
  }
})
test('walk all 52 rails in a live sequence with unique exploration rewards and bounded history', () => {
  const s = ready(stamp)
  s.pilot.on = true
  const startTickets = s.tickets
  let first = 0,
    opened = 0
  for (const [a, b] of tracks) {
    for (const stop of [a, b]) {
      const here = s.network.at
      if (here === stop) continue
      const path = pathsBetween(s.network.lines, here, stop)[0]
      assert(setItinerary(s, path, false, true))
      while (s.network.plan) {
        const { row, loot, mail } = arrive(s).result.arrival
        first += Number(row.first)
        opened += Number(row.opened)
        assert.equal(loot.tickets || 0, +row.first)
        assert.equal(loot.alloy || 0, +row.opened)
        assert.equal(row.bonus, Math.floor(50 * (0.68 + (mail ? 0.25 : 0))))
        assert.equal(entryAt(s.network, 0).line, lineId(row.from, row.to))
        assert.deepEqual(resume(s), s)
      }
    }
  }
  assert.equal(first, stations.length - 2)
  assert.equal(opened, tracks.length - 1)
  assert.equal(s.network.lines, 2 ** tracks.length - 1)
  assert.equal(s.tickets, startTickets + stations.length - 2)
  assert(
    goalState(
      s,
      goals.find((g) => g.id === 'traverse'),
    ).ready,
  )
  assert(takeGoal(s, 'siding'))
  assert(!takeGoal(s, 'siding'))
  assert(validFleet(s))
})
test('invalid plans, disconnected track history, forged radio states and extra fields fail closed', () => {
  const s = ready(stamp)
  assert(setItinerary(s, [5, 0, 1], false, true, true))
  for (const change of [
    (n) => (n.seed = -1),
    (n) => (n.danger = n.lines),
    (n) => (n.seed = 2 ** 32),
    (n) => (n.at = 2),
    (n) => (n.at = null),
    (n) => (n.lines |= 1 << 12),
    (n) => (n.lines |= 1 << 4),
    (n) => (n.signals = 0),
    (n) => (n.saved = 1),
    (n) => (n.guards = 1),
    (n) => (n.victories = 1),
    (n) => (n.legs = 0),
    (n) => (n.plan.index = 2),
    (n) => (n.plan.crew = false),
    (n) => (n.plan.risk = 0),
    (n) => (n.plan.path = [5, 6, 7]),
    (n) => (n.plan.path = [5, 0, 5]),
    (n) => (n.plan.pick = 1),
    (n) => (n.plan.pick = -1),
    (n) => (n.plan.pick = -3),
    (n) => (n.plan.loop = 'true'),
    (n) => (n.plan.cheat = true),
    (n) => (n.log[0].crew = 1),
    (n) => (n.log[0].to = '<img>'),
    (n) => (n.log[0].stage = 0),
    (n) => (n.log[0].pick = 4),
    (n) => (n.log[0].first = false),
    (n) => (n.log[0].opened = false),
    (n) => (n.log[0].bonus = NaN),
    (n) => (n.log[0].bonus = Infinity),
    (n) => n.log.push(n.log[0]),
    (n) => (n.log = {}),
    (n) => (n.plan = []),
    (n) => (n.log[0].from = 6),
    (n) => (n.log[0].type = 'free'),
    (n) => (n.future = 1),
  ]) {
    const copy = structuredClone(s)
    change(copy.network)
    assert(!validFleet(copy), String(change))
  }
  const malformed = JSON.parse(archiveFleet(s))
  malformed.run.data.network.plan.path[0] = '<script>'
  assert.equal(new FleetSlot(null).parse(JSON.stringify(malformed)).problem, 'bad')
})
