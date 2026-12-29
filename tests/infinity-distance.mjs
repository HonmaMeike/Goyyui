import { resolveSignal } from '../src/infinity/signals.js'
import { newFleet } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import { regions } from '../src/fleetRoutes.js'
import { marks, perks } from '../src/infinity/catalog.js'
import { trained, startedAt } from './infinity-fixture.mjs'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { beginRun, checkpoint, settle, choosePerk, recommend, choices } from '../src/infinity/run.js'
import assert from 'node:assert/strict'

const report = process.argv.includes('--report')

// Repeat the same loadout and wave sequence with different horn policies.
// Exercise both the opening and a migrated late-game fleet all the way to loss.
function test(s, player, policy) {
  const horn = policy !== 'never'
  const untilTen = policy === 'until-ten'
  const a = s.infinity,
    model = simulation(s),
    prev = { coins: s.coins, stars: s.stars, kills: s.kills }
  const keyed = ['stage', 'cars', 'pilot', 'line', 'tide', 'network'].map((k) => [k, structuredClone(s[k])])
  beginRun(s)
  const totals = []
  let elapsed = 0,
    reported = 0,
    kills = 0
  for (let wave = 1; wave <= 160; wave++) {
    const current = a.run
    const b = new InfinityBattle(model, current, (key) => {
      if (key === 'infTen') reported++
    })
    b.open()
    if (horn && (!untilTen || kills < 10000)) assert(b.use('horn'))
    let peak = 0,
      first = null
    while (!b.result && b.time < 200) {
      b.tick(1 / 60)
      peak = Math.max(peak, b.enemies.length)
      if (first === null && kills < 10000 && kills + b.tide.kills >= 10000)
        first = Math.round(elapsed + b.time)
    }
    assert(b.result)
    assert(peak <= 220)
    kills += b.tide.kills
    elapsed += b.time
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
    // Only publish per-wave readouts. No save data or storage keys belong in
    // the report. The zero-argument benchmark keeps its original JSON schema.
    if (report) {
      const { gate, name, tip, count, burst } = b.plan
      Object.assign(row, {
        horn: b.tide.horns > 0,
        elapsed: Math.round(elapsed),
        first,
        gate,
        route: b.plan.route,
        boss: gate ? b.plan.boss : null,
        horde: b.plan.horde,
        rescue: b.plan.rescue,
        fusions: Object.keys(b.fusions).filter((k) => b.fusions[k]),
        name,
        tip,
        base: count,
        burst,
        region: regions[b.region].name,
        hull: current.hull,
        finish: Math.round((Math.max(0, b.hp) / b.kit.hp) * 10000),
      })
    }
    totals.push(row)
    if (b.result.win) {
      assert(checkpoint(s, b))
      assert.equal(a.run.kills, kills)
      assert(!checkpoint(s, b))
      assert(validFleet(s))
      resolveSignal(s)
      assert.equal(choices(a.run).length, 3)
      assert(validFleet(s))
      const pick = recommend(a.run)
      if (report) {
        Object.assign(row, {
          ready: a.run.hull,
          bank: a.run.bank,
          unbanked: a.run.loose,
          pick: perks[pick].name,
          tactic: perks[pick].text,
          level: a.run.picks[pick] + 1,
        })
      }
      assert(choosePerk(s, pick))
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
    const crossAt = totals.find((t) => t.cumulative >= 10000)?.wave
    assert.equal(a.last.horns, untilTen ? crossAt : horn ? wave : 0)
    assert.equal(a.bestKills, kills)
    assert.equal(a.last.stars, s.stars - prev.stars)
    assert.equal(reported, Number(kills >= 10000))
    for (const [key, value] of keyed) assert.deepEqual(s[key], value)
    if (player === 'veteran') assert(kills > 10000 && a.last.first === 6 && a.last.stars === 340)
    const data = {
      player,
      horn,
      ...(untilTen ? { untilTen } : {}),
      dt: 1 / 60,
      reported,
      peak: Math.max(...totals.map((r) => r.peak)),
      crossAt,
      score: a.last,
      totals,
    }
    return data
  }
  throw new Error('Outlasted test envelope')
}
const data = []
for (const policy of ['never', 'always']) {
  data.push(test(newFleet(startedAt), 'starter', policy))
  data.push(test(trained(), 'veteran', policy))
}
if (report || process.argv.includes('--until-ten')) {
  const hybrid = test(trained(), 'veteran', 'until-ten')
  const always = data.find((x) => x.horn && x.player === 'veteran')
  assert.equal(hybrid.crossAt, always.crossAt)
  // The policies diverge only on the wave after the 10,000th kill.
  assert.deepEqual(hybrid.totals.slice(0, hybrid.crossAt), always.totals.slice(0, hybrid.crossAt))
  assert(hybrid.score.cleared > hybrid.crossAt)
  data.push(hybrid)
}
if (report) console.log(JSON.stringify({ cases: data, marks }))
else if (process.argv.includes('--json')) console.log(JSON.stringify(data, null, 2))
else
  console.table(
    data.map(({ player, horn, untilTen, peak, crossAt, score }) => ({
      player,
      horn: untilTen ? 'until 10k' : horn,
      peak,
      tenThousandAt: crossAt || '—',
      ...score,
    })),
  )
