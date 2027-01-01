import { expanded } from './catalog-fixture.mjs'
import { freightDefaults } from '../src/fleetSupply.js'
import { gearDefaults } from '../src/fleetGear.js'
import { progressDefaults } from '../src/fleetProgress.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  newFleet,
  accrue,
  hour,
  capacity,
  collect,
  assign,
  install,
  posts,
  clearStage,
  sendTrip,
  travel,
  carPrice,
  slotPrice,
} from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { layout, keepPlan, previewPlan, applyPlan } from '../src/fleetFormations.js'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import { newOrders, dutyInterval, totals, requiredBalance } from '../src/fleetOrders.js'
import {
  catchUp,
  autoTeam,
  assist,
  rehearsal,
  recommend,
  provision,
  afterBattle,
  dispatch,
  nextPurchase,
} from '../src/fleetPilot.js'
import { firstCircuit, archiveFleet } from './journey-fixture.mjs'

const stamp = Date.parse('2026-12-22T01:00:00Z')
const raw = readFileSync(new URL('./fixtures/rail-fleet-0.5.json', import.meta.url), 'utf8')
function active(stage = 1) {
  const s = newFleet(stamp)
  s.pilot.on = true
  while (s.stage < stage) clearStage(s)
  return s
}
function run(s, allow = true) {
  const b = new Expedition(s)
  while (!b.result && b.time <= b.limit + 1) {
    assist(b)
    b.tick(1 / 60)
  }
  assert(b.result)
  afterBattle(b, allow)
  assert(validFleet(s))
  return b
}

test('0.5 file migrates exactly once and preserves every saved preset, visit and bookmark', () => {
  const slot = new FleetSlot(null)
  const old = JSON.parse(raw).run.data
  assert.equal(old.format, 2)
  assert(old.plans.some(Boolean) && old.visits.some(Boolean) && old.bookmarks.some(Boolean))
  const result = slot.parse(raw)
  assert.equal(result.sourceFormat, 2)
  assert(result.migrated)
  const s = result.value.run.data
  assert.deepEqual(s, {
    ...expanded(old),
    pilot: newOrders(),
    engineering: progressDefaults(),
    freight: freightDefaults(),
    gear: gearDefaults(),
  })
  assert.equal(migrateFleet(s), s)
  assert(!migrateFleet(old).pilot.on)
  assert.equal(slot.parse(archiveFleet(s)).migrated, false)
  assert(!validFleet(migrateFleet({ ...old, pilot: newOrders() })))
  assert(!validFleet(migrateFleet({ ...old, format: 3 })))
})

test('defaults and inactive orders never alter a battle, formation, trip or wallet', () => {
  const s = newFleet(stamp)
  Object.assign(s.pilot, { priority: 'gun', jobs: 3 })
  const base = structuredClone(s)
  assert.equal(autoTeam(s), -1)
  assert.equal(dispatch(s), false)
  assert.equal(provision(s), null)
  const b = new Expedition(s)
  b.hp *= 0.2
  assist(b)
  assert.deepEqual(b.cool, { pulse: 0, repair: 0 })
  catchUp(s, stamp + capacity)
  accrue(base, stamp + capacity)
  assert.deepEqual(s, base)
  s.pilot.on = true
  s.pilot.offline = false
  assert.equal(catchUp(s, s.lastAt + capacity).report, null)
  assert.deepEqual(s.pilot.stats, totals())
  assert.deepEqual(s.trips, [])
  assert.equal(run(s, false).result.win, true)
  assert.equal(s.pilot.stats.upgrades, 0)
})

test('emergency repairs respect threshold, manual activations and normal cooldown', () => {
  const s = active()
  const b = new Expedition(s)
  b.hp = b.kit.hp * 0.61
  assist(b)
  assert.equal(s.pilot.stats.repairs, 0)
  b.hp = b.kit.hp * 0.6
  assist(b)
  assert.equal(b.cool.repair, 16)
  assert.equal(s.pilot.stats.repairs, 1)
  b.hp = 15
  assist(b)
  assert.equal(b.hp, 15)
  b.cool.repair = 0
  s.pilot.repair = 0
  assist(b)
  assert.equal(b.hp, 15)
  assert(b.use('repair'))
  s.pilot.repair = 75
  assist(b)
  assert.equal(s.pilot.stats.repairs, 1)
})

