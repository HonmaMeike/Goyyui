// Reproducible opening balance sweep. Keep the default cars, crew and line.
// Only the timetable seed, the watch toggle and the first horn time change.
import assert from 'node:assert/strict'
import { newFleet } from '../src/fleetState.js'
import { beginLine } from '../src/line.js'
import { Expedition } from '../src/fleetBattle.js'
import { assist } from '../src/fleetPilot.js'
import { validFleet } from '../src/fleetSave.js'

const seeds = Array.from({ length: 24 }, (_, n) => 1806258390024 + n * 630553)
const horns = [0, 1.55, 5, 8, 10, 13, 16]
function tryTrip(seed, watch, when) {
  const s = newFleet(seed)
  s.tide.level = 1
  s.pilot.on = watch
  beginLine(s)
  const b = new Expedition(s)
  let low = b.hp
  while (!b.result && b.time < 150) {
    if (when && b.time >= when && !b.tide.horns) b.use('horn')
    if (watch) assist(b)
    b.tick(1 / 60)
    low = Math.min(low, b.hp)
  }
  assert(b.result, 'no result at ' + seed)
  assert.equal(b.tide.horns, Number(!!when))
  assert.equal(b.tide.kills, b.defeated)
  assert(validFleet(s))
  const { win, reward, tide } = b.result
  assert.equal(tide.coins, win ? Math.floor((reward.coins * (when ? 52 : 32)) / 100) : 0)
  assert.equal(tide.stars, win ? 30 : 0)
  assert.equal(tide.alloy, win ? 2 : 0)
  return { win, low, seed }
}
let cleared = 0
const rows = []
for (const watch of [false, true]) {
  for (const at of horns) {
    const trips = seeds.map((seed) => tryTrip(seed, watch, at))
    const wins = trips.filter((t) => t.win).length
    if (!at) assert.equal(wins, seeds.length, 'the recommended no-horn opening must stay viable')
    cleared += wins
    rows.push({
      watch,
      horn: at || 'off',
      wins,
      trials: seeds.length,
      minHP: Math.round(Math.min(...trips.map((t) => t.low))),
      failed: trips
        .filter((t) => !t.win)
        .map((t) => t.seed)
        .join(', '),
    })
  }
}
console.table(rows)
console.log('Cleared', cleared, 'of', rows.length * seeds.length, 'starter trials')
