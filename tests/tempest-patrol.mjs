// Full 12h patrol vs. repeated reloads. A checkpoint changes the reporting
// period but cannot change matching, loot, ranks, expenses or combat results.
import assert from 'node:assert/strict'
import { newFleet, capacity } from '../src/fleetState.js'
import { validFleet, FleetSlot } from '../src/fleetSave.js'
import { catchUp } from '../src/fleetPilot.js'
import { beginLine } from '../src/line.js'
import { dutyInterval } from '../src/fleetOrders.js'
import { selectGiant } from '../src/cataclysm/records.js'
import { toggleStep } from '../src/cataclysm/duty.js'
import { applyLinks } from '../src/fleetFormations.js'
import { huntTrain } from './hunt-fixture.mjs'
import { archiveFleet } from './journey-fixture.mjs'

const fixture = (size, style) => {
  const s = size === 3 ? newFleet(Date.UTC(2026, 11, 16)) : huntTrain(size, 0)
  applyLinks(s, style)
  s.pilot.on = true
  s.pilot.reserve = ['10%', '25%', '50%', '75%'][style]
  if (style === 0) s.pilot.priority = 'even'
  else for (const action of ['star', 'coach', 'crew', 'engine']) toggleStep(s, action)
  assert(selectGiant(s, 0))
  s.tempest.loop = true
  s.tempest.auto = style % 3
  s.speed = (style % 2) + 1
  beginLine(s)
  assert(validFleet(s))
  return s
}
const roundTrip = (s) => {
  assert(validFleet(s))
  const saved = new FleetSlot(null).parse(archiveFleet(s))
  assert(saved.value)
  assert.deepEqual(saved.value.run.data, s)
  return saved.value.run.data
}
function ledger(s) {
  const copy = structuredClone(s)
  copy.pilot.away = null
  delete copy.tempest.report
  return copy
}
let battles = 0
for (const [size, style] of [
  [3, 0],
  [3, 2],
  [9, 1],
  [15, 3],
]) {
  const s = fixture(size, style)
  const start = s.lastAt
  const stop = start + capacity
  let split = roundTrip(s)
  const { report } = catchUp(s, stop)
  assert.equal(report.wins + report.losses, capacity / dutyInterval)
  const parts = Object.fromEntries(Object.keys(s.tempest.report).map((k) => [k, 0]))
  const unchanged = roundTrip(s)
  assert.equal(catchUp(s, stop).report, null)
  assert.deepEqual(s, unchanged)
  for (const count of [3, 4, 13, 31, 53, 81, 123, 144]) {
    const { report } = catchUp(split, start + count * dutyInterval)
    assert(report)
    for (const k in parts) parts[k] += split.tempest.report[k]
    split = roundTrip(split)
  }
  assert.deepEqual(parts, s.tempest.report)
  assert.deepEqual(ledger(split), ledger(s))
  assert.equal(
    s.tempest.depth.reduce((n, t) => n + t, 0),
    0,
  )
  assert.equal(
    s.tempest.wins.reduce((n, t) => n + t, 0),
    parts.giants,
  )
  assert.equal(s.tempest.socket === -1, parts.relics === 0)
  battles += 2 * (report.wins + report.losses)
  console.log(
    'PASS',
    size,
    'cars',
    style,
    'preset',
    report.wins,
    'wins',
    report.losses,
    'defeats',
    parts.giants,
    'finals',
    parts.relics,
    'relics',
    parts.ultimates,
    'awakenings',
  )
}
console.log('PASS', battles, 'patrol battles over 4 paired 12h sessions')
