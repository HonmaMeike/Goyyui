import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { relayed } from './catalog-fixture.mjs'
import { travel } from '../src/fleetState.js'
import { chapterAt } from '../src/line.js'

// Actual 1.3.3 watch reports after 161 and 198 duty intervals. Starting
// another watch in 1.4 follows different rails and no longer reproduces
// these two fifth-leg rematches. Always replay the public save importer.
export function watchTrain(tick = 161) {
  const file = new URL('./fixtures/rail-fleet-1.3.3-watch-' + tick + '.json', import.meta.url)
  const raw = readFileSync(file, 'utf8')
  const { value, problem } = new FleetSlot(null).parse(raw)
  assert(value, '1.3.3 watch ' + tick + ' rejected: ' + problem)
  const s = value.run.data
  assert.deepEqual(s, relayed(JSON.parse(raw).run.data))
  assert(validFleet(s))
  assert(s.pilot.loss)
  assert.equal(s.tempest.artifacts, 63)
  assert.equal(chapterAt(s), 4)
  assert.equal(s.tempest.socket, 0)
  return s
}

// Replay a cleared difficulty on the same train and rail. Each of the
// three trial modes favours a different component at this difficulty.
export function trialTrain() {
  const s = watchTrain(161)
  assert.equal(s.stage, 16)
  assert(travel(s, 15))
  assert(validFleet(s))
  return s
}