test('pulse is held for a boss warning, clears the charge, and never bypasses cooldown', () => {
  const s = active(5)
  const b = new Expedition(s)
  while (!b.enemies.some((e) => e.kind === 'queen') && b.time < 5) b.tick(1 / 60)
  const boss = b.enemies.find((e) => e.kind === 'queen')
  assert(boss)
  assist(b)
  assert.equal(s.pilot.stats.pulses, 0)
  boss.mark = true
  boss.wait = 0.25
  s.pilot.pulse = false
  assist(b)
  assert(boss.mark)
  s.pilot.pulse = true
  assist(b)
  assert.equal(boss.mark, false)
  assert(boss.wait >= 3)
  assert.equal(b.cool.pulse, b.kit.pulseCd)
  assist(b)
  assert.equal(s.pilot.stats.pulses, 1)
})

test('team decisions use complete battles, keep a winning team and support undo', () => {
  // A staffed gun can clear stage 3 with the stronger main cannon.
  const s = active(3)
  assert.equal(autoTeam(s), -1)
  assert(assign(s, 'guard', 0, null))
  keepPlan(s, 0)
  const original = structuredClone(s)
  assert(!rehearsal(s).win)
  const best = recommend(s)
  assert(best.index >= 0 && best.fight.win)
  assert.deepEqual(s, original)
  assert.equal(autoTeam(s), best.index)
  assert.deepEqual(s.previous, layout(original))
  assert.deepEqual(s.plans, original.plans)
  assert.equal(s.coins, original.coins)
  assert.equal(s.pilot.stats.swaps, 1)
  assert(rehearsal(s).win)
  assert.equal(autoTeam(s), -1)
  assert(applyPlan(s, -1))
  assert.deepEqual(s.cars, original.cars)
  assert(validFleet(s))
})

test('no formation switches into a missing blueprint, occupied expedition or losing result', () => {
  const s = active(3)
  for (const id of ['guard', 'cargo']) install(s, id, 0, null)
  for (const i of [0, 1, 2]) keepPlan(s, i)
  s.plans[0][1].mounts[0].gun = 'saw'
  assert(previewPlan(s, 0).locked.length)
  s.plans[1][1].mounts[0] = { gun: 'burst', op: 3, aim: 'close' }
  assert(sendTrip(s, 0, 3))
  assert.deepEqual(previewPlan(s, 1).pending, [3])
  const before = structuredClone(s)
  assert.equal(autoTeam(s), -1)
  assert.deepEqual(s, before)
  assert(validFleet(s))
})

test('percentage reserves round the minimum up and apply separately to every automatic purchase', () => {
  for (const share of ['10%', '25%', '50%', '75%']) {
    const s = active(),
      o = s.pilot
    o.reserve = share
    assert(travel(s, 1))
    assert(run(s).result.win)
    o.priority = 'engine'
    const price = carPrice(s.cars[0])
    const threshold = requiredBalance(share, price)
    assert(Math.ceil((threshold * parseInt(share)) / 100) + price <= threshold)
    s.coins = threshold - 1
    assert.equal(provision(s), null)
    s.coins++
    assert.equal(provision(s).price, price)
    assert.equal(s.coins, threshold - price)
    assert.equal(provision(s), null)
    assert(validFleet(s))
    const slot = new FleetSlot(null)
    assert(slot.persist(s))
    assert.equal(slot.parse(slot.serialize()).value.run.data.pilot.reserve, share)
    o.reserve = '101%'
    assert(!validFleet(s))
  }
})

