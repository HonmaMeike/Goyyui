import assert from 'node:assert/strict'
import { newFleet } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import { selectGiant } from '../src/cataclysm/records.js'
import { beginLine, chapterAt } from '../src/line.js'
import { catchUp } from '../src/fleetPilot.js'
import { dutyInterval } from '../src/fleetOrders.js'

// A three-car crew with an old defeat in its log. The automated pilot
// can clear this particular rematch only with different gear per mode.
export function watchTrain(tick = 112) {
  const start = Date.UTC(2026, 11, 26)
  const s = newFleet(start)
  s.pilot.on = true
  s.pilot.priority = 'even'
  assert(selectGiant(s, 0))
  s.tempest.loop = true
  beginLine(s)
  for (let i = 1; i <= tick; i++) catchUp(s, start + i * dutyInterval)
  assert(validFleet(s))
  assert(s.pilot.loss)
  assert.equal(s.tempest.artifacts, 63)
  assert.equal(chapterAt(s), 4)
  assert.equal(s.tempest.socket, 0)
  return s
}
