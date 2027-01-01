// Deterministic rolls used only by tests. Even the late-game fixture spends
// earned vouchers, observes the first-new rule and goes through the real pity.
import assert from 'node:assert/strict'
import { upgrade } from '../src/fleetState.js'
import { commitUpgrade, quoteUpgrade } from '../src/quickUpgrade.js'
import { availableGear, gearOdds, gearStars, focusGear, supply, partCost, promote } from '../src/fleetGear.js'

// Spend only the currency already in the wallet. This is the same confirmed
// one-tap purchase as the depot, without any rolls or grants.
export function outfitForDeparture(s) {
  const before = s.coins
  assert(commitUpgrade(s, quoteUpgrade(s, { scope: 'all' })))
  assert(s.coins >= 0 && s.coins < before)
  return s
}
export function rollCard(s, kind, id) {
  if (!availableGear(s, kind, id)) return false
  focusGear(s, kind, id)
  const { ids } = gearOdds(s, kind)
  const pick = ids.indexOf(id)
  const [draw] = supply(s, kind, 1, () => (Math.max(0, pick) + 0.5) / ids.length) || []
  assert(draw, 'out of earned gear vouchers')
  if (draw.id !== id) {
    assert.equal(pick, -1)
    return rollCard(s, kind, id)
  }
  return true
}
export function unlock(s, kind, id) {
  return !gearStars(s, kind, id) && rollCard(s, kind, id)
}
export function earnCopies(s, kind, id, n = 1) {
  assert(gearStars(s, kind, id))
  while (s.gear[kind].parts[id] < n) {
    const remaining = n - s.gear[kind].parts[id]
    if (remaining >= 10 && s.gear[kind].draws) {
      focusGear(s, kind, id)
      const { ids } = gearOdds(s, kind)
      const index = ids.indexOf(id)
      assert(index >= 0)
      assert(supply(s, kind, 10, () => (index + 0.5) / ids.length))
    } else assert(rollCard(s, kind, id))
  }
}
export function buildStars(s, kind, id, n = 1) {
  const stars = gearStars(s, kind, id)
  if (!stars) return false
  earnCopies(s, kind, id, partCost(stars, n))
  return promote(s, kind, id, n)
}
export function advanceCar(s, id, n = 1) {
  return id === 'engine' ? upgrade(s, id, n) : buildStars(s, 'car', id, n)
}
