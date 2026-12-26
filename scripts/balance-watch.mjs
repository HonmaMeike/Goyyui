// Compare a single 12-hour absence with the same time queried in five-minute
// steps. Never top up the wallet, grant unlocks or import a stronger train.
import assert from 'node:assert/strict'
import { newFleet, capacity } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import { selectGiant } from '../src/cataclysm/records.js'
import { toggleStep } from '../src/cataclysm/duty.js'
import { catchUp } from '../src/fleetPilot.js'
import { beginLine } from '../src/line.js'
import { dutyInterval } from '../src/fleetOrders.js'

const samples = Number(process.argv[2] || 8)
assert(Number.isInteger(samples) && samples >= 1 && samples <= 128)
const policies = ['off', 'even', 'engine', 'custom']
const ticks = capacity / dutyInterval

function trial(key, seed) {
  const start = Date.UTC(2026, 11, 26) + seed * 173053
  const s = newFleet(start)
  s.pilot.on = true
  assert(selectGiant(s, 0))
  s.tempest.loop = true
  if (key === 'custom') {
    for (const step of ['coach', 'crew', 'engine']) toggleStep(s, step)
  } else s.pilot.priority = key
  beginLine(s)
  assert(validFleet(s))
  const single = structuredClone(s)
  const { report } = catchUp(single, start + capacity)
  assert.equal(report.wins + report.losses, ticks)
  let first, all, collected
  for (let t = 1; t <= ticks; t++) {
    const now = start + t * dutyInterval
    const { report: r } = catchUp(s, now)
    assert.equal(r.wins + r.losses, 1)
    assert.equal(s.lastAt, now)
    assert(validFleet(s))
    if (s.tempest.wins[0]) first ??= t
    if (s.tempest.wins.every(Boolean)) all ??= t
    if (s.tempest.artifacts === 63) collected ??= t
    assert.equal(s.cars.length, 3)
    assert(!s.tempest.depth.some(Boolean))
  }
  assert.equal(first, 5)
  // away and report describe only the latest span. The durable state,
  // including inventory, earned components and pity, must be identical.
  for (const run of [s, single]) {
    run.pilot.away = null
    delete run.tempest.report
  }
  assert.deepEqual(s, single)
  return {
    all,
    collected,
    wins: report.wins,
    best: s.best,
    head: s.cars[0].lv,
    finals: s.tempest.wins.reduce((a, b) => a + b, 0),
    types: s.tempest.artifacts.toString(2).replaceAll('0', '').length,
    spent: report.spent,
    coins: s.coins,
  }
}
function range(values) {
  const kept = values.filter(Number.isFinite)
  if (!kept.length) return '—'
  const min = Math.min(...kept),
    max = Math.max(...kept)
  return (min === max ? String(min) : min + '–' + max) + (kept.length < values.length ? '*' : '')
}
const result = []
for (const key of policies) {
  const rows = Array.from({ length: samples }, (_, i) => trial(key, i))
  const stats = Object.fromEntries(Object.keys(rows[0]).map((k) => [k, range(rows.map((r) => r[k]))]))
  result.push({
    policy: key,
    ...stats,
    cleared: rows.filter((r) => r.all).length,
    complete: rows.filter((r) => r.collected).length,
  })
}
console.log(
  'First clear of all six giants and first complete collection in five-minute steps. * excludes incomplete runs.',
)
console.table(result)
console.log(
  'PASS',
  policies.length * samples,
  'pairs of identical starter saves,',
  2 * ticks * policies.length * samples,
  'offline battles',
)
