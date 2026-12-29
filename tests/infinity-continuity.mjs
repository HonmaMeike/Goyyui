import { resolveSignal } from '../src/infinity/signals.js'
import assert from 'node:assert/strict'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { newFleet } from '../src/fleetState.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { marks } from '../src/infinity/catalog.js'
import {
  beginRun,
  checkpoint,
  choices,
  choosePerk,
  recommend,
  settle,
  wavePlan,
} from '../src/infinity/run.js'
import { archiveFleet } from './journey-fixture.mjs'
import { trained, startedAt } from './infinity-fixture.mjs'

// Optional soak test. Alternate small cash-outs and long runs on the same
// two saves. Cross the real serialization boundary before and after drafts,
// and after each settlement, so stale references cannot prop up the next wave.
const plans = [
  [1, 1, 2, 3, 4, 4, 5, 8, 6, 9, 10, 20, 7, 8, 10, 7, 5, 6, 1, 2],
  [1, 5, 1, 6, 10, 26, 5, 22, 24, 30, 8, 23, 9, 24, 3, 15, 32, 35, 7, 1],
]
const rates = [60, 30, 45, 75]
const unchanged = [
  'stage',
  'cars',
  'pilot',
  'line',
  'network',
  'tide',
  'arena',
  'auto',
  'best',
  'wins',
  'speed',
]

function test(initial, veteran, trips) {
  let reloads = 0
  function reload(state) {
    assert(validFleet(state))
    const restored = new FleetSlot(null).parse(archiveFleet(state)).value.run.data
    assert.deepEqual(restored, state)
    reloads++
    return restored
  }
  let s = reload(initial)
  const history = []
  const seeds = new Set()
  let most = 0,
    coins = 0,
    kills = 0,
    stars = 0,
    alloy = 0,
    first = 0,
    peak = 0
  for (const [j, horizon] of trips.entries()) {
    const start = beginRun(s)
    assert(!seeds.has(start.seed))
    seeds.add(start.seed)
    let cleared = 0,
      runKills = 0,
      loose = 0,
      bank = 0,
      bonus = 0,
      lost = false
    for (let w = 1; w <= horizon; w++) {
      s = reload(s)
      const run = s.infinity.run
      assert(run && !run.draft)
      const plan = wavePlan(run)
      assert.equal(plan.wave, w)
      const battle = new InfinityBattle(simulation(s), run, () => {})
      battle.open()
      const horn = (j + w) % 3 !== 0
      if (horn) {
        assert(battle.use('horn'))
        assert(!battle.use('horn'))
      }
      const dt = 1 / rates[(j + w) % rates.length]
      while (!battle.result && battle.time < 198) {
        battle.tick(dt)
        peak = Math.max(peak, battle.enemies.length)
        assert(peak <= 220)
      }
      assert(battle.result, 'No result on wave ' + w)
      assert.equal(battle.tide.horns, Number(horn))
      runKills += battle.tide.kills
      if (!battle.result.win) {
        lost = true
        assert(!checkpoint(s, battle))
        assert(settle(s, battle))
        assert(!settle(s, battle))
        break
      }
      cleared++
      assert(checkpoint(s, battle))
      assert(!checkpoint(s, battle))
      s = reload(s)
      resolveSignal(s)
      const hand = choices(s.infinity.run)
      loose += plan.prize + (horn ? 24 : 0)
      if (horn) bonus += 24
      if (w % 5 === 0) {
        bank += loose
        loose = 0
      }
      s = reload(s)
      const draft = s.infinity.run
      assert.deepEqual(choices(draft), hand)
      assert.equal(draft.bank, bank)
      assert.equal(draft.loose, loose)
      if (w === horizon) {
        assert(settle(s))
        assert(!settle(s))
      } else {
        const pick = j % 4 === 1 ? hand[(w + j) % hand.length] : recommend(draft)
        assert(choosePerk(s, pick))
        assert(!choosePerk(s, pick))
      }
    }
    s = reload(s)
    const record = s.infinity
    assert.equal(record.run, null)
    assert(!settle(s))
    const receipt = record.last
    assert.equal(record.runs, j + 1)
    assert.equal(receipt.lost, lost)
    assert.equal(receipt.kills, runKills)
    assert.equal(receipt.cleared, cleared)
    assert.equal(receipt.coins, bank + (lost ? Math.floor(loose / 2) : loose))
    const unlocked = marks.filter(([at]) => at > most && at <= runKills)
    assert.equal(receipt.first, unlocked.length)
    assert.equal(
      receipt.stars,
      unlocked.reduce((total, mark) => total + mark[1], 0),
    )
    const { wins, saved } = receipt.fate
    assert.equal(
      receipt.alloy,
      Math.floor(cleared / 5) +
        saved +
        wins.decay +
        2 * wins.whale +
        3 * wins.night +
        unlocked.reduce((total, mark) => total + mark[2], 0),
    )
    most = Math.max(most, runKills)
    stars += receipt.stars
    coins += receipt.coins
    alloy += receipt.alloy
    kills += runKills
    first += receipt.first
    assert.equal(record.bestKills, most)
    assert.equal(record.claimed, first)
    assert.equal(s.coins, initial.coins + coins)
    assert.equal(s.stars, initial.stars + stars)
    assert.equal(s.freight.alloy, initial.freight.alloy + alloy)
    assert.equal(s.kills, initial.kills + kills)
    for (const key of unchanged) assert.deepEqual(s[key], initial[key], key)
    history.push({
      run: j + 1,
      kills: runKills,
      cleared,
      lost,
      first: receipt.first,
      bonus,
      coins: receipt.coins,
    })
  }
  return { veteran, runs: history.length, first, peak, most, kills, stars, coins, alloy, reloads, history }
}

const results = [test(newFleet(startedAt), false, plans[0]), test(trained(), true, plans[1])]
assert(results.some((row) => row.history.some((run) => run.lost)))
assert.equal(results[1].first, marks.length)
console.log(JSON.stringify(results, null, 2))
