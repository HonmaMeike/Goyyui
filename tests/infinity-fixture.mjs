import { resolveSignal } from '../src/infinity/signals.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newFleet } from '../src/fleetState.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { beginRun, checkpoint, choosePerk, recommend } from '../src/infinity/run.js'

export const startedAt = Date.UTC(2026, 11, 28)
export function trained() {
  const raw = readFileSync(new URL('./fixtures/rail-fleet-1.3.0.json', import.meta.url), 'utf8')
  const s = new FleetSlot(null).parse(raw).value.run.data
  s.pilot.on = false
  s.lastAt = startedAt
  assert(validFleet(s))
  return s
}
export function advance(b, until = () => b.result, dt = 1 / 60) {
  while (!until(b) && !b.result && b.time < 240) b.tick(dt)
  assert(until(b), 'Failed to reach checkpoint on wave ' + b.plan.wave)
}
// Fast forward the same simulation used on screen. Never invent victories,
// add power or use a live-page backdoor to skip the passage of a wave.
export function readyAt(wave, s = newFleet(startedAt), horn = false, signal = resolveSignal) {
  const sim = simulation(s)
  beginRun(s)
  for (let i = 1; i < wave; i++) {
    const b = new InfinityBattle(sim, s.infinity.run)
    b.open()
    if (horn) assert(b.use('horn'))
    advance(b)
    assert(checkpoint(s, b))
    signal(s)
    assert(choosePerk(s, recommend(s.infinity.run, s.infinity.policy)))
    assert(validFleet(s))
  }
  return s
}

// Real format-17 checkpoint, archived with the v1.7.0 simulator after four
// victories. Its original duel must remain available even after the upgrade.
export function firstEclipse() {
  const raw = readFileSync(new URL('./fixtures/rail-fleet-1.7.0-gate.json', import.meta.url), 'utf8')
  const slot = new FleetSlot(null).parse(raw)
  assert.equal(slot.sourceFormat, 17)
  assert(slot.migrated)
  return slot.value.run.data
}
