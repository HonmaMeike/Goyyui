import { expanded } from './catalog-fixture.mjs'
import { unlock, advanceCar, buildStars } from './gear-fixture.mjs'
import { promote } from '../src/fleetGear.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  newFleet,
  stats,
  trade,
  simulate,
  upgrade,
  install,
  carPrice,
  slotPrice,
  upgradeSlot,
  clearStage,
  drawChances,
  recruit,
  takeGoal,
  collect,
  travel,
  hour,
} from '../src/fleetState.js'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import {
  rankOf,
  experience,
  ceiling,
  ranks,
  specialize,
  setWish,
  carLimit,
  carGate,
} from '../src/fleetProgress.js'
import { byGrade } from '../src/fleetCast.js'
import { talentCooldown } from '../src/fleetTalents.js'
import { storyKit } from '../src/storyTrain.js'
import { provision, catchUp, nextPurchase } from '../src/fleetPilot.js'
import { quickFit } from '../src/fleetFormations.js'

const now = Date.parse('2026-12-22T00:00:00Z')
const fresh = () => newFleet(now)
const oldRaw = readFileSync(new URL('./fixtures/rail-fleet-0.6.json', import.meta.url), 'utf8')
test('traction is shared, not consumed. A blocked single, batch or socket upgrade cannot spend coins', () => {
  const s = fresh()
  s.coins = 1e12
  const [engine, guard, cargo] = s.cars
  assert(unlock(s, 'car', 'forge'))
  for (const car of s.cars.slice(1)) {
    assert.equal(carLimit(s, car), 1)
    assert.equal(carGate(s, car, 2), 'traction')
    assert.equal(carGate(s, car, 6), 'engineering')
    const before = structuredClone(s)
    for (const n of [1, 2, 4, 10]) assert(!promote(s, 'car', car.id, n))
    assert.deepEqual(s, before)
  }
  assert(buildStars(s, 'gun', 'burst'))
  assert(upgrade(s, 'engine', 2))
  assert.equal(carGate(s, guard, 3), null)
  assert.equal(carGate(s, guard, 4), 'traction')
  assert(!promote(s, 'car', 'guard', 3))
  for (const c of s.cars.slice(1)) {
    const before = s.coins
    assert(advanceCar(s, c.id, 2))
    assert.equal(s.coins, before)
    assert.equal(c.mounts.length, c.id === 'guard' ? 2 : 0)
    assert(!promote(s, 'car', c.id))
  }
  assert.equal(engine.lv, 3)
  assert.equal(cargo.lv, 3)
  assert(upgrade(s, 'engine', 2))
  assert.equal(carGate(s, guard, 6), 'engineering')
  s.wins = 40
  assert.equal(carGate(s, guard, 6), 'traction')
  assert(upgrade(s, 'engine'))
  assert(advanceCar(s, 'guard', 3))
  assert.equal(guard.mounts.length, 3)
  assert(validFleet(s))
})
test('an older car above the engine keeps its guns and level until the locomotive catches up', () => {
  const s = fresh(),
    slot = new FleetSlot(null)
  s.coins = 1000000
  const [engine, guard] = s.cars
  // This was a valid 0.7.0 configuration.
  guard.lv = 7
  guard.mounts.push(...['burst', 'burst'].map((gun) => ({ gun, op: null, aim: 'close' })))
  assert(validFleet(s))
  assert(slot.persist(s))
  const imported = slot.parse(slot.serialize()).value.run.data
  const before = structuredClone(imported)
  assert.equal(carGate(imported, imported.cars[1], 8), 'engineering')
  assert(!promote(imported, 'car', 'guard'))
  assert.deepEqual(imported, before)
  assert.equal(engine.lv, 1)
  imported.wins = 40
  assert.equal(carGate(imported, imported.cars[1], 8), 'traction')
  assert(upgrade(imported, 'engine', 6))
  assert(!promote(imported, 'car', 'guard'))
  assert(upgrade(imported, 'engine'))
  assert(advanceCar(imported, 'guard'))
  assert.equal(imported.cars[1].lv, 8)
  assert.deepEqual(imported.cars[1].mounts, guard.mounts)
  assert(validFleet(imported))
})
test('armour and balanced watch respect traction, one upgrade per win and reserves even offline', () => {
  for (const priority of ['even', 'guard']) {
    const s = fresh()
    Object.assign(s.pilot, { on: true, priority, reserve: 1000 })
    s.coins = 1119
    const first = nextPurchase(s)
    assert.equal(first.car, 'engine')
    assert.equal(first.price, 120)
    assert.equal(provision(s), null)
    assert.equal(s.coins, 1119)
    s.auto = false
    let cursor = now
    for (let i = 0; i < 16; i++) {
      const before = s.pilot.stats.upgrades
      catchUp(s, (cursor += 300000))
      assert(s.cars.every((c) => c.lv <= s.cars[0].lv))
      assert(s.pilot.stats.upgrades <= before + 1)
      assert(s.coins >= 1000)
      assert(validFleet(s))
    }
    assert(s.gear.levels.guard[0] > 1)
    assert.equal(s.cars[1].lv, 1)
    if (priority === 'guard') assert.equal(s.gear.levels.cargo[0], 1)
  }
})
function pull(s, first, second) {
  const samples = [first, second]
  const [picked] = recruit(s, 1, () => samples.shift())
  assert.equal(samples.length, 0)
  return picked
}
test('0.6 export keeps all cars, research, handles, pilot, currency, latest receipt and pity exactly', () => {
  const slot = new FleetSlot(null)
  const { value, migrated, sourceFormat } = slot.parse(oldRaw)
  assert(migrated && sourceFormat === 3)
  const s = value.run.data
  assert.equal(s.format, 18)
  assert(validFleet(s))
  const old = JSON.parse(oldRaw).run.data
  for (const [k, v] of Object.entries(expanded(old))) if (k !== 'format') assert.deepEqual(s[k], v, k)
  assert.equal(s.cars.length, 7)
  assert.equal(s.sinceSSR, 18)
  assert.equal(s.pilot.on, true)
  assert.equal(rankOf(s), 0)
  assert.equal(s.engineering.packs[2], true)
  assert.equal(s.cars[0].mounts.length, 0)
  assert.equal(ceiling(s, 'car', s.cars[0].lv), 14)
  assert(upgrade(s, 'engine'))
  assert(!simulate(s, 2))
  assert(slot.persist(s))
  assert(!slot.parse(slot.serialize()).migrated)
  assert.deepEqual(slot.snapshot(), s)
  assert(!validFleet(migrateFleet({ ...old, engineering: s.engineering })))
  assert(!validFleet(migrateFleet({ ...old, orders: 0 })))
})
test('new fields are validated before replacing a portable save', () => {
  const s = fresh(),
    slot = new FleetSlot(null)
  assert(slot.persist(s))
  const safe = slot.serialize()
  for (const edit of [
    (p) => delete p.mods.arc,
    (p) => (p.mods.ember = 1),
    (p) => (p.refits.engine = 2),
    (p) => (p.refits.sky = 1),
    (p) => (p.wish = 0),
    (p) => (p.wish = '79'),
    (p) => (p.wish = 85),
    (p) => (p.guaranteed = true),
    (p) => (p.guaranteed = 2),
    (p) => Object.assign(p, { wish: 79, guaranteed: true }),
    (p) => (p.packs = [true, false, false]),
    (p) => p.packs.push(false),
    (p) => (p.packs[0] = 1),
    (p) => (p.xp = 1e9),
  ]) {
    const changed = JSON.parse(safe)
    edit(changed.run.data.engineering)
    assert(!validFleet(changed.run.data))
    assert(!slot.replace(JSON.stringify(changed)))
    assert.equal(slot.serialize(), safe)
  }
})
test('a large wallet cannot buy experience, late blueprints, full slots or repeat the simulation', () => {
  const s = fresh()
  assert.equal(rankOf(s), 0)
  assert.equal(carPrice(s.cars[0], 2), 274)
  assert(upgrade(s, 'engine', 2))
  assert(!quickFit(s, 'engine'))
  assert(unlock(s, 'car', 'forge'))
  assert.equal(s.cars.length, 4)
  assert(simulate(s, 0))
  assert(!validFleet({ ...s, lastPack: 1680 }))
  assert(trade(s, 'welcome'))
  assert(trade(s, 'morning', now))
  assert(!trade(s, 'ten'))
  assert.equal(s.tickets, 13)
  assert.equal(s.stars, 240)
  assert.equal(experience(s), 0)
  s.coins = 1e12
  const base = structuredClone(s)
  assert(!unlock(s, 'car', 'frost'))
  assert(!unlock(s, 'car', 'volt'))
  assert(!unlock(s, 'car', 'sky'))
  assert(!install(s, 'engine', 1, 'laser'))
  assert(!unlock(s, 'gun', 'rail'))
  assert(!promote(s, 'gun', 'burst', 3))
  assert(!upgrade(s, 'engine', 3))
  assert(!upgrade(s, 'engine', 10))
  assert(!specialize(s, 'car', 'guard', 1))
  assert(!specialize(s, 'gun', 'burst', 2))
  for (let i = 0; i < 3; i++) assert(!simulate(s, i))
  assert.deepEqual(s, base)
  assert(validFleet(s))
})
test('opening gifts leave one ten-pull, then region clears distribute tickets with no duplicate first-win bonus', () => {
  const s = fresh()
  assert(simulate(s, 0))
  assert(trade(s, 'welcome'))
  assert(trade(s, 'morning', now))
  assert(recruit(s, 10))
  assert(!recruit(s, 10))
  assert.equal(s.tickets, 3)
  const bosses = []
  for (let n = 1; n <= 70; n++) {
    const reward = clearStage(s)
    if (n % 5 === 0) bosses.push(reward.tickets)
    else assert.equal(reward.tickets, 0)
    assert.equal(reward.stars, (n <= 35 ? 1 : 2) * (n % 5 === 0 ? 30 : 5))
  }
  assert.deepEqual(bosses, [1, 1, 2, 2, 3, 3, 5, 2, 2, 2, 2, 2, 2, 5])
  const before = s.tickets
  assert(travel(s, 35))
  assert.equal(clearStage(s).tickets, 0)
  assert.equal(s.tickets, before)
  assert(validFleet(s))
})
test('real earnings open each stage once and early upgrade prices agree exactly with buying one level at a time', () => {
  const s = fresh()
  for (let i = 0; i < 8; i++) clearStage(s)
  assert.equal(experience(s), 40)
  assert.equal(rankOf(s), 1)
  assert.equal(ceiling(s, 'car', 1), 9)
  assert.equal(ceiling(s, 'gun', 1), 6)
  assert.equal(carPrice(s.cars[0], 5), 2032)
  assert.equal(carPrice(s.cars[0], 9), 9348)
  assert(upgrade(s, 'engine', 5))
  assert.equal(s.cars[0].mounts.length, 0)
  assert(travel(s, 1, false))
  for (let i = 0; i < 120; i++) clearStage(s)
  assert.equal(experience(s), 160)
  assert.equal(rankOf(s), 2)
  assert(simulate(s, 1))
  assert(!simulate(s, 1))
  assert(trade(s, 'ten'))
  assert(!unlock(s, 'car', 'sky'))
  assert(!simulate(s, 2))
  s.pilot.on = true
  for (let i = 0; i < 4; i++) {
    catchUp(s, s.lastAt + 12 * hour)
    collect(s)
  }
  assert.equal(rankOf(s), 3)
  assert.equal(experience(s), 160 + 4 * 144)
  assert(simulate(s, 2))
  assert(!simulate(s, 2))
  assert(unlock(s, 'car', 'sky'))
  assert.equal(ceiling(s, 'gun', 1), Infinity)
  assert(validFleet(s))
  for (const target of ['engine', 'guard']) {
    const head = target === 'engine'
    s.coins = head ? carPrice(s.cars[0], 14) : slotPrice(1, 14)
    for (let i = 0; i < 14; i++) assert(head ? upgrade(s, 'engine') : upgradeSlot(s, target, 0))
    assert.equal(s.coins, 0)
  }
  assert(validFleet(s))
})
test('story, reunion and timed rescue task credit is earned once, with no free progress from idle banking', () => {
  const s = fresh()
  catchUp(s, now + 12 * hour)
  collect(s)
  assert.equal(experience(s), 0)
  const record = { wins: 5, reunion: true, rush: 5000 }
  for (const id of ['story', 'rush', 'saved']) {
    assert(takeGoal(s, id, record))
    assert(!takeGoal(s, id, record))
  }
  assert.equal(experience(s), 55)
  assert.equal(rankOf(s), 1)
  assert(validFleet(s))
})
test('auto upgrades stop cleanly at each gate and resume on a later win without losing their reserve', () => {
  const s = fresh()
  s.coins = 1e8
  Object.assign(s.pilot, { on: true, priority: 'even' })
  for (let i = 0; i < 8; i++) assert(provision(s))
  assert.equal(s.cars[0].lv, ranks[0].car)
  assert(s.cars.filter((c) => c.mounts.length).every((c) => s.gear.levels[c.id][0] === ranks[0].car))
  assert(!nextPurchase(s))
  s.pilot.priority = 'gun'
  assert(!nextPurchase(s))
  const coins = s.coins
  assert(!provision(s))
  assert.equal(s.coins, coins)
  for (let i = 0; i < 8; i++) clearStage(s)
  assert(provision(s))
  s.pilot.priority = 'even'
  assert(provision(s))
})
test('level 3 choices work on both journeys and leave all existing assignments intact', () => {
  const s = fresh()
  assert(upgrade(s, 'engine', 2))
  assert(advanceCar(s, 'guard', 2))
  assert(buildStars(s, 'gun', 'burst', 2))
  const before = stats(s),
    balance = s.coins,
    cars = structuredClone(s.cars)
  assert(specialize(s, 'car', 'guard', 1))
  assert(specialize(s, 'gun', 'burst', 2))
  const rapid = stats(s)
  assert(rapid.dps > before.dps)
  assert(rapid.turrets[0].hit < before.turrets[0].hit)
  assert.equal(rapid.turrets[0].cd, before.turrets[0].cd / 1.25)
  assert.equal(storyKit(s).turrets[0].mod, 2)
  assert.equal(storyKit(s).turrets[0].refit, 1)
  assert(specialize(s, 'car', 'guard', 2))
  assert.equal(stats(s).dps, before.dps)
  assert(stats(s).hp > before.hp)
  assert.equal(s.coins, balance)
  assert.deepEqual(s.cars, cars)
  assert(!specialize(s, 'car', 'guard', 3))
  assert(!specialize(s, 'gun', 'burst', 2))
  assert(validFleet(s))
})
test('the chosen SSR splits only SSR probability, and missing it guarantees the next even after reload and a switch', () => {
  const s = fresh()
  const [a, b] = byGrade[2]
  assert(!setWish(s, 0))
  assert(!setWish(s, 999))
  assert(setWish(s, a.id))
  assert.deepEqual(drawChances(s), [65, 30, 5])
  assert.equal(pull(s, 0.95, 0.499).id, a.id)
  assert.notEqual(pull(s, 0.99, 0.5).id, a.id)
  assert(s.engineering.guaranteed)
  assert(!setWish(s, null))
  assert(setWish(s, b.id))
  assert.equal(s.sinceSSR, 0)
  assert.notEqual(pull(s, 0.1, 0.5).id, b.id)
  assert(s.engineering.guaranteed)
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  const restored = slot.snapshot()
  assert.equal(pull(restored, 0.99, 0.99).id, b.id)
  assert(!restored.engineering.guaranteed)
  assert(setWish(restored, null))
  assert.equal(restored.draws, 4)
  assert.equal(restored.tickets, 6)
  assert(validFleet(restored))
})
test('ten-pull applies the wish guarantee in order, same as ten singles, and bond gives a bounded cooldown', () => {
  const s = fresh()
  const target = byGrade[2][1].id
  assert(setWish(s, target))
  const singles = structuredClone(s)
  const randoms = Array.from({ length: 10 }, (_, i) => [i === 0 || i === 9 ? 0.98 : 0.1, 0.9])
  const input = randoms.flat()
  const cards = recruit(s, 10, () => input.shift())
  for (const pair of randoms) pull(singles, ...pair)
  assert.notEqual(cards[0].id, target)
  assert.equal(cards[9].id, target)
  assert.deepEqual(s, singles)
  assert.deepEqual([1, 2, 4, 7, 11, 16, 300].map(talentCooldown), [4, 3.8, 3.6, 3.4, 3.2, 3, 3])
  assert(validFleet(s))
})
