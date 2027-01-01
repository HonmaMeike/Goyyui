import test from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, clearStage, travel, stagePrize, stats } from '../src/fleetState.js'
import { lastStop, parseStage, startOf, validStage } from '../src/fleetRoutes.js'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import { beginLine, nextLeg } from '../src/line.js'
import { Expedition } from '../src/fleetBattle.js'
import { afterBattle } from '../src/fleetPilot.js'
import { estimate, forecastBattle } from '../src/itinerary.js'
import { archiveFleet } from './journey-fixture.mjs'

const max = Number.MAX_SAFE_INTEGER
const restore = (s) => new FleetSlot(null).parse(archiveFleet(s)).value.run.data
function fight(s) {
  const b = new Expedition(s)
  for (let i = 0; !b.result && i < 6000; i++) b.tick(1 / 60)
  assert(b.result)
  afterBattle(b, false)
  return b.result
}

test('only positive safe integers can become a stage, without partial updates', () => {
  const s = newFleet(1)
  const before = structuredClone(s)
  for (const value of [0, -2, NaN, Infinity, 1.5, '4', max + 1, true, null]) {
    assert(!validStage(value))
    assert(!travel(s, value))
    assert(!validFleet({ ...s, stage: value }))
  }
  for (const value of ['', '   ', '-2', '+5', '1e3', '1.5', '0x10', '1 2', '0', String(max + 1)])
    assert.equal(parseStage(value), null)
  assert.equal(parseStage(' 00095 '), 95)
  assert.equal(parseStage(String(max)), max)
  assert(!travel(s, 8, 1))
  assert.deepEqual(s, before)
  assert(!validFleet({ ...s, best: 10 }))
  const old = { ...s, format: 15 }
  delete old.bell
  delete old.infinity
  assert(!validFleet(migrateFleet({ ...old, stage: 5 })))
  assert(!validFleet(migrateFleet({ ...old, wins: 1, best: 5 })))
})

test('forecast and stage selection preserve an active itinerary and never pay a reward', () => {
  const s = newFleet(1)
  beginLine(s)
  const before = structuredClone(s)
  const b = new Expedition(s)
  assert(!b.jump(19, false))
  const boss = forecastBattle(s, nextLeg(s), 25)
  assert(boss.boss)
  assert(boss.wave.some((e) => e.kind === 'queen'))
  assert(!boss.won)
  assert(forecastBattle(s, nextLeg(s), 1).won)
  assert.deepEqual(s, before)
  assert(travel(s, 4, true))
  assert.deepEqual(s, { ...before, stage: 4 })
  assert.deepEqual(restore(s), s)
  const result = fight(s)
  assert(result.win)
  assert.equal(result.engineering, 17)
  assert.equal(s.network.legs, 1)
  assert.equal(s.network.log[0].stage, 4)
  assert.equal(s.wins, 1)
  assert.equal(s.best, 4)
  assert.equal(s.stage, 5)
  assert.deepEqual(restore(s), s)
})

test('a record pays exactly one stop, fixed repeats and skipped stops pay patrol loot', () => {
  const s = newFleet(1)
  const before = structuredClone(s)
  assert(travel(s, 100))
  const prize = stagePrize(s, 100)
  assert.deepEqual(clearStage(s), prize)
  assert.equal(s.stage, 100)
  assert.equal(s.best, 100)
  assert.equal(s.wins, 1)
  for (const k of ['coins', 'stars', 'tickets']) assert.equal(s[k], before[k] + prize[k])
  const freight = structuredClone(s.freight)
  assert.equal(clearStage(s).tickets, 0)
  assert(travel(s, 50, true))
  assert.equal(clearStage(s).stars, 0)
  assert.deepEqual(s.freight, freight)
  assert.equal(s.best, 100)
  assert.equal(s.stage, 51)
  assert.equal(lastStop(s), 101)
  assert.deepEqual(restore(s), s)
})

test('an extreme jump can fail and retain its loss report without raising the record or income', () => {
  const s = newFleet(1)
  beginLine(s)
  const before = structuredClone(s)
  assert(travel(s, max, true))
  assert.deepEqual(restore(s), s)
  assert(!fight(s).win)
  assert.equal(s.pilot.loss.stage, max)
  assert.equal(s.stage, 1)
  for (const key of ['best', 'wins', 'stars', 'coins', 'tickets', 'bank']) assert.equal(s[key], before[key])
  assert.equal(stats(s).perMin, stats(before).perMin)
  assert.equal(s.network.legs, 0)
  assert.deepEqual(restore(s), s)
})

test('auto itineraries forecast from the selected stage and saturate at the numeric boundary', () => {
  const s = newFleet(1)
  const path = [0, nextLeg(s).to, 0]
  const forecast = (difficulty, advance) => estimate(s, { path, difficulty, advance, risk: false, step: 2 })
  assert.equal(forecast(95, true).stage, 96)
  assert.equal(forecast(95, false).stage, 95)
  assert.equal(forecast(max, true).stage, max)
  assert.equal(startOf(max), max)
  assert(travel(s, max, true))
  assert.equal(clearStage(s).coins, max)
  assert.equal(s.stage, max)
  assert.equal(lastStop(s), max)
  assert.equal(stats(s).perMin, max)
  assert.deepEqual(restore(s), s)
})

test('changing the ticket invalidates the old fight without settling a second leg or replaying the radio', () => {
  const s = newFleet(1)
  beginLine(s)
  const b = new Expedition(s)
  for (let i = 0; !b.answered && i < 1200; i++) b.tick(1 / 60)
  assert(b.answered && !b.result)
  const pick = b.leg.pick
  assert(pick >= 0)
  const before = structuredClone(s)
  assert(travel(s, 95))
  b.finish(true)
  assert.equal(b.result, null)
  assert.equal(b.stage, 95)
  assert.equal(b.leg.pick, pick)
  assert.deepEqual(s, { ...before, stage: 95, auto: false })
  assert.deepEqual(restore(s), s)
})
