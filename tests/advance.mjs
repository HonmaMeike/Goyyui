import test from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, clearStage, travel } from '../src/fleetState.js'
import { validFleet, migrateFleet } from '../src/fleetSave.js'
import { dutyInterval, recoverLegacyPatrol } from '../src/fleetOrders.js'
import { afterBattle, catchUp } from '../src/fleetPilot.js'
import { Expedition } from '../src/fleetBattle.js'
import { beginLine, startNext } from '../src/line.js'
import { crossing } from '../src/lineBattle.js'

function fight(s, allow = true) {
  if (s.line.active) startNext(s)
  const b = new Expedition(s)
  for (let i = 0; !b.result && i < 60 * (b.limit + 5); i++) {
    if (b.ride?.incoming) crossing(b, 1, true)
    b.tick(1 / 60)
  }
  assert(b.result)
  const purchase = afterBattle(b, allow)
  assert(validFleet(s))
  return { ...b.result, purchase }
}

test('a stock crew on the railway farms, upgrades and clears its first defeat without enabling duty', () => {
  const s = newFleet(1)
  beginLine(s)
  const crew = structuredClone(s.cars.slice(1))
  const rare = structuredClone([s.lab, s.gear.gun, s.gear.car, s.draws, s.copies])
  for (let i = 1; i < 5; i++) {
    const r = fight(s)
    assert(r.win && !r.purchase)
  }
  assert.equal(s.cars[0].lv, 1)
  const titan = fight(s)
  assert(!titan.win && titan.stage === 5)
  assert.equal(s.stage, 4)
  assert.equal(s.pilot.retryIn, 3)
  for (const n of [2, 1, 0]) {
    const r = fight(s)
    assert(r.win && r.purchase.price > 0)
    assert.equal(s.pilot.retryIn, n)
    assert.equal(s.auto, n === 0)
    assert(s.coins >= s.pilot.reserve)
  }
  assert.equal(s.cars[0].lv, 3)
  assert.equal(s.gear.levels.guard[0], 2)
  assert(fight(s).win)
  assert.equal(s.best, 5)
  assert.equal(s.stage, 6)
  assert(!s.pilot.on)
  assert.deepEqual(s.cars.slice(1), crew)
  assert.deepEqual([s.lab, s.gear.gun, s.gear.car, s.draws, s.copies], rare)
})

function stalled() {
  const s = newFleet(1)
  while (s.stage < 4) clearStage(s)
  assert(!fight(s).win)
  return s
}

test('retry respects the wallet, open menus, manual travel, and explicit opt-outs', () => {
  const s = stalled()
  assert(!fight(s, false).purchase)
  s.coins = 0
  assert(!fight(s).purchase)
  s.coins = 5000
  s.pilot.priority = 'off'
  assert(!fight(s).purchase)
  assert(s.auto)
  s.pilot.retry = false
  assert(!fight(s).win)
  assert.equal(s.pilot.retryIn, 0)
  for (let i = 0; i < 4; i++) assert(!fight(s).purchase)
  assert.equal(s.stage, 3)
  const fixed = stalled()
  assert(travel(fixed, 2))
  for (let i = 0; i < 4; i++) assert(!fight(fixed).purchase)
  assert.equal(fixed.stage, 2)
  assert.equal(fixed.pilot.retryIn, 0)
  assert(!fixed.auto)
})

test('a weak patrol can retreat again while a fixed stop stays fixed', () => {
  const s = newFleet(1)
  assert(travel(s, 100))
  clearStage(s)
  assert(!fight(s).win)
  assert.equal(s.stage, 100)
  assert.equal(s.pilot.retryIn, 0)
  assert(travel(s, 450))
  assert(!fight(s).win)
  assert.equal(s.stage, 450)
  assert.equal(s.best, 100)
  assert.equal(s.pilot.retryIn, 0)
  assert(travel(s, 100000, true))
  assert(!fight(s).win)
  assert.equal(s.stage, 100)
  assert.equal(s.pilot.retryIn, 3)
  assert(!fight(s).win)
  assert.equal(s.stage, 80)
  assert.equal(s.pilot.retryIn, 3)
})

test('legacy recovery is narrowly scoped and never re-enables closed orders', () => {
  const s = stalled()
  s.pilot.priority = 'off'
  s.pilot.retryIn = 0
  const next = recoverLegacyPatrol(s)
  assert.equal(next.pilot.retryIn, 3)
  assert(!next.pilot.on)
  assert.equal(next.pilot.priority, 'off')
  assert.equal(s.pilot.retryIn, 0)
  const { infinity, bell, ...old } = s
  assert(!validFleet(migrateFleet({ ...old, format: 16, bell })))
  assert.deepEqual(migrateFleet({ ...old, format: 15 }), next)
  // Format 16 already supports stopped patrols. Do not reinterpret these orders.
  assert.deepEqual(migrateFleet({ ...old, format: 16 }), s)
  assert(!validFleet(migrateFleet({ ...old, format: 16, infinity })))
  assert.equal(migrateFleet(s), s)
  assert.equal(migrateFleet(next), next)
  for (const patch of [{ on: true }, { retry: false }, { retryIn: 2 }, { loss: null }]) {
    const other = { ...s, pilot: { ...s.pilot, ...patch } }
    assert.equal(recoverLegacyPatrol(other), other)
  }
  assert(travel(s, 2))
  assert.equal(recoverLegacyPatrol(s), s)
})

test('offline retry requires both duty and permission, charges each upgrade once and handles skipped stops', () => {
  const s = stalled()
  const now = () => s.lastAt + 3 * dutyInterval
  assert.equal(catchUp(s, now()).report, null)
  s.pilot.on = true
  s.pilot.offline = false
  assert.equal(catchUp(s, now()).report, null)
  assert.equal(s.pilot.retryIn, 3)
  s.pilot.offline = true
  const before = s.coins
  const { report } = catchUp(s, now())
  assert.equal(report.upgrades, 3)
  assert.equal(s.coins, before + report.coins - report.spent)
  assert(s.auto && validFleet(s))
  assert.equal(catchUp(s, s.lastAt).report, null)
  const jump = newFleet(1)
  jump.pilot.on = true
  assert(travel(jump, 3, true))
  const r = catchUp(jump, jump.lastAt + dutyInterval).report
  assert.equal(r.to, 3)
  assert.equal(r.wins, 1)
  assert(validFleet(jump))
  assert(travel(jump, 99999, true))
  catchUp(jump, jump.lastAt + dutyInterval)
  assert.equal(jump.stage, 3)
  assert.equal(jump.pilot.loss.stage, 99999)
  assert.equal(jump.pilot.retryIn, 3)
  assert(validFleet(jump))
})
