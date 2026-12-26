// Reference implementation using the individual purchases, one level at a
// time. Deliberately make NO use of the batch planner's ordering or receipts.
import assert from 'node:assert/strict'
import { newFleet, upgrade, upgradeSlot, carPrice, slotPrice } from '../src/fleetState.js'
import { carLimit } from '../src/fleetProgress.js'
import { pools, promote } from '../src/fleetGear.js'
import { reserves } from '../src/fleetOrders.js'
import { dutyExperience, promoteMember, recordOf, training } from '../src/companions.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'
import { validFleet } from '../src/fleetSave.js'
import { huntTrain } from './hunt-fixture.mjs'
import { rollCard, earnCopies } from './gear-fixture.mjs'

const fresh = () => newFleet(Date.UTC(2026, 11, 24))
const stocked = fresh()
stocked.wins = 1600
for (const kind of ['car', 'gun']) {
  assert(rollCard(stocked, kind, 'frost'))
  earnCopies(stocked, kind, 'frost', 32)
}
dutyExperience(stocked, 60000)
const fleets = [fresh(), stocked, huntTrain(7, 0), huntTrain(15, 0)]
const balances = new Set([
  0,
  1,
  69,
  70,
  100,
  119,
  120,
  121,
  154,
  240,
  354,
  357,
  600,
  1000,
  1400,
  1499,
  1500,
  1650,
  1770,
  5000,
  20000,
  200000,
  1234567,
  ...Array.from({ length: 58 }, (_, i) => (Math.imul(i, 0x9e3779b1) >>> 0) % 36469),
])

function buyIndividually(s, floor) {
  const head = s.cars[0]
  let steps = 0
  // Buy the lowest affordable level. If tied, the engine wins, followed
  // by the first occupied slot in train order. New empty mounts stay empty.
  for (;;) {
    const money = s.coins - floor
    const engine = head.lv < carLimit(s, head) && carPrice(head) <= money
    let next = engine ? { level: head.lv, engine } : null
    for (const car of s.cars) {
      for (const [i, mount] of car.mounts.entries()) {
        const level = s.gear.levels[car.id][i]
        if (!mount.gun || level >= head.lv || (next && level >= next.level)) continue
        if (slotPrice(level) <= money) next = { level, car, i }
      }
    }
    if (!next) break
    assert(next.engine ? upgrade(s, head.id) : upgradeSlot(s, next.car.id, next.i))
    steps++
  }
  for (const kind of ['car', 'gun']) {
    for (const id of pools[kind].ids) {
      while (promote(s, kind, id)) steps++
    }
  }
  const queue = new Set(s.cars.flatMap((c) => [c.work, ...c.mounts.map((m) => m.op)]))
  for (const i of s.copies.keys()) queue.add(i)
  for (const id of queue) {
    if (id == null) continue
    while (training[recordOf(s, id).tier]?.[2] <= s.coins - floor && promoteMember(s, id)) steps++
  }
  return steps
}

let orders = 0
let clicks = 0
for (const [i, template] of fleets.entries()) {
  for (const reserve of reserves) {
    for (const coins of balances) {
      const s = structuredClone(template)
      s.coins = coins
      const copy = structuredClone(s)
      const floor =
        typeof reserve === 'number' ? Math.min(coins, reserve) : Math.ceil((coins * parseInt(reserve)) / 100)
      const quote = quoteUpgrade(s, { reserve })
      assert.equal(quote.floor, floor)
      assert.deepEqual(s, copy)
      assert(validFleet(s))
      const count = buyIndividually(copy, floor)
      const label = `fleet ${i}, reserve ${reserve}, ${coins} coins`
      assert.equal(
        quote.items.reduce((sum, item) => sum + item.after - item.before, 0),
        count,
        label,
      )
      assert.equal(commitUpgrade(s, quote), count > 0, label)
      assert.equal(s.coins, quote.balance)
      assert(s.coins >= floor)
      assert.deepEqual(s, copy, label)
      assert(validFleet(s))
      assert(!commitUpgrade(s, quote))
      assert.deepEqual(s, copy, label)
      clicks += count
      orders++
    }
  }
}
console.log(
  'PASS',
  fleets.length,
  'fleets,',
  balances.size,
  'balances,',
  reserves.length,
  'reserve options,',
  orders,
  'orders,',
  clicks,
  'individual purchases',
)
