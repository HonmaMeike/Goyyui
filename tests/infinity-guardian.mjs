import { newFleet } from '../src/fleetState.js'
import { startedAt, readyAt, trained } from './infinity-fixture.mjs'
import { destinations, resolveSignal, steer } from '../src/infinity/signals.js'
import { routes } from '../src/infinity/routes.js'
import assert from 'node:assert/strict'

// Seek real victories with an explicit destination on the last approach.
// The king can only be reached after a win against the whale and two bonds.
export function guardian(id) {
  const goal = { furnace: 5, leviathan: 5, thunder: 10, whale: 10, decay: 15, eclipse: 15, night: 30 }[id]
  assert(goal)
  const s = goal === 5 ? newFleet(startedAt) : trained()
  readyAt(goal, s, false, (player) => {
    const r = player.infinity.run
    const offer = destinations(r)
    if (!offer.length) return resolveSignal(player)
    const match = offer.find((d) => d.boss === id)
    if (r.cleared === goal - 2) {
      assert(match, id + ' missing on ' + r.cleared)
      return steer(player, match.side)
    }
    return resolveSignal(player)
  })
  assert.equal(s.infinity.run.fate.boss, id)
  assert(Object.hasOwn(routes, s.infinity.run.fate.route))
  return s
}
