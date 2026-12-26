// Compare tactics on the same locomotive, hardware, and crew without
// resetting hull, repair, or cannon cooldowns between contracts.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { Pursuit, recommendedThreat } from '../src/huntBattle.js'
import { Expedition } from '../src/fleetBattle.js'
import { boardParallel, rejoin } from '../src/crossing.js'
import { beginLine } from '../src/line.js'
import { rivals, tactics } from '../src/huntData.js'

const raw = readFileSync(new URL('../tests/fixtures/rail-fleet-0.7.1.json', import.meta.url), 'utf8')
const old = new FleetSlot(null).parse(raw).value.run.data
const rates = [8, 20, 24, 30, 35, 40, 48, 50, 56, 60, 64, 72, 80, 90, 120, 144]

function run(tactic, rate) {
  const s = structuredClone(old)
  beginLine(s)
  const road = new Expedition(s)
  s.hunt.tactic = tactic
  let cargo = 0,
    lost = 0,
    wins = 0
  const levels = []
  for (const [id, rival] of rivals.entries()) {
    const level = recommendedThreat(s, id)
    levels.push(level)
    s.line.duel = { id, level, state: 'active' }
    road.ride.incoming = { id, name: rival.name, engaged: true, left: 0 }
    const battle = new Pursuit(s, id, level)
    boardParallel(road, battle)
    assert(battle.assist)
    assert(Math.abs(battle.hp - road.hp) < 0.001)
    assert.equal(battle.cool.pulse, road.cool.pulse)
    assert.equal(battle.cool.repair, road.cool.repair)
    // Use the game loop's per-frame subdivisions. These are simulated
    // refresh rates, independent of GPU performance on the test machine.
    for (let f = 0; !battle.result && f <= (battle.limit + 1) * rate; f++) {
      for (let t = 1 / rate; t > 0 && !battle.result; t -= 1 / 60) battle.tick(Math.min(t, 1 / 60))
    }
    assert(battle.result)
    assert(rejoin(road, battle))
    road.refit()
    assert(validFleet(s))
    assert.equal(road.cool.pulse, battle.cool.pulse)
    lost += battle.result.lost
    if (!battle.result.win) break
    wins++
    if (battle.result.loot.cargo) cargo++
  }
  return { wins, cargo, lost, levels, hp: Math.round(road.hp) }
}

const results = tactics.map(([name], tactic) => {
  const rows = rates.map((rate) => run(tactic, rate))
  const clear = rows.filter((row) => row.wins === rivals.length)
  const exemplar = clear[0]
  if (exemplar) {
    for (const row of rows) assert.deepEqual(row.levels, exemplar.levels.slice(0, row.levels.length))
  }
  return {
    name,
    sweeps: clear.length,
    fullCargo: clear.filter((row) => row.cargo === rivals.length).length,
    noCarDisabled: clear.filter((row) => row.lost === 0).length,
    lowestHpOnClear: clear.length ? Math.min(...clear.map((row) => row.hp)) : null,
    contracts: exemplar?.levels.join(' / ') || '—',
  }
})
console.log('Seven cars, six rolling contracts,', rates.length, 'frame schedules per tactic')
console.table(results)
assert(results.some((result) => result.sweeps === rates.length))
