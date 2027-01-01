import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BellBattle } from '../src/bell/battle.js'
import { beginTrip, recordChoice, completeLeg } from '../src/bell/order.js'
import { newFleet } from '../src/fleetState.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { archiveFleet } from './journey-fixture.mjs'
import { startedAt } from './infinity-fixture.mjs'

// Archived with the actual v1.9.0 runtime. The fifth wave is still outstanding.
export const lastLight = readFileSync(new URL('./fixtures/rail-fleet-1.9.0.json', import.meta.url), 'utf8')
export const starter = () => newFleet(startedAt)
export function restore(s) {
  assert(validFleet(s))
  const next = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  assert.deepEqual(next, s)
  return next
}
export function launch(s, notify = () => {}) {
  const battle = new BellBattle(s, beginTrip(s), (event, data) => {
    if (event === 'bellChoice') assert(recordChoice(s, battle))
    notify(event, data)
  })
  return battle
}
export function tickTo(b, f = (b) => !!b.result, dt = 1 / 60) {
  while (!f(b) && !b.result && b.time < 170) b.tick(dt)
  assert(f(b), 'Unexpected stop at leg ' + b.bell.leg + ', elapsed ' + b.time)
  return b
}
export function sail(s, stop = 6) {
  let trip
  while ((s.bell.run?.leg || 1) < stop) {
    const b = launch(s)
    tickTo(b)
    trip = completeLeg(s, b)
    assert(trip?.win, 'Lost leg ' + b.bell.leg)
    assert(validFleet(s))
    if (!s.bell.run) break
  }
  return s
}
