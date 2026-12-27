// Start with an actual portable 0.7.1 endgame save. Use the existing
// vouchers and the real reward loop to exercise different train lengths.
import { allowedGuns, switchCar } from '../src/loadout.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { Pursuit, recommendedThreat } from '../src/huntBattle.js'
import { unlock, advanceCar } from './gear-fixture.mjs'
import { carIds, gunIds } from '../src/fleetCatalog.js'
import { install, autoStaff, collect, accrue } from '../src/fleetState.js'
import { evolve, togglePart } from '../src/fleetArsenal.js'
import { reorder } from '../src/fleetFormations.js'

const raw = readFileSync(new URL('./fixtures/rail-fleet-0.7.1.json', import.meta.url), 'utf8')
export function huntTrain(size = 15, contracts = 5) {
  const s = new FleetSlot(null).parse(raw).value.run.data
  for (const id of gunIds.slice(8)) assert(unlock(s, 'gun', id))
  for (const id of carIds.slice(7, size)) {
    assert(unlock(s, 'car', id))
    if (s.reserve.some((c) => c.id === id)) {
      const out = { carrier: 'forge', aegis: 'frost', medic: 'cargo', reactor: 'volt' }[id]
      if (!out) continue
      assert(switchCar(s, id, out))
    }
    assert(advanceCar(s, id, 2))
  }
  if (size >= 10) assert(reorder(s, 'aegis', 'guard'))
  let i = 0
  for (const car of s.cars) {
    for (const [j, m] of car.mounts.entries()) {
      const a = allowedGuns(car.id),
        id = a[i++ % a.length]
      if (m.gun !== id) assert(install(s, car.id, j, id))
    }
  }
  autoStaff(s)
  for (let n = 0; n < contracts; n++) {
    // The mixed collection replaces some high-star guns with new one-star
    // models. For smaller workshop fixtures use the first contract tier.
    const b = new Pursuit(s, n, size < 15 ? 1 : recommendedThreat(s, n))
    for (let frame = 0; !b.result && frame <= 60 * (b.limit + 1); frame++) b.tick(1 / 60)
    assert(b.result?.win, 'missed contract ' + n + ' at ' + b.level + ' with ' + size + ' cars')
  }
  if (contracts) {
    for (const car of s.cars) {
      for (const j of car.mounts.keys()) assert(evolve(s, car.id, j, 1 + (i++ % 3)))
    }
    for (let j = 0; j < 4; j++) togglePart(s, 'guard', j, j)
  }
  accrue(s, Math.max(Date.now(), s.lastAt))
  collect(s)
  assert(validFleet(s))
  return s
}
