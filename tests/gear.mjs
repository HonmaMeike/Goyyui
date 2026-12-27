import { expanded } from './catalog-fixture.mjs'
import { freightDefaults } from '../src/fleetSupply.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  newFleet,
  stats,
  install,
  upgrade,
  upgradeSlot,
  slotPrice,
  recruit,
  clearStage,
  takeGoal,
  travel,
  hour,
} from '../src/fleetState.js'
import {
  pools,
  gearOdds,
  gearTickets,
  gearDefaults,
  focusGear,
  supply,
  gearStars,
  promote,
  partCost,
  slotLevel,
  slotPower,
} from '../src/fleetGear.js'
import { keepPlan, applyPlan, quickFit, undoFit } from '../src/fleetFormations.js'
import { validFleet, FleetSlot, migrateFleet } from '../src/fleetSave.js'
import { storyKit } from '../src/storyTrain.js'
import { catchUp } from '../src/fleetPilot.js'
import { starBonus } from '../src/fleetCatalog.js'
import { rollCard, earnCopies, buildStars } from './gear-fixture.mjs'
const epoch = Date.UTC(2026, 11, 22)
const start = () => newFleet(epoch)
const fixture = (v) => readFileSync(new URL('./fixtures/rail-fleet-' + v + '.json', import.meta.url), 'utf8')
function roundTrip(s) {
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  const parsed = slot.parse(slot.serialize())
  assert(!parsed.migrated)
  assert.deepEqual(parsed.value.run.data, s)
  return parsed.value.run.data
}
for (const v of ['0.7.0', '0.7.1']) {
  test('preserve ' + v + ' roster, power, equipment, settings, plans and draw history on first open', () => {
    const raw = fixture(v)
    const source = JSON.parse(raw).run.data
    const saved = structuredClone(source)
    const { value, migrated, sourceFormat } = new FleetSlot(null).parse(raw)
    assert(migrated)
    assert.equal(sourceFormat, 4)
    const s = value.run.data
    assert.deepEqual(s, { ...expanded(source), freight: freightDefaults(), gear: gearDefaults() })
    assert.deepEqual(migrateFleet(s), s)
    assert.deepEqual(migrateFleet(source), s)
    assert.deepEqual(source, saved)
    const { turrets, hp, dps } = stats(s)
    if (v === '0.7.0') {
      assert.equal(s.cars[0].lv, 1)
      assert.equal(gearStars(s, 'car', 'guard'), 3)
      assert.equal(gearStars(s, 'gun', 'arc'), 2)
      assert.equal(gearTickets(s), 10)
      assert(!promote(s, 'car', 'guard'))
      assert(turrets.every((t) => t.gun === 'burst'))
    } else {
      assert.equal(turrets.length, 8)
      assert.equal(hp, 1815)
      assert(dps >= 5038)
      assert.equal(s.copies.filter(Boolean).length, 80)
      assert.equal(gearTickets(s), 121)
      assert.equal(s.draws, 770)
      assert.equal(gearOdds(s, 'car').rule, 'new')
      assert.equal(gearOdds(s, 'gun').rule, 'new')
    }
    roundTrip(s)
  })
}
test('slot level belongs to the physical seat, even if emptied, fitted, recalled or undone', () => {
  let s = start()
  s.wins = 600
  s.coins = 4e6
  assert(upgrade(s, 'engine', 11))
  rollCard(s, 'gun', 'saw')
  buildStars(s, 'car', 'guard', 2)
  assert(install(s, 'guard', 1, 'burst'))
  assert(keepPlan(s, 0))
  assert(upgradeSlot(s, 'guard', 0, 11))
  const hit = stats(s).turrets.find((t) => t.car === 'guard').hit
  assert(install(s, 'guard', 0, 'saw'))
  const inspect = () => {
    const t = stats(s).turrets.find((t) => t.car === 'guard')
    const story = storyKit(s).turrets.find((t) => t.car === 'guard')
    assert.equal(t.level, 12)
    assert.equal(story.level, 12)
    assert.equal(t.gun, story.gun)
    assert.equal(t.stars, s.lab[t.gun])
    assert.equal(slotLevel(s, 'guard', 1), 1)
    return t
  }
  assert.equal(inspect().gun, 'saw')
  assert.equal(inspect().person, 4)
  assert(applyPlan(s, 0))
  assert.equal(inspect().gun, 'burst')
  assert.equal(inspect().hit, hit)
  assert(install(s, 'guard', 0, null))
  assert.equal(slotLevel(s, 'guard', 0), 12)
  const change = quickFit(s, 'guard')
  assert(change)
  inspect()
  assert(undoFit(s, change))
  assert.equal(s.cars[1].mounts[0].gun, null)
  s = roundTrip(s)
  assert(install(s, 'guard', 0, 'burst'))
  assert.equal(inspect().level, 12)
  assert.equal(slotPower(12), 1.77)
})
test('unopened sockets, bad indices, huge orders, traction limits and shortages are atomic', () => {
  const s = start()
  const fails = (f) => {
    const snapshot = structuredClone(s)
    assert(!f())
    assert.deepEqual(s, snapshot)
  }
  for (const id of ['engine', 'guard', 'cargo', 'forge', 'unknown', 'constructor']) {
    for (const slot of [0, 1, -1, 4, 0.5, '0', null]) fails(() => upgradeSlot(s, id, slot))
  }
  assert(upgrade(s, 'engine', 2))
  assert(buildStars(s, 'car', 'guard', 2))
  for (const n of [0, -5, 1.1, '1', Number.MAX_SAFE_INTEGER, Infinity, 3])
    fails(() => upgradeSlot(s, 'guard', 1, n))
  s.coins = slotPrice(1, 2) - 1
  fails(() => upgradeSlot(s, 'guard', 1, 2))
  s.coins++
  assert(upgradeSlot(s, 'guard', 1, 2))
  assert.equal(s.coins, 0)
  assert.equal(slotLevel(s, 'guard', 1), 3)
  s.wins = 600
  s.coins = 1e7
  assert(upgrade(s, 'engine', 30))
  const before = structuredClone(s)
  assert(upgradeSlot(s, 'guard', 1, 30))
  for (let i = 0; i < 30; i++) assert(upgradeSlot(before, 'guard', 1))
  assert.deepEqual(s, before)
  roundTrip(s)
})
test('pulls are the only source of new gear, including the preferred gun of a new car', () => {
  const s = start()
  s.coins = 1e13
  const init = structuredClone(s)
  assert(!upgrade(s, 'guard'))
  assert(!install(s, 'guard', 0, 'ember'))
  assert(!promote(s, 'gun', 'ember'))
  assert(!focusGear(s, 'gun', 'laser'))
  assert(!focusGear(s, 'car', 'sky'))
  assert(!focusGear(s, 'car', 'engine'))
  assert.deepEqual(s, init)
  assert.deepEqual(gearOdds(s, 'car'), { rule: 'new', ids: ['forge', 'sprayer'] })
  assert.deepEqual(gearOdds(s, 'gun'), { rule: 'new', ids: ['arc', 'flak', 'ember'] })
  assert(rollCard(s, 'car', 'forge'))
  assert.deepEqual(s.lab, init.lab)
  assert.equal(s.cars.at(-1).mounts.length, 0)
  assert(!install(s, 'forge', 0, 'ember'))
  assert(rollCard(s, 'gun', 'ember'))
  assert(!install(s, 'forge', 0, 'ember'))
  assert(rollCard(s, 'car', 'sprayer'))
  assert(install(s, 'sprayer', 0, 'ember'))
  assert(!install(s, 'cargo', 0, 'ember'))
  assert.equal(s.coins, init.coins)
  assert.equal(gearTickets(s), 7)
  roundTrip(s)
})
test('disjoint passenger, gun and chassis pity survives switching targets and a reload', () => {
  let s = start()
  focusGear(s, 'car', 'cargo')
  focusGear(s, 'gun', 'rocket')
  const miss = (kind) => supply(s, kind, 1, () => 0)[0]
  for (let i = 0; i < 4; i++) {
    assert(!miss('gun').targeted)
    assert(!miss('car').targeted)
  }
  const gear = structuredClone(s.gear)
  recruit(s, 10, () => 0)
  assert.deepEqual(s.gear, gear)
  s = roundTrip(s)
  const { draws, sinceSSR, sinceSR, log } = structuredClone(s)
  assert(focusGear(s, 'car', 'guard'))
  assert(focusGear(s, 'gun', 'frost'))
  assert.deepEqual(gearOdds(s, 'gun'), { rule: 'focus', ids: ['frost'] })
  assert.equal(miss('gun').id, 'frost')
  assert.equal(s.gear.gun.misses, 0)
  assert.equal(s.gear.car.misses, 4)
  assert.equal(miss('car').id, 'guard')
  assert.deepEqual([s.draws, s.sinceSSR, s.sinceSR, s.log], [draws, sinceSSR, sinceSR, log])
  assert.equal(gearTickets(s), 0)
  assert(!supply(s, 'gun'))
  roundTrip(s)
})
test('multi-pulls settle exactly like single pulls, including first-new, pity and late-game history limits', () => {
  const a = start()
  a.wins = 1800
  const b = structuredClone(a)
  let seed = 92
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let n = 0; n < 21; n++) {
    const kind = n % 2 ? 'car' : 'gun'
    const target = pools[kind].ids[n % pools[kind].ids.length]
    for (const s of [a, b]) focusGear(s, kind, target)
    const rolls = Array.from({ length: 10 }, roll)
    const queue = [...rolls]
    const rows = supply(a, kind, 10, () => queue.shift())
    assert.deepEqual(
      rows,
      rolls.map((x) => supply(b, kind, 1, () => x)[0]),
    )
    assert(rows.filter((r) => r.targeted).length >= 2)
    assert.deepEqual(a, b)
    assert(validFleet(a))
  }
  assert.equal(a.gear.log.length, 40)
  assert(a.lab.frost && a.cars.concat(a.reserve).some((c) => c.id === 'frost'))
  for (const kind of ['car', 'gun']) {
    const before = structuredClone(a)
    for (const n of [0, 2, -1, '1', NaN, Number.MAX_SAFE_INTEGER]) assert(!supply(a, kind, n))
    let i = 0
    assert(!supply(a, kind, 10, () => (++i === 9 ? 1 : 0)))
    assert(!supply(a, kind, 1, () => -1))
    assert(!supply(a, '__proto__', 1))
    assert.deepEqual(a, before)
  }
  roundTrip(a)
})
test('promotions share weapon stars but never copies across the two frost cards', () => {
  const s = start()
  s.wins = 1600
  s.coins = 2e6
  assert(rollCard(s, 'car', 'frost'))
  assert(upgrade(s, 'engine', 11))
  earnCopies(s, 'car', 'frost', partCost(1, 11))
  earnCopies(s, 'gun', 'frost', partCost(1, 11))
  assert(rollCard(s, 'car', 'sprayer'))
  assert(stats(s).turrets.some((t) => t.gun === 'frost'))
  const cost = s.coins
  assert(promote(s, 'car', 'frost', 9))
  assert.equal(s.cars.find((c) => c.id === 'frost').mounts.length, 0)
  assert.equal(s.lab.frost, 1)
  assert.equal(s.gear.gun.parts.frost, 28)
  assert(promote(s, 'gun', 'frost', 11))
  assert.equal(s.gear.car.parts.frost, 8)
  assert.equal(s.coins, cost)
  assert(
    stats(s)
      .turrets.filter((t) => t.gun === 'frost')
      .every((t) => t.stars === 12 && t.bonus === 3),
  )
  assert(!promote(s, 'gun', 'frost'))
  const before = structuredClone(s)
  assert(!promote(s, 'car', 'frost', 3))
  assert.deepEqual(s, before)
  assert(promote(s, 'car', 'frost', 2))
  assert.equal(gearStars(s, 'car', 'frost'), 12)
  assert.equal(s.gear.car.parts.frost, 0)
  for (const n of [1, 2, 3, 6, 9, 10, 101, 30000]) {
    const cost = Array.from({ length: n }, (_, i) => partCost(1 + i)).reduce((x, y) => x + y)
    assert.equal(partCost(1, n), cost)
  }
  roundTrip(s)
})
test('real clears, claimed milestones and watch awards add supply credit without automatic draws', () => {
  const s = start()
  clearStage(s)
  assert.equal(gearTickets(s), 10)
  assert(travel(s, 1, false))
  assert(takeGoal(s, 'story', { wins: 1 }))
  assert.equal(gearTickets(s), 15)
  assert(!takeGoal(s, 'story', { wins: 1 }))
  const initial = structuredClone(s.gear)
  Object.assign(s.pilot, { on: true, offline: true, priority: 'even' })
  catchUp(s, s.lastAt + 12 * hour)
  assert.equal(gearTickets(s), 33)
  assert.equal(s.gear.gun.draws, 0)
  assert.equal(s.gear.car.draws, 0)
  assert.deepEqual(s.gear.log, [])
  assert.equal(s.cars.length, 3)
  assert.deepEqual(s.gear.gun, initial.gun)
  assert.deepEqual(s.gear.car, initial.car)
  assert(s.gear.levels.guard[0] > 1)
  roundTrip(s)
})
test('reject invalid gear without altering the last good save or accepting a downgraded schema', () => {
  const slot = new FleetSlot(null),
    s = start()
  assert(rollCard(s, 'car', 'forge'))
  assert(rollCard(s, 'gun', 'arc'))
  assert(slot.persist(s))
  const safe = slot.serialize()
  for (const edit of [
    (d) => (d.format = 4),
    (d) => delete d.gear,
    (d) => (d.gear.car.misses = 6),
    (d) => (d.gear.gun.parts.frost = 2),
    (d) => (d.gear.gun.parts.rocket = -2),
    (d) => (d.gear.car.focus = 'engine'),
    (d) => (d.gear.gun.focus = 'rail'),
    (d) => (d.gear.gun.draws = 11),
    (d) => (d.gear.gun.parts.laser = 1),
    (d) => (d.gear.levels.sky[0] = 2),
    (d) => (d.gear.levels.engine[0] = 2),
    (d) => d.gear.levels.guard.pop(),
    (d) => (d.gear.levels.guard[1] = 0),
    (d) => (d.gear.levels.unused = []),
    (d) => (d.gear.log[0].targeted = false),
    (d) => (d.gear.log[0].id = 'laser'),
    (d) => (d.gear.log[0].first = 'yes'),
    (d) => d.gear.log.push(d.gear.log[0]),
    (d) => (d.gear.car.parts.x = 0),
  ]) {
    const file = JSON.parse(safe)
    edit(file.run.data)
    assert(!slot.replace(JSON.stringify(file)))
    assert.equal(slot.serialize(), safe)
  }
  const older = JSON.parse(fixture('0.7.1'))
  older.run.data.lab.ember = 0
  assert(!slot.replace(JSON.stringify(older)))
  assert.equal(slot.serialize(), safe)
})
test('star traits advance at two, five and eight while basic damage keeps increasing', () => {
  const s = start()
  s.wins = 600
  const a = stats(s).turrets[0]
  assert(buildStars(s, 'gun', 'burst', 7))
  const b = stats(s).turrets[0]
  assert.equal(b.bonus, 3)
  assert(b.cd < a.cd && b.hit > a.hit)
  assert(buildStars(s, 'gun', 'burst', 2))
  assert(stats(s).turrets[0].hit > b.hit)
  assert.equal(storyKit(s).turrets[0].bonus, 3)
  assert.deepEqual([1, 2, 4, 5, 7, 8, 90].map(starBonus), [0, 1, 1, 2, 2, 3, 3])
})