test('upgrade policies use installed equipment, never buy a blueprint and respect exact reserves', () => {
  const s = active(),
    o = s.pilot
  assert(travel(s, 1))
  for (let i = 0; i < 6; i++) assert(run(s).result.win)
  const old = structuredClone(s)
  assert.equal(nextPurchase(s), null)
  assert.equal(provision(s), null)
  assert.deepEqual(old, s)
  o.priority = 'engine'
  const price = carPrice(s.cars[0])
  s.coins = price + o.reserve - 1
  assert.equal(provision(s), null)
  s.coins++
  assert.equal(provision(s).car, 'engine')
  assert.equal(s.coins, o.reserve)
  assert.equal(s.cars[0].lv, 2)
  s.coins = 5000
  o.priority = 'even'
  assert.equal(provision(s).slot, 0)
  o.priority = 'guard'
  assert.equal(provision(s).car, 'engine')
  assert.equal(s.cars[1].lv, 1)
  assert.equal(provision(s).car, 'guard')
  assert.equal(s.gear.levels.guard[0], 3)
  assert.equal(s.cars[1].mounts.length, 1)
  o.priority = 'gun'
  assert.equal(provision(s).car, 'engine')
  const n = nextPurchase(s)
  assert(posts(s).some((p) => p.gun && p.car === n.car && p.slot === n.slot))
  assert.equal(slotPrice(n.lv), n.price)
  assert.deepEqual(provision(s), n)
  assert.equal(s.gear.levels[n.car][n.slot], n.lv + 1)
  assert.deepEqual(s.lab, old.lab)
  assert.deepEqual(s.gear.car, old.gear.car)
  assert.deepEqual(s.gear.gun, old.gear.gun)
  assert.equal(o.stats.upgrades, 6)
  assert.equal(o.stats.spent, 5000 - s.coins + price)
  for (const key of ['stars', 'medals', 'tickets', 'orders']) assert.equal(s[key], old[key])
  assert.deepEqual(
    Object.keys(s.lab).filter((k) => !s.lab[k]),
    Object.keys(old.lab).filter((k) => !old.lab[k]),
  )
  assert(validFleet(s))
})

test('dispatch protects staff, visitors, saved plans and the last manual team', () => {
  const s = active()
  s.pilot.jobs = 3
  s.copies[2] = 1
  assert(assign(s, 'guard', 0, 3))
  s.guests[1] = 2
  s.guests[2] = 4
  keepPlan(s, 0)
  assert(assign(s, 'guard', 0, null))
  assert.equal(dispatch(s), false)
  s.previous = s.plans[0]
  s.plans[0] = null
  assert.equal(dispatch(s), false)
  s.previous = null
  s.guests[0] = 3
  assert.equal(dispatch(s), false)
  s.guests[0] = null
  assert(dispatch(s))
  assert.deepEqual(s.trips, [{ id: 3, route: 0, at: stamp }])
  assert.equal(dispatch(s), false)
  accrue(s, stamp + 60000)
  assert(dispatch(s))
  assert.deepEqual(s.mail, [3])
  assert.equal(s.pilot.stats.letters, 1)
  assert.equal(s.pilot.stats.returned, 1)
  assert.equal(s.trips[0].route, 3)
  s.pilot.jobs = 0
  accrue(s, s.lastAt + hour)
  assert.equal(dispatch(s), false)
  assert.equal(s.trips.length, 1)
  assert(validFleet(s))
})

test('retry returns to the frontier only after three patrol victories and manual travel cancels it', () => {
  const s = active(5)
  const b = run(s)
  assert(!b.result.win)
  assert.equal(s.pilot.loss.stage, 5)
  assert(s.pilot.loss.hits > 0 && s.pilot.loss.damage > 0)
  assert.equal(s.pilot.loss.defeated, b.defeated)
  assert.equal(s.stage, 4)
  assert(!s.auto)
  assert.equal(s.pilot.retryIn, 3)
  for (const n of [2, 1, 0]) {
    const patrol = run(s)
    assert(patrol.result.win)
    assert.equal(s.pilot.retryIn, n)
    assert.equal(s.auto, n === 0)
  }
  assert.equal(s.stage, 5)
  assert.equal(run(s).result.win, false)
  assert(travel(s, 3, false))
  assert.equal(s.pilot.retryIn, 0)
  assert(!s.auto)
  assert(validFleet(s))
  const other = active(5)
  other.pilot.on = false
  run(other)
  assert.equal(other.pilot.loss.stage, 5)
  assert.deepEqual(other.pilot.stats, totals())
})

