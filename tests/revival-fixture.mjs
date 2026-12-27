import assert from 'node:assert/strict'
import { setItinerary, shortestPaths, expressRoutes } from '../src/railNetwork.js'
import { bridgePath, buildWorks, workOrder, lightHub, commission } from '../src/railWorks.js'
import { ready, arrive } from './network-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'

// A normal itinerary through both terminals, earned without a test API in the game.
export function visitYard(s, i) {
  const n = s.network
  for (const stop of expressRoutes[i].slice(0, 2).reverse()) {
    if (stop === n.at) continue
    assert(setItinerary(s, shortestPaths(n.lines, n.at, n.bridges)[stop], false, true))
    while (n.plan) arrive(s)
  }
  assert(validFleet(s))
}
export function restoreYard(s, i, open = true) {
  if (!s.works.yards[i].level[0]) assert(lightHub(s, i))
  for (const k of [1, 2]) assert(buildWorks(s, workOrder(s, i, k)))
  if (open) assert(commission(s, i))
  assert(validFleet(s))
}
export function beforeBridge(now = Date.now(), n = 0, all = false) {
  const s = ready(now)
  s.pilot.on = true
  for (let i = 0; i <= n; i++) {
    visitYard(s, i)
    if (i !== n || all) restoreYard(s, i)
  }
  s.pilot.on = false
  assert(validFleet(s))
  return s
}

// Take the first train over every bridge at high risk. Navigating between
// bridgeheads is a regular journey and can itself include an express leg.
export function goldAlbum(now) {
  const s = beforeBridge(now, 4, true)
  s.pilot.on = true
  for (const i of [4, 3, 2, 1, 0]) {
    const path = bridgePath(s, i)
    if (path.length > 2) {
      assert(setItinerary(s, path.slice(0, -1), false, true))
      while (s.network.plan) arrive(s)
    }
    assert(setItinerary(s, path.slice(-2), true, true))
    const battle = arrive(s)
    assert.equal(battle.leg.line, 52 + i)
    assert.equal(battle.leg.risk, true)
    for (const key of ['express', 'redExpress']) assert(s.network[key] & (1 << i))
  }
  s.pilot.on = false
  assert(validFleet(s))
  return s
}
