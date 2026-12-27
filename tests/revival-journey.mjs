// Optional long test for the five field cards. Keep the regular unit suite fast.
// Each leg uses the combat simulation and a portable save, including train duels.
import assert from 'node:assert/strict'
import { newFleet, travel, railHonours, goalState, takeGoal } from '../src/fleetState.js'
import { beginLine } from '../src/line.js'
import { crossing } from '../src/lineBattle.js'
import { boardParallel, rejoin } from '../src/crossing.js'
import { Pursuit, recommendedThreat } from '../src/huntBattle.js'
import {
  serviceStop,
  lightHub,
  stops,
  workOrder,
  commission,
  buildWorks,
  bridgePath,
} from '../src/railWorks.js'
import { setItinerary, shortestPaths, hasBit, expressRoutes } from '../src/railNetwork.js'
import { Expedition } from '../src/fleetBattle.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'
import { validFleet, FleetSlot } from '../src/fleetSave.js'
import { archiveFleet } from './journey-fixture.mjs'

function reload(s) {
  assert(validFleet(s))
  const copy = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  assert.deepEqual(copy, s)
  return copy
}

const fps = 30
function playLeg(b) {
  const s = b.s
  for (let frame = 0; frame < fps * (b.limit + 4) && !b.result; frame++) {
    if (b.waiting) assert(b.choose(0))
    b.tick(1 / fps)
    const other = b.ride.incoming
    if (other?.left !== 0 || other.engaged || b.result) continue
    assert(crossing(b, recommendedThreat(s, other.id)))
    const duel = new Pursuit(s, other.id, s.line.duel.level)
    boardParallel(b, duel)
    for (let i = 0; i < fps * 180 && !duel.result; i++) duel.tick(1 / fps)
    assert(duel.result)
    assert(rejoin(b, duel))
  }
  assert(b.result, 'blocked at leg ' + b.leg.serial)
  if (b.result.win && b.freighter) {
    assert.equal(b.freighter.crates, 3)
    assert.equal(b.freighter.perfect, 0)
  }
  return b.result.win
}

function tour(seed) {
  let s = newFleet(Date.UTC(2026, 11, 23) + seed * 13757)
  s.speed = 1 + (seed % 2)
  const pathTo = (id) => shortestPaths(s.network.lines, s.network.at, s.network.bridges)[id]
  let retries = 0

  // Fixed difficulty, safe through the first five crossings. No extra income
  // from the offline timer, workshop, achievements, recruitment or shop.
  function ride(path, risk = false) {
    assert(setItinerary(s, path, risk, true))
    assert(travel(s, 1, false))
    beginLine(s)
    s.line.standby = false
    for (let i = 1; i < path.length; i++) {
      if (s.network.legs >= 4) {
        const order = quoteUpgrade(s, { scope: 'all', reserve: 1000 })
        if (order.items.length) assert(commitUpgrade(s, order))
      }
      const b = new Expedition(s)
      assert.equal(b.leg.from, path[i - 1])
      assert.equal(b.leg.to, path[i])
      const win = playLeg(b)
      s = reload(s)
      if (!win) {
        assert.equal(s.network.at, path[i - 1])
        assert.equal(s.network.plan, null)
        return false
      }
    }
    assert.equal(s.network.plan, null)
    return true
  }

  function buildAndCross(i) {
    const start = s.coins
    for (const part of [1, 2]) assert(buildWorks(s, workOrder(s, i, part)))
    assert.equal(s.coins, start - 320)
    assert(commission(s, i))
    const path = bridgePath(s, i)
    assert.deepEqual(path, expressRoutes[i].slice(0, 2).reverse())
    assert(ride(path))
    assert(hasBit(s.network.express, i))
  }

  assert(lightHub(s, 0))
  for (const stop of [1, 5]) {
    assert.equal(serviceStop(s, 0), stop)
    assert(ride(pathTo(stop)))
  }
  buildAndCross(0)
  assert.equal(s.network.legs, 4)
  for (const id of [2, 3, 4, 6, 7]) assert(ride(pathTo(id)))
  for (const i of [1, 2, 3, 4]) {
    assert(ride(pathTo(0)))
    const [from] = expressRoutes[i]
    assert(ride(pathTo(from)))
    assert(lightHub(s, i))
    assert(ride(Array.from({ length: 8 }, (_, j) => from + j)))
    buildAndCross(i)
  }
  for (const i of expressRoutes.keys()) assert.equal(stops(s, i), 8)
  assert.equal(s.network.bridges, 31)
  assert.equal(s.network.express, 31)

  // A defeat must not consume a gold stamp or require rebuilding the bridge.
  for (const [i, [from, to]] of [...expressRoutes.entries()].reverse()) {
    if (s.network.at !== from) assert(ride(pathTo(from)))
    if (!ride([from, to], true)) {
      assert(!hasBit(s.network.redExpress, i))
      assert.equal(s.network.bridges, 31)
      assert(ride([from, to], true), 'free retry failed at bridge ' + i + ' in run ' + seed)
      retries++
    }
    assert(hasBit(s.network.redExpress, i))
  }
  assert.equal(s.network.redExpress, 31)
  assert.equal(s.draws, 0)
  for (const prize of railHonours) {
    assert(goalState(s, prize).ready)
    assert(takeGoal(s, prize.id))
    assert(!takeGoal(s, prize.id))
    s = reload(s)
    assert(!takeGoal(s, prize.id))
  }
  return { retries, legs: s.network.legs }
}

const seeds = process.argv.includes('--all') ? Array.from({ length: 64 }, (_, i) => i) : [0, 1, 56]
const runs = seeds.map(tour)
const count = (field) => runs.reduce((n, row) => n + row[field], 0)
console.log(
  'PASS',
  seeds.length,
  'tours of 40 stations and 15 stamps · completed legs',
  count('legs'),
  '· free retries',
  count('retries'),
)
