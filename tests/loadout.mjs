import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newFleet, stats, install, assign, slotPrice, simulate, trade, posts } from '../src/fleetState.js'
import { wave, Expedition } from '../src/fleetBattle.js'
import { carIds, gunIds } from '../src/fleetCatalog.js'
import { gearTickets, createCar } from '../src/fleetGear.js'
import { freeParts } from '../src/fleetArsenal.js'
import { keepPlan, applyPlan, undoFit } from '../src/fleetFormations.js'
import { bestPlan, bestFit, assignBest } from '../src/autoFit.js'
import { ownedCars, allowedGuns, switchCar, capacityOf, fits } from '../src/loadout.js'
import { validFleet, migrateFleet } from '../src/fleetSave.js'
import { enlist, applyResult } from '../src/arena/league.js'
import { Contest } from '../src/arena/match.js'
import { huntTrain } from './hunt-fixture.mjs'
import { unlock } from './gear-fixture.mjs'
const matrix = {
  guard: ['burst', 'saw'],
  sky: ['flak', 'laser'],
  silo: ['rocket', 'barrage'],
  carrier: ['swarm'],
  sprayer: ['frost', 'ember', 'acid'],
  arcCar: ['arc', 'plasma', 'void'],
  maglev: ['rail', 'gauss'],
  zenith: ['orbit'],
}
const legacy = () =>
  JSON.parse(readFileSync(new URL('./fixtures/rail-fleet-1.3.0.json', import.meta.url))).run.data
test('all 304 combinations obey the same matrix even with every blueprint', () => {
  assert.deepEqual(Object.values(matrix).flat().sort(), gunIds.slice().sort())
  assert.equal(carIds.length, 19)
  for (const id of carIds) {
    assert.deepEqual(allowedGuns(id), matrix[id] || [])
    assert.deepEqual(
      [1, 2, 3, 5, 6, 9, 10, 55].map((n) => capacityOf(id, n)),
      matrix[id] ? [1, 1, 2, 2, 3, 3, 4, 4] : Array(8).fill(0),
    )
    for (const g of gunIds) {
      const s = newFleet()
      s.lab[g] = 1
      s.cars = s.cars.filter((c) => c.id !== id)
      s.cars.push(createCar(id, null, null, null))
      assert.equal(install(s, id, 0, g), matrix[id]?.includes(g) ?? false, id + '/' + g)
    }
  }
})
test('19 owned vehicles remain distinct through swaps, parking, saved plans and refits', () => {
  const s = huntTrain(15, 1)
  for (const id of carIds.slice(15)) assert(unlock(s, 'car', id))
  assert.equal(s.cars.length, 8)
  assert.equal(s.reserve.length, 11)
  assert(!switchCar(s, 'maglev'))
  assert(!switchCar(s, 'maglev', 'engine'))
  assert(keepPlan(s, 0))
  const before = structuredClone(s.cars)
  for (const id of carIds.slice(15)) {
    assert(switchCar(s, id, 'guard'))
    assert(validFleet(s))
    assert(!install(s, 'guard', 0, 'saw'))
    assert(!assign(s, 'guard', 0, 0))
    assert.equal(new Set(ownedCars(s).map((c) => c.id)).size, 19)
    assert(applyPlan(s, 0))
    assert.deepEqual(s.cars, before)
    assert(validFleet(s))
  }
  const bad = structuredClone(s)
  bad.cars.push(bad.reserve.pop())
  assert(!validFleet(bad))
  assert(switchCar(s, null, 'guard'))
  assert(switchCar(s, 'guard'))
  assert(validFleet(s))
})
test('maximum assignment respects work, currency, trips and manual edits', () => {
  assert.deepEqual(
    assignBest([
      [10, 9],
      [9, 1],
    ]),
    [1, 0],
  )
  const s = huntTrain(15, 1),
    old = structuredClone(s)
  const p = bestPlan(s)
  assert.deepEqual(s, old)
  assert(p.to > p.from)
  const change = bestFit(s)
  assert.equal(stats(s).dps, p.to)
  assert.deepEqual(
    s.cars.map((c) => c.work),
    old.cars.map((c) => c.work),
  )
  assert.deepEqual({ ...s, cars: old.cars }, old)
  assert(validFleet(s))
  assert(posts(s).every((t) => !t.gun || fits(t.car, t.gun)))
  assert.equal(bestFit(s), null)
  assert(undoFit(s, change))
  assert.deepEqual(s, old)
  const again = bestFit(s)
  assert(switchCar(s, 'forge', 'medic'))
  assert(!undoFit(s, again))
})
test('a real 1.3.0 ranked recording finishes once, retired slots reimburse once and the next battle uses eight', () => {
  const old = legacy()
  old.gear.levels.engine[0] = 4
  old.gear.levels.cargo[1] = 2
  const copy = structuredClone(old)
  const s = migrateFleet(old)
  assert.deepEqual(old, copy)
  assert(validFleet(s))
  assert.equal(s.coins, old.coins + slotPrice(1, 3) + slotPrice(1))
  assert.equal(s.reserve.length, 7)
  assert.deepEqual(migrateFleet(s), s)
  assert.deepEqual(s.lab, old.lab)
  assert.deepEqual(s.copies, old.copies)
  for (let i = 0; i < 4; i++) assert(freeParts(s, i) >= freeParts(old, i))
  const ticket = s.arena.pending,
    b = new Contest(ticket, s.arena.owned)
  assert.equal(b.us.hp.length, 15)
  b.update(90)
  assert(applyResult(s, ticket, b.end, s.lastAt))
  assert(!applyResult(s, ticket, b.end, s.lastAt))
  const next = enlist(s, 'fair', 721, s.lastAt)
  const fight = new Contest(next, s.arena.owned)
  for (const side of fight.sides) {
    assert.equal(side.hp.length, 8)
    for (const gun of side.guns) assert(fits(side.cars[gun.index - 1].id, gun.gun))
  }
  assert(validFleet(s))
})
test('free and simulated crystals can fund either equipment pool without spending the other guarantees', () => {
  const s = newFleet()
  const pity = structuredClone(s.gear)
  assert(!trade(s, 'equipmentFive'))
  assert(trade(s, 'equipment'))
  assert.equal(gearTickets(s), 11)
  assert(simulate(s, 0))
  assert(!simulate(s, 0))
  assert(trade(s, 'express'))
  assert(!trade(s, 'express'))
  assert.equal(gearTickets(s), 16)
  assert.deepEqual(s.gear, pity)
  assert(validFleet(s))
  assert(!validFleet({ ...s, vouchers: -1 }))
})
test('escort waves are bounded, reproducible and do not multiply stage income', () => {
  for (const n of [1, 3, 5, 8, 12, 20, 32, 100]) {
    const table = wave(n)
    assert(table.length >= 75 && table.length <= 127)
    assert.deepEqual(wave(n), table)
    assert(table.every((e, i) => !i || e.at >= table[i - 1].at))
    assert(table.some((e) => e.side === 1 && e.escort) && table.some((e) => e.side === -1 && e.escort))
  }
  const s = newFleet(),
    b = new Expedition(s)
  const coins = s.coins
  let peak = 0
  while (!b.result && b.time < 60) {
    peak = Math.max(peak, b.enemies.length)
    b.tick(1 / 60)
  }
  assert(b.result.win && peak >= 5)
  assert.equal(s.coins - coins, 100)
})