test('offline accounting matches a sequence of live battles at each assignment and purchase', () => {
  const s = active(),
    t = stamp + hour * 3
  Object.assign(s.pilot, { priority: 'even', jobs: 3 })
  assert(dispatch(s))
  const clone = structuredClone(s)
  const { report } = catchUp(s, t)
  assert(report)
  assert.equal(report.wins + report.losses, 36)
  assert(report.returned > 0 && report.upgrades > 0)
  for (let i = 0; i < 36; i++) {
    accrue(clone, clone.lastAt + dutyInterval)
    dispatch(clone)
    autoTeam(clone)
    const { drive } = run(clone)
    for (const key of ['kills', 'bosses', 'dodges', 'ultimates']) clone.tempest.report[key] += drive[key]
  }
  assert.deepEqual(s, { ...clone, pilot: { ...clone.pilot, away: report } })
  assert.equal(s.coins, 1650 + report.coins - report.spent)
  assert.equal(s.stars, 60 + report.stars)
  assert.equal(s.tickets, 10 + report.tickets)
  const credit = s.coins
  const income = collect(s)
  assert(income.coins > 0)
  assert.equal(income.tickets, 3)
  assert.equal(s.coins, credit + income.coins)
  assert(!collect(s))
  assert(validFleet(s))
})

test('partial offline intervals carry across reloads, do not replay, and cannot mint time backwards', () => {
  let s = active()
  assert.equal(catchUp(s, stamp + 100000).report, null)
  assert.equal(s.pilot.carry, 100000)
  const pre = structuredClone(s)
  assert.equal(catchUp(s, stamp - 10000).report, null)
  assert.deepEqual(s, pre)
  s = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  const res = catchUp(s, stamp + 300001)
  assert.equal(res.report.wins, 1)
  assert.equal(s.pilot.carry, 1)
  const restored = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  assert.equal(catchUp(restored, stamp + 300001).report, null)
  assert.deepEqual(s, restored)
  assert.equal(catchUp(restored, stamp + 900001, false).report, null)
  assert.equal(restored.pilot.carry, 1)
  assert.equal(restored.wins, 1)
  assert.equal(restored.idleMs, 900001)
  assert.equal(catchUp(restored, stamp + 1200000).report.wins, 1)
  assert.equal(restored.pilot.carry, 0)
  assert.deepEqual(restored.pilot.away.from, 1)
  assert(validFleet(restored))
})

test('a 48-hour break settles 144 battles once, even with a full passive bank', () => {
  const s = active()
  s.pilot.priority = 'off'
  accrue(s, stamp + capacity)
  const bank = s.bank
  const back = s.lastAt + 4 * capacity
  const { gap, report } = catchUp(s, back)
  assert.equal(gap, 4 * capacity)
  assert.equal(s.lastAt, back)
  assert.equal(s.bank, bank)
  assert.equal(report.elapsed, capacity)
  assert.equal(report.wins + report.losses, 144)
  assert(report.losses > 0 && report.wins > 0)
  assert.equal(report.upgrades, 0)
  assert.equal(s.coins, 1650 + report.coins)
  assert.equal(catchUp(s, back).report, null)
  assert(validFleet(s))
})

