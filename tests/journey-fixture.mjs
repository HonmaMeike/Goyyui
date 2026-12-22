import { unlock, advanceCar, buildStars } from './gear-fixture.mjs'
import { catchUp } from '../src/fleetPilot.js'
import assert from 'node:assert/strict'
import {
  newFleet,
  capacity,
  accrue,
  collect,
  recruit,
  invite,
  travel,
  endTrip,
  install,
  assign,
} from '../src/fleetState.js'
import { carIds as allCars, gunIds as allGuns } from '../src/fleetCatalog.js'
// Preserve the published 0.7 endgame for story and pilot regressions.
const carIds = allCars.slice(0, 7),
  gunIds = allGuns.slice(0, 8)
import { seekLetter } from '../src/fleetActivities.js'
import { applyPlan } from '../src/fleetFormations.js'
import { forecast, circuit } from '../src/fleetRoutes.js'
import { Expedition } from '../src/fleetBattle.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'

// Produce a real portable save by playing the domain through one circuit.
// No test-only branches in the game and no writes into a browser's storage.
export function firstCircuit(now = Date.now()) {
  const days = 32
  const s = newFleet(now - 2 * days * capacity - 80 * 60000)
  let seed = 365235
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Repeat the starter patrol to build engineering experience before
  // ordering a full train. Only the normal idle and income paths are used.
  assert(travel(s, 1, false))
  s.pilot.on = true
  for (let i = 0; i < 2 * days; i++) {
    catchUp(s, s.lastAt + capacity)
    if (i === 11) s.pilot.on = false
    collect(s)
    while (s.tickets >= 10) assert(recruit(s, 10, random))
  }
  for (const [id, n] of s.copies.entries()) {
    if (!n) assert(invite(s, id))
    assert(seekLetter(s, id, 0, true))
    accrue(s, s.lastAt + 60000)
    assert(endTrip(s, id)?.fresh)
  }
  collect(s)
  assert.equal(s.lastAt, now)
  for (const id of carIds.slice(3)) assert(unlock(s, 'car', id))
  for (const gun of gunIds) {
    if (!s.lab[gun]) assert(unlock(s, 'gun', gun))
    assert(buildStars(s, 'gun', gun, 5))
  }
  for (const id of carIds) assert(advanceCar(s, id, 9))
  assert(s.wins >= 600)
  assert(travel(s, 1, true))
  const b = new Expedition(s)
  for (let stage = 1; stage <= circuit; stage++) {
    applyPlan(s, forecast(stage))
    b.start()
    assert.equal(b.stage, stage)
    for (let i = 0; i < 60 * (b.limit + 1) && !b.result; i++) b.tick(1 / 60)
    assert(b.result?.win, 'failed to clear stage ' + stage)
    assert.equal(s.best, stage)
  }
  assert(validFleet(s))
  return s
}

// Leave only one automated turret to view each boss long enough
// to telegraph its attack even when replaying the very first five stations.
export function patrol(s) {
  for (const car of s.cars) {
    for (const [i, m] of car.mounts.entries()) {
      if (car.id === 'engine' && i === 0) {
        if (m.gun !== 'burst') assert(install(s, car.id, i, 'burst'))
        if (m.op !== null) assert(assign(s, car.id, i, null))
      } else if (m.gun) assert(install(s, car.id, i, null))
    }
  }
  assert(travel(s, 5, false))
  assert(validFleet(s))
  return s
}
export function archiveFleet(s) {
  const mem = new Map()
  const slot = new FleetSlot({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) })
  assert(slot.persist(s))
  return slot.serialize()
}
