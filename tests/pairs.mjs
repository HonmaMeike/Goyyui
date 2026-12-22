import { unlock } from './gear-fixture.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, stats, upgrade, assign, install, recruit, sendTrip } from '../src/fleetState.js'
import { combinations, readyPair } from '../src/fleetCombos.js'
import { fitPair, pairPlan, undoFit } from '../src/fleetFormations.js'
import { gunIds } from '../src/fleetCatalog.js'
import { storyKit } from '../src/storyTrain.js'
import { validFleet } from '../src/fleetSave.js'
import { Expedition } from '../src/fleetBattle.js'
import { landShots } from '../src/ballistics.js'
const fresh = () => Object.assign(newFleet(), { wins: 600, coins: 1e6 })
function roster() {
  const s = fresh()
  const values = Array.from({ length: 10 }, (_, i) => [0, (i + 20) / 40]).flat()
  recruit(s, 10, () => values.shift())
  for (const gun of gunIds) if (!s.lab[gun]) assert(unlock(s, 'gun', gun))
  return s
}
test('pairing needs a shared level-six carriage, two operators and known blueprints, without fetching a passenger from a job', () => {
  const s = fresh()
  assert(upgrade(s, 'engine', 4))
  assert(unlock(s, 'car', 'forge'))
  assert(unlock(s, 'gun', 'ember'))
  assert(install(s, 'engine', 1, 'rocket'))
  assert(assign(s, 'engine', 1, 3))
  assert(!pairPlan(s, 'engine', 1))
  assert(upgrade(s, 'engine'))
  assert(!pairPlan(s, 'engine', 0), 'rail blueprint is still unknown')
  assert(fitPair(s, 'engine', 1), 'can pair using the gunners already on this carriage')
  assert(readyPair(s.cars[0], combinations[1]))
  assert(assign(s, 'engine', 1, null))
  assert(sendTrip(s, 0, 3))
  assert(!readyPair(s.cars[0], combinations[1]))
  assert(!fitPair(s, 'engine', 1), 'no free gunner')
  assert(validFleet(s))
})
test('paired refits are explicit, use only the selected vehicle, preserve paid levels and previous saved plans', () => {
  const s = roster()
  assert(upgrade(s, 'engine', 5))
  assert(sendTrip(s, 0, 3))
  const all = structuredClone(s)
  const plan = pairPlan(s, 'engine', 0)
  assert(plan)
  assert.deepEqual(s, all)
  const change = fitPair(s, 'engine', 0)
  assert(change)
  assert.deepEqual(s.cars, plan.cars)
  assert.equal(s.cars[0].mounts[0].gun, 'burst')
  assert(!s.cars[0].mounts.some((m) => m.op === 3))
  assert(readyPair(s.cars[0], combinations[0]))
  assert(!fitPair(s, 'engine', 0))
  assert.deepEqual({ ...s, cars: all.cars }, all)
  assert.deepEqual(s.cars.slice(1), all.cars.slice(1))
  assert.deepEqual(
    stats(s).turrets.map((t) => t.link),
    storyKit(s).turrets.map((t) => t.link),
  )
  assert(validFleet(s))
  assert(undoFit(s, change))
  assert.deepEqual(s, all)
})
test('four hardpoints can run two pairs in either order without displacing an existing operator', () => {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      if (i !== j) {
        const s = roster()
        assert(upgrade(s, 'engine', 9))
        assert(fitPair(s, 'engine', i))
        const before = structuredClone(s.cars)
        const change = fitPair(s, 'engine', j)
        assert(change)
        assert(readyPair(s.cars[0], combinations[i]) && readyPair(s.cars[0], combinations[j]))
        assert.equal(stats(s).turrets.filter((t) => t.link).length, 4)
        before[0].mounts.forEach((m, k) => {
          if (m.op !== null) assert.equal(s.cars[0].mounts[k].op, m.op)
        })
        assert(validFleet(s))
        assert(undoFit(s, change))
        assert.deepEqual(s.cars, before)
      }
})
test('reactions are checked at impact, per victim, and expire when the mark disappears', () => {
  for (const [index, pair] of combinations.entries()) {
    const s = roster()
    assert(upgrade(s, 'engine', 5))
    assert(fitPair(s, 'engine', index))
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
