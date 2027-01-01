// Opening route comparison, independent of the campaign's fixed-seed tests.
// No purchases outside the wallet. All trains pass parallel challenges and
// continue down the recommended route. Rescues are a separate mode.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { newFleet, stats, travel } from '../src/fleetState.js'
import { gearTickets, supply } from '../src/fleetGear.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'
import { bestFit } from '../src/autoFit.js'
import { validFleet, FleetSlot } from '../src/fleetSave.js'
import { beginLine, startNext } from '../src/line.js'
import { Expedition } from '../src/fleetBattle.js'
import { crossing } from '../src/lineBattle.js'
import { afterBattle, assist, catchUp } from '../src/fleetPilot.js'
import { dutyInterval } from '../src/fleetOrders.js'

const opening = Date.UTC(2026, 11, 28)
const seeds = Array.from({ length: 16 }, (_, i) => opening + i * 630553)
const trips = 24
function prepare(seed, mode, plan = true) {
  const s = newFleet(seed)
  const rare = [s.stars, s.vouchers, s.tickets]
  if (mode === 'stock') s.pilot.priority = 'off'
  if (mode === 'quick') {
    const tickets = gearTickets(s)
    const coins = s.coins
    assert(commitUpgrade(s, quoteUpgrade(s, { scope: 'all' })))
    assert(s.coins >= 0 && s.coins < coins)
    assert.deepEqual([s.stars, s.vouchers, s.tickets, gearTickets(s)], [...rare, tickets])
  }
  if (mode === 'fit') {
    // Two normal five-pulls. The player's seed determines the actual rolls.
    let next = seed >>> 0
    const draw = () => (next = (Math.imul(next, 1664525) + 1013904223) >>> 0) / 2 ** 32
    const tickets = gearTickets(s)
    for (const pool of ['car', 'gun']) assert.equal(supply(s, pool, 5, draw).length, 5)
    assert.equal(gearTickets(s), tickets - 10)
    bestFit(s)
    assert(commitUpgrade(s, quoteUpgrade(s, { scope: 'all' })))
    bestFit(s)
    assert(s.coins >= 0)
    assert.deepEqual([s.stars, s.vouchers, s.tickets], rare)
  }
  assert(validFleet(s))
  if (plan) beginLine(s)
  return s
}
function finish(b, hz = 60) {
  for (let i = 0; !b.result && i < hz * (b.limit + 5); i++) {
    if (b.ride?.incoming) crossing(b, 1, true)
    assist(b)
    b.tick(1 / hz)
  }
  assert(b.result, 'unfinished stage ' + b.stage)
}
function run(seed, mode) {
  const s = prepare(seed, mode)
  const dps = Math.round(stats(s).dps)
  const legs = []
  let purchases = 0
  for (let n = 0; n < trips; n++) {
    assert(startNext(s))
    const b = new Expedition(s)
    finish(b)
    const paid = afterBattle(b, true)
    if (paid) {
      assert(paid.price > 0 && s.coins >= s.pilot.reserve)
      purchases++
    }
    assert(validFleet(s))
    legs.push(b.result.win ? b.stage : -b.stage)
  }
  if (mode === 'stock') assert.equal(purchases, 0)
  console.log(JSON.stringify({ seed, mode, dps, legs, best: s.best, purchases, cars: s.cars.length }))
}
function absence(seed, priority) {
  const s = prepare(seed, 'stock')
  Object.assign(s.pilot, { priority, on: true })
  const { report } = catchUp(s, seed + dutyInterval * 144)
  assert(validFleet(s))
  assert.equal(report.wins + report.losses, 144)
  const settled = structuredClone(s)
  assert.equal(catchUp(s, s.lastAt).report, null)
  assert.deepEqual(s, settled)
  console.log(
    JSON.stringify({
      seed,
      mode: 'offline-' + priority,
      best: s.best,
      wins: report.wins,
      purchases: report.upgrades,
    }),
  )
}
// Check standalone stage selection under the captain's full assistance. Every
// trip starts from a new copy, so failed runs do not buy an upgrade mid-sample.
function selected(s, stage, threat, hz = 60) {
  assert(!s.network.plan && s.line.auto)
  assert(travel(s, stage))
  Object.assign(s.tide, { level: threat, limit: 0 })
  s.pilot.on = true
  beginLine(s)
  const b = new Expedition(s)
  assert.equal(b.stage, stage)
  assert.equal(b.tide?.level ?? 0, threat)
  assert.equal(b.kit.dps, stats(s).dps)
  const wallet = structuredClone([s.coins, s.stars, s.cars, s.draws, s.best])
  finish(b, hz)
  assert.equal(b.tide?.horns ?? 0, 0)
  assert(validFleet(s))
  if (!b.result.win) assert.deepEqual([s.coins, s.stars, s.cars, s.draws, s.best], wallet)
  return {
    dps: Math.round(b.kit.dps),
    win: b.result.win,
    kills: b.defeated,
    seconds: Number(b.time.toFixed(2)),
    hull: Math.round(b.hp),
  }
}
function dispatchTrials() {
  const lastLight = readFileSync(new URL('./fixtures/rail-fleet-1.9.0.json', import.meta.url), 'utf8')
  for (const mode of ['stock', 'quick', 'fit', 'legacy']) {
    // The 1.9.0 fixture has its own line, passengers, investments and history.
    const profiles =
      mode === 'legacy'
        ? [new FleetSlot(null).parse(lastLight).value.run.data]
        : seeds.map((seed) => prepare(seed, mode, false))
    for (const [stage, threat] of [
      ...[1, 3, 5, 8, 10, 15, 25, 35, 50].map((stage) => [stage, 0]),
      ...[1, 2, 3, 4, 5].map((level) => [1, level]),
    ]) {
      const trials = profiles.map((s, index) => ({
        seed: mode === 'legacy' ? null : seeds[index],
        ...selected(structuredClone(s), stage, threat),
      }))
      const wins = trials.filter((trial) => trial.win).length
      if (stage === 1 && threat <= 1) assert.equal(wins, trials.length)
      if (mode === 'stock' && (stage >= 25 || threat >= 4)) assert.equal(wins, 0)
      console.log(JSON.stringify({ mode, stage, threat, wins, trials }))
    }
  }
}
// Run the same fresh departures with a different simulation step. The
// outcome is measured independently of the frame rate on any one device.
function timingTrials() {
  for (const hz of [30, 45, 60, 90, 120]) {
    for (const [stage, mode] of [
      [3, 'stock'],
      [5, 'stock'],
      [5, 'quick'],
      [8, 'quick'],
    ]) {
      const trials = seeds.map((seed) => ({ seed, ...selected(prepare(seed, mode, false), stage, 0, hz) }))
      const wins = trials.filter((trial) => trial.win).length
      console.log(JSON.stringify({ hz, stage, mode, wins, trials }))
    }
  }
}
if (process.argv.includes('--timing')) timingTrials()
else if (process.argv.includes('--select')) dispatchTrials()
else if (process.argv.includes('--offline')) {
  for (const seed of seeds.slice(0, 4)) for (const priority of ['off', 'recovery']) absence(seed, priority)
} else {
  for (const seed of seeds) for (const mode of ['stock', 'default', 'fit']) run(seed, mode)
}
