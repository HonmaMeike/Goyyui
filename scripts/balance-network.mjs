// Compare identical three-car starts. No packs, free claims, ads, orders to
// spend money or pre-equipped items. Hold wave 1 to isolate the route bonus.
// A separate advancing run measures completion under pressure.
import assert from 'node:assert/strict'
import { newFleet, travel, hour } from '../src/fleetState.js'
import { catchUp } from '../src/fleetPilot.js'
import { countBits, setItinerary } from '../src/railNetwork.js'
import { validFleet } from '../src/fleetSave.js'

const starts = [5, 17, 28, 44, 57, 79, 80]
const path = [0, 2, 4, 5, 6, 3]
const initial = Date.UTC(2026, 11, 22)
function voyage(seed, kind, advance) {
  const s = newFleet(initial + seed)
  s.pilot.on = true
  s.pilot.team = false
  if (!advance) assert(travel(s, 1))
  const initialBank = { coins: s.coins, tickets: s.tickets, alloy: s.freight.alloy }
  if (kind !== 'patrol') assert(setItinerary(s, path, kind === 'danger', true, true))
  const duration = (advance ? 1 : 12) * hour
  const report = catchUp(s, s.lastAt + duration).report
  const net = s.network
  assert.equal(report.losses + report.wins, duration / 300000)
  assert.equal(report.spent, 0)
  assert(validFleet(s))
  assert.equal(s.cars.length, 3)
  assert(net.log.every((r) => r.pick === 0 && r.crew))
  const settled = JSON.stringify(s)
  assert.equal(catchUp(s, s.lastAt).report, null)
  assert.equal(JSON.stringify(s), settled)
  if (!advance) {
    // All first-discovery equipment and crew materials are one-off, even
    // when the locomotive crosses the same segment hundreds of times.
    assert.equal(s.tickets - initialBank.tickets, countBits(net.lines))
    assert.equal(s.freight.alloy - initialBank.alloy, countBits(net.lines))
    assert.equal(s.stars, 65)
    assert.equal(s.best, 1)
  }
  return {
    wins: s.wins,
    lost: report.losses,
    best: s.best,
    coins: s.coins - initialBank.coins,
    tickets: s.tickets - initialBank.tickets,
    alloy: s.freight.alloy - initialBank.alloy,
    legs: net.legs,
    lines: countBits(net.lines),
  }
}
function range(list) {
  const a = Math.min(...list),
    b = Math.max(...list)
  return a === b ? a : a + '–' + b
}
for (const advance of [false, true]) {
  const records = []
  for (const kind of ['patrol', 'safe', 'danger']) {
    const group = starts.map((seed) => voyage(seed, kind, advance))
    records.push({
      kind,
      ...Object.fromEntries(Object.keys(group[0]).map((k) => [k, range(group.map((r) => r[k]))])),
    })
  }
  console.log(advance ? 'One hour, advance from first wave' : 'Twelve hours, stay on first wave')
  console.table(records)
}
console.log('PASS', starts.length * 3 * 2, 'patrol comparisons')
