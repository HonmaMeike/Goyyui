import { newFleet } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import { trained, startedAt } from './infinity-fixture.mjs'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { beginRun, checkpoint, settle, choosePerk, recommend, choices } from '../src/infinity/run.js'
import assert from 'node:assert/strict'
// Repeat the same loadout and wave sequence with two different horn policies.
// Exercise both the opening and a migrated late-game fleet all the way to loss.
function test(s, player, horn) {
  const a = s.infinity,
    model = simulation(s),
    prev = { coins: s.coins, stars: s.stars, kills: s.kills }
  const keyed = ['stage', 'cars', 'pilot', 'line', 'tide', 'network'].map((k) => [
    k,
    structuredClone(s[k]),
  ])
  beginRun(s)
  const totals = []
  let reported = 0,
    kills = 0
  for (let wave = 1; wave <= 160; wave++) {
    const current = a.run
    const b = new InfinityBattle(model, current, (key) => {
      if (key === 'infTen') reported++
    })
    b.open()
    if (horn) assert(b.use('horn'))
    let peak = 0
    while (!b.result && b.time < 200) {
      b.tick(1 / 60)
      peak = Math.max(peak, b.enemies.length)
    }
    assert(b.result)
    assert(peak <= 220)
    kills += b.tide.kills
    const row = {
      wave,
      scene: b.region,
      count: b.tide.total,
      peak,
      win: b.result.win,
      seconds: Math.round(b.time * 100) / 100,
      kills: b.tide.kills,
      cumulative: kills,
    }
    totals.push(row)
    if (b.result.win) {
      assert(checkpoint(s, b))
      assert.equal(a.run.kills, kills)
      assert(!checkpoint(s, b))
      assert.equal(choices(a.run).length, 3)
      assert(validFleet(s))
      assert(choosePerk(s, recommend(a.run)))
      assert(validFleet(s))
      continue
    }
    assert(!checkpoint(s, b))
    assert(settle(s, b))
    assert.equal(settle(s, b), null)
    assert(validFleet(s))
    assert.equal(s.coins, prev.coins + a.last.coins)
    assert.equal(s.kills, prev.kills + kills)
    assert.equal(a.last.kills, kills)
    assert.equal(a.last.horns, horn ? wave : 0)
    assert.equal(a.bestKills, kills)
    assert.equal(a.last.stars, s.stars - prev.stars)
    assert.equal(reported, Number(kills >= 10000))
    for (const [key, value] of keyed) assert.deepEqual(s[key], value)
    if (player === 'veteran') assert(kills > 10000 && a.last.first === 6 && a.last.stars === 340)
    const data = {
      player,
      horn,
      dt: 1 / 60,
      reported,
      peak: Math.max(...totals.map((r) => r.peak)),
      crossAt: totals.find((t) => t.cumulative >= 10000)?.wave,
      score: a.last,
      totals,
    }
    return data
  }
  throw new Error('Outlasted test envelope')
}
const data = []
for (const horn of [false, true]) {
  data.push(test(newFleet(startedAt), 'starter', horn))
  data.push(test(trained(), 'veteran', horn))
}
if (process.argv.includes('--json')) console.log(JSON.stringify(data, null, 2))
else
  console.table(
    data.map(({ player, horn, peak, crossAt, score }) => ({
      player,
      horn,
      peak,
      tenThousandAt: crossAt || '—',
      ...score,
    })),
  )
