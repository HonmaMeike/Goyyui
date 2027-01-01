// Optional balance report. Run with node tests/balance-sweep.mjs [frames per second].
// Same seed, formation, wallet and controls for each pair of captains. No
// bonus supplies, manual interrupts or replays of a bad outcome.
import assert from 'node:assert/strict'
import { validFleet, FleetSlot } from '../src/fleetSave.js'
import { stats } from '../src/fleetState.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'
import { completeLeg } from '../src/bell/order.js'
import { launch, starter, tickTo, lastLight } from './bell-fixture.mjs'
import { outfitForDeparture } from './gear-fixture.mjs'
import { watchTrain } from './relic-fixture.mjs'

const fps = Number(process.argv[2] || 45)
assert([30, 45, 60, 90, 120].includes(fps))
const trials = 16
const original = () => new FleetSlot(null).parse(lastLight).value.run.data
const refit = () => {
  const s = original()
  const cash = s.coins
  assert(commitUpgrade(s, quoteUpgrade(s, { scope: 'slots' })))
  assert(s.coins < cash)
  return s
}
const scenarios = [
  ['stock', starter, 20],
  ['quick', () => outfitForDeparture(starter()), 40],
  ['watch161', watchTrain, 60],
]
function trial(s, level, policy, i) {
  s.network.seed = 914 + i
  const route = i % 2 ? 'gun' : 'light'
  Object.assign(s.bell, { auto: true, policy, level, route })
  assert(validFleet(s))
  const wallet = (s) => [s.coins, s.stars, s.freight.alloy, s.bell.saved]
  const opening = wallet(s)
  const hull = []
  for (let leg = 1; leg <= 5; leg++) {
    const b = launch(s)
    assert.equal(b.bell.leg, leg)
    tickTo(b, (b) => !!b.result, 1 / fps)
    hull.push(Math.round((100 * b.hp) / b.kit.hp))
    const receipt = completeLeg(s, b)
    assert(receipt)
    assert(validFleet(s))
    if (!receipt.last) assert.deepEqual(wallet(s), opening)
    if (!receipt.win) {
      assert.equal(s.bell.run.leg, leg)
      return { route, failed: leg, hull }
    }
    if (leg === 5) {
      assert.equal(receipt.last.route, route)
      assert.equal(s.bell.saved, receipt.last.boarded)
      return { route, saved: s.bell.saved, hull }
    }
  }
}
function series(name, source, policy, level) {
  const model = source()
  const dps = Math.round(stats(model).dps)
  const trips = Array.from({ length: trials }, (_, i) => trial(structuredClone(model), level, policy, i))
  const wins = trips.filter((t) => t.saved)
  const report = {
    name,
    level,
    dps,
    policy,
    fps,
    trials,
    wins: wins.length,
    light: wins.filter((w) => w.route === 'light').length,
    gun: wins.filter((w) => w.route === 'gun').length,
    saved: [20, 40, 60].map((n) => wins.filter((w) => w.saved === n).length),
    lossesByLeg: [1, 2, 3, 4, 5].map((n) => trips.filter((t) => t.failed === n).length),
  }
  console.log(JSON.stringify(report))
  return report
}
const success = []
for (const [name, source, target] of scenarios) {
  const normal = series(name, source, 'watch', 1)
  assert.equal(normal.saved[target / 20 - 1], normal.wins)
  assert(normal.wins >= trials * 0.75, 'inaccessible first rescue for ' + name)
  const risk = series(name, source, 'all', 1)
  assert.equal(risk.wins, risk.saved[2])
  success.push(risk.wins)
}
assert(success[0] < success[1] && success[1] <= success[2], 'early upgrades should help the last call')
assert(success[0] <= trials / 2 && success[2] >= trials * 0.75)
const veteran = series('old-save', original, 'all', 5)
const mounts = series('refit', refit, 'all', 5)
assert(mounts.wins >= veteran.wins && mounts.wins >= trials * 0.75)
