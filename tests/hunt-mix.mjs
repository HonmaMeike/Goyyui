// Optional mixed regression. Keep the input stream reproducible for a failing case.
// Use the actual formations, battle step and serialization path. Cold starts use
// a real legacy train or the starter kit. Attempts may be rejected by the game.
import assert from 'node:assert/strict'
import { huntTrain } from './hunt-fixture.mjs'
import {
  newFleet,
  assign,
  posts,
  install,
  stats,
  autoStaff,
  aimAt,
  sendTrip,
  endTrip,
} from '../src/fleetState.js'
import { gunIds, aims } from '../src/fleetCatalog.js'
import { keepPlan, applyPlan, quickFit, undoFit, reorder } from '../src/fleetFormations.js'
import { evolve, togglePart, freeParts } from '../src/fleetArsenal.js'
import { threatLimit, unlockedRivals } from '../src/huntData.js'
import { Pursuit } from '../src/huntBattle.js'
import { validFleet, FleetSlot } from '../src/fleetSave.js'
let seed = 0xe7ac0008
function num(n) {
  seed ^= seed << 13
  seed ^= seed >>> 17
  seed ^= seed << 5
  return (seed >>> 0) % n
}
const choose = (l) => l[num(l.length)]
let total = 0,
  victories = 0,
  defeat = 0,
  restores = 0,
  bytes = 0
function verify(s) {
  assert(validFleet(s))
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  const encoded = slot.serialize()
  bytes = Math.max(bytes, Buffer.byteLength(encoded))
  const copy = slot.parse(encoded).value.run.data
  assert.deepEqual(copy, s)
  const kit = stats(copy)
  for (const x of ['hp', 'prize', 'pulse', 'dps', 'perMin']) assert(kit[x] > 0 && Number.isFinite(kit[x]))
  for (let part = 0; part < 4; part++) assert(freeParts(copy, part) >= 0)
  assert.equal(copy.cars[0].id, 'engine')
  restores++
  return copy
}
function match(s) {
  const i = num(unlockedRivals(s))
  const lv = 1 + num(threatLimit(s, i))
  const old = structuredClone(s)
  const b = new Pursuit(s, i, lv, () => {}, !!num(2))
  for (let t = 0; t < 60 * (b.limit + 1) && !b.result; t++) {
    if (num(93) === 0) b.target(choose(b.parts).id)
    if (num(131) === 0) b.selectRepair(num(s.cars.length))
    if (num(95) === 0) b.use(choose(['repair', 'brace', 'pulse']))
    if (num(410) === 0) b.setTactic(num(3))
    if (num(600) === 0) b.assist = !b.assist
    b.tick(1 / 60)
    if (t % 120 === 0) {
      const state = b.snapshot()
      for (const k of ['time', 'hp', 'enemyHp', 'shield', 'max', 'enemyMax'])
        assert(Number.isFinite(state[k]), k)
      for (const car of state.hull) assert(car.hp >= 0 && car.hp <= car.max + 0.001)
    }
  }
  assert(b.result)
  old.hunt.tactic = s.hunt.tactic
  assert.deepEqual(s.cars, old.cars)
  assert.deepEqual(s.hunt.rigs, old.hunt.rigs)
  if (b.result.win) {
    victories++
    assert.equal(old.hunt.records[i].wins + 1, s.hunt.records[i].wins)
  } else {
    defeat++
    assert.deepEqual(s, old)
  }
  // Even two contradictory callbacks after a result must be harmless.
  const after = structuredClone(s)
  b.tick(1 / 60)
  b.finish(true)
  b.finish(false)
  assert.deepEqual(s, after)
  return verify(s)
}
for (const size of [3, 7, 9, 12, 15]) {
  let s = size === 3 ? newFleet() : huntTrain(size, 6)
  const people = s.copies.map((n, i) => (n ? i : null)).filter((n) => n !== null)
  let change
  for (let n = 0; n < 4000; n++) {
    const c = choose(s.cars),
      j = num(c.mounts.length),
      action = num(19)
    try {
      switch (action) {
        case 0:
        case 1:
          reorder(s, c.id, choose(s.cars).id)
          break
        case 2:
        case 3:
          assign(s, c.id, num(3) ? j : -1, num(9) ? choose(people) : null)
          break
        case 4:
          install(s, c.id, j, num(6) ? choose(gunIds) : null)
          break
        case 5:
          aimAt(s, c.id, j, choose(Object.keys(aims)))
          break
        case 6:
        case 7:
          togglePart(s, c.id, j, num(4))
          break
        case 8:
        case 9:
          evolve(s, c.id, j, num(4))
          break
        case 10:
          keepPlan(s, num(3), !num(7))
          break
        case 11:
        case 12:
          applyPlan(s, num(4) - 1, !!num(2))
          break
        case 13:
          change = quickFit(s, c.id)
          break
        case 14:
          undoFit(s, change)
          break
        case 15:
          autoStaff(s, c.id)
          break
        case 16:
          sendTrip(s, num(3), choose(people))
          break
        case 17:
          if (s.trips.length) endTrip(s, choose(s.trips).id, true)
          break
        case 18: {
          const staffed = posts(s)
            .map((t) => t.person)
            .filter((id) => id !== null)
          assert.equal(new Set(staffed).size, staffed.length)
          assert(s.trips.every((t) => !staffed.includes(t.id)))
          break
        }
      }
      assert(validFleet(s))
      total++
      if (n % 31 === 0) s = verify(s)
      if (n % 100 === 0) s = match(s)
    } catch (e) {
      console.error({ size, n, action, seed })
      throw e
    }
  }
  console.log('PASS', size, { total, victories, defeat, restores, bytes })
}

assert.equal(total, 20000)
assert.equal(victories + defeat, 200)
assert(victories > 0 && defeat > 0)
assert.equal(restores, 850)