test('offline simulation preserves the cost of each level, reports and patrol orders across segments', () => {
  const one = active()
  Object.assign(one.pilot, { priority: 'even', reserve: 1000, jobs: 2 })
  dispatch(one)
  const many = structuredClone(one)
  const end = stamp + capacity
  const { report } = catchUp(one, end)
  assert(report.upgrades > 0 && report.swaps > 0 && report.letters === 2)
  assert(one.coins >= 1000)
  assert(one.best > 5)
  assert.equal(report.wins + report.losses, 144)
  const combined = { ...many.tempest.report }
  for (let time = stamp + hour; time <= end; time += hour) {
    catchUp(many, time)
    for (const k of Object.keys(combined)) combined[k] += many.tempest.report[k]
  }
  many.tempest.report = combined
  assert.deepEqual(one, { ...many, pilot: { ...many.pilot, away: report } })
  const patrol = active(3)
  assert(travel(patrol, 1))
  const oldBest = patrol.best,
    oldStars = patrol.stars
  catchUp(patrol, stamp + hour)
  assert.equal(patrol.stage, 1)
  assert.equal(patrol.best, oldBest)
  assert.equal(patrol.stars, oldStars)
  assert.equal(patrol.pilot.stats.wins, 12)
  assert(validFleet(one) && validFleet(patrol))
})

test('a fully staffed late-game train keeps its manual assignments and unselected currencies', () => {
  const s = firstCircuit(stamp)
  Object.assign(s.pilot, { on: true, jobs: 3, priority: 'gun', reserve: 20000 })
  const slots = layout(s),
    gear = structuredClone(s.gear),
    lab = structuredClone(s.lab)
  const cost = s.coins
  const { report } = catchUp(s, stamp + 2 * hour)
  assert.equal(report.wins + report.losses, 24)
  assert(report.losses > 0 && report.wins > 0)
  assert.equal(report.upgrades, report.wins, 'one paid order per successful patrol only')
  assert.equal(report.swaps, 0)
  assert.deepEqual(layout(s), slots)
  assert.deepEqual(s.lab, lab)
  assert.deepEqual(s.gear.gun, gear.gun)
  assert.deepEqual(s.gear.car, gear.car)
  assert.notDeepEqual(s.gear.levels, gear.levels)
  assert.equal(
    Object.values(s.gear.levels)
      .flat()
      .reduce((n, v) => n + v - 1, 0),
    report.upgrades,
  )
  assert.equal(s.coins, cost + report.coins - report.spent)
  assert.equal(s.trips.length, 3)
  assert.equal(s.pilot.stats.letters, 0)
  assert(validFleet(s))
})

test('invalid automation data fails closed including unknown settings, malformed totals and future versions', () => {
  const s = active()
  catchUp(s, stamp + hour)
  assert(s.pilot.loss && s.pilot.away)
  const slot = new FleetSlot(null)
  const serialized = archiveFleet(s)
  for (const alter of [
    (o) => delete o.stats,
    (o) => (o.unused = true),
    (o) => (o.jobs = 4),
    (o) => (o.on = 'false'),
    (o) => (o.eco = 'off'),
    (o) => (o.priority = 'store'),
    (o) => (o.repair = 50),
    (o) => (o.reserve = -1),
    (o) => (o.carry = dutyInterval),
    (o) => (o.retryIn = 4),
    (o) => (o.stats.spent = -1),
    (o) => (o.stats.upgrades = o.stats.wins + 1),
    (o) => (o.used = 4),
    (o) => (o.away.elapsed = capacity + 1),
    (o) => (o.away.wins = 145),
    (o) => (o.away.to = 99999),
    (o) => (o.away.stars = 0.25),
    (o) => (o.loss.stage = 0),
    (o) => (o.loss.timeout = 0),
    (o) => (o.loss.count = 257),
    (o) => (o.loss.air = o.loss.damage + 1),
    (o) => (o.loss.defeated = o.loss.count + 1),
  ]) {
    const file = JSON.parse(serialized)
    alter(file.run.data.pilot)
    assert.equal(slot.parse(JSON.stringify(file)).problem, 'bad', String(alter))
  }
  const newer = JSON.parse(serialized)
  newer.run.data.format = s.format + 1
  assert.equal(slot.parse(JSON.stringify(newer)).problem, 'newer')
  assert.equal(slot.parse(serialized).value.run.data.pilot.away.wins, s.pilot.away.wins)
})
