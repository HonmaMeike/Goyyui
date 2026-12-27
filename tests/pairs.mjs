import { gunCar } from '../src/loadout.js'
import { unlock, advanceCar } from './gear-fixture.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, stats, upgrade, assign, recruit, sendTrip } from '../src/fleetState.js'
import { combinations, readyPair } from '../src/fleetCombos.js'
import { fitPair, pairPlan, undoFit } from '../src/fleetFormations.js'
import { gunIds } from '../src/fleetCatalog.js'
import { storyKit } from '../src/storyTrain.js'
import { validFleet } from '../src/fleetSave.js'
import { Expedition } from '../src/fleetBattle.js'
import { landShots } from '../src/ballistics.js'
const fresh = () => Object.assign(newFleet(), { wins: 2600, coins: 1e6 })
function roster() {
  const s = fresh()
  const values = Array.from({ length: 10 }, (_, i) => [0, (i + 20) / 40]).flat()
  recruit(s, 10, () => values.shift())
  for (const gun of gunIds) if (!s.lab[gun]) assert(unlock(s, 'gun', gun))
  return s
}
function adjacent(index) {
  const s = roster(),
    pair = combinations[index]
  assert(upgrade(s, 'engine', 5))
  const a = gunCar(pair.source),
    b = gunCar(pair.gun)
  for (const id of [a, b]) if (id !== 'guard') assert(unlock(s, 'car', id))
  const keys = ['engine', a, b, ...s.cars.map((c) => c.id).filter((k) => !['engine', a, b].includes(k))]
  s.cars = keys.map((id) => s.cars.find((c) => c.id === id))
  assert(advanceCar(s, a, 5))
  return { s, a, b, pair }
}
test('pairing needs adjacent combat cars, a six-star chassis, two operators and known blueprints', () => {
  const { s, a, pair } = adjacent(0)
  const car = s.cars[1]
  assert(fitPair(s, a, 0))
  assert(readyPair(s.cars[1], pair, s.cars))
  assert(!readyPair(s.cars[1], pair, s.cars, new Set([s.cars[2].id])))
  assert(assign(s, a, 0, null))
  assert(!readyPair(s.cars[1], pair, s.cars))
  s.cars[1] = car
  const n = s.lab.rail
  s.lab.rail = 0
  assert(!pairPlan(s, a, 0))
  s.lab.rail = n
  s.cars[1].lv = 5
  assert(!pairPlan(s, a, 0))
})
test('paired refits preserve paid levels and previous plans, never recalling a traveler', () => {
  const { s, a, pair } = adjacent(0)
  assert(sendTrip(s, 0, 3))
  const before = structuredClone(s)
  const plan = pairPlan(s, a, 0)
  assert(plan)
  assert.deepEqual(s, before)
  const change = fitPair(s, a, 0)
  assert.deepEqual(s.cars, plan.cars)
  assert(!s.cars.some((c) => c.mounts.some((m) => m.op === 3)))
  assert(readyPair(s.cars[1], pair, s.cars))
  assert(!fitPair(s, a, 0))
  assert.deepEqual(s.cars.slice(3), before.cars.slice(3))
  assert.deepEqual(
    stats(s).turrets.map((t) => t.link),
    storyKit(s).turrets.map((t) => t.link),
  )
  assert(validFleet(s))
  assert(undoFit(s, change))
  assert.deepEqual(s, before)
})
test('each pair works in both directions but a support car interrupts the link', () => {
  for (const [i, pair] of combinations.entries()) {
    const { s, b } = adjacent(i)
    assert(fitPair(s, b, i))
    assert(validFleet(s))
    const [head, left, right, ...others] = s.cars
    assert(readyPair(right, pair, [head, right, left, ...others]))
    assert(!readyPair(right, pair, [head, left, ...others, right]))
  }
})
test('reactions are checked at impact, per victim, and expire when the mark disappears', () => {
  for (const [index, pair] of combinations.entries()) {
    const { s, a } = adjacent(index)
    assert(fitPair(s, a, index))
    const b = new Expedition(s)
    const e = { ...b.enemies[0], kind: 'bug', hp: 10000, max: 10000 }
    const other = { ...e, id: 2, x: e.x + 2 }
    b.enemies = [e, other]
    b.hurt = (_, amount) => amount
    let cluster
    b.notify = (kind, data) => {
      if (kind === 'volleyHit') cluster = data.cluster
    }
    const fire = (gun) => {
      const t = b.kit.turrets.find((t) => t.link && t.gun === gun)
      b.fire(t, e, { last: -1, streak: 0 })
    }
    fire(pair.gun)
    landShots(b, 1)
    assert(!cluster[0].combo)
    fire(pair.source)
    landShots(b, 1)
    other.slow = other.burn = 0
    // Isolate this victim even when the priming shot is itself an area attack.
    delete other[pair.source + 'Until']
    fire(pair.gun)
    if (pair.gun === 'arc') e.kind = 'fly'
    landShots(b, 1)
    assert.equal(cluster[0].combo, pair.name)
    assert(Math.abs(cluster[0].amount / cluster[0].power - (1 + pair.boost / 100)) < 1e-8)
    assert(!cluster.some((hit) => hit.e === other && hit.combo))
    e.slow = e.burn = 0
    e.kind = 'bug'
    b.time += 1.51
    fire(pair.gun)
    landShots(b, 1)
    assert(!cluster[0].combo)
  }
})
