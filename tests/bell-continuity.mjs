// A longer optional simulation outside the quick unit tests. One migrated
// save, 48 crossings and a full export/import after every single leg.
import assert from 'node:assert/strict'
import { FleetSlot } from '../src/fleetSave.js'
import { completeLeg } from '../src/bell/order.js'
import { rewardFor, shapes } from '../src/bell/catalog.js'
import { lastLight, restore, launch, tickTo } from './bell-fixture.mjs'

let s = new FleetSlot(null).parse(lastLight).value.run.data
const untouched = structuredClone(s.infinity)
assert(untouched.run)
const opening = [s.coins, s.stars, s.freight.alloy, s.kills]
const total = [0, 0, 0, 0]
// Give this test crew one copy of each engine at rank one.
s.arena.engines.fill(1)
s.arena.serial = s.arena.grants = s.arena.played = 7
s.bell.auto = true
s.bell.repeat = true
let legs = 0,
  rescued = 0
const clears = Array(5).fill(0)
for (const [head, [name]] of shapes.entries()) {
  let activations = 0
  s.arena.owned.head = head
  for (const route of ['light', 'gun']) {
    for (const [index, policy] of ['early', 'watch', 'all'].entries()) {
      // Rotate the four normal seas. The fifth has a separate, full-strength
      // stress case in bell.mjs and may defeat a lower-damage configuration.
      const level = 1 + ((head + index + (route === 'gun' ? 1 : 0)) % 4)
      Object.assign(s.bell, { route, level, policy })
      const dt = 1 / [30, 45, 60][index]
      for (let leg = 1; leg <= 5; leg++) {
        const b = launch(s, (event, a) => {
          if (event === 'bellForm') {
            assert.equal(a.k, head)
            activations++
          }
        })
        assert.equal(b.checkpoint.leg, leg)
        if (leg > 2) assert.equal(b.checkpoint.route, route)
        tickTo(b, (b) => !!b.result, dt)
        const receipt = completeLeg(s, b)
        assert(receipt?.win, `${name} • ${route} • ${policy} • sea ${level} leg ${leg}`)
        assert.equal(completeLeg(s, b), null)
        if (leg === 5) {
          const { last } = receipt
          assert.equal(last.head, head)
          assert.equal(last.route, route)
          if (policy === 'early') assert.equal(last.boarded, 20)
          if (policy === 'all') assert.equal(last.boarded, 60)
          assert(last.boarded === 20 || last.boarded === 40 || last.boarded === 60)
          const first = clears[level - 1]++ === 0
          assert.equal(last.first, first)
          const pay = rewardFor(level, last.boarded, first)
          rescued += last.boarded
          total[0] += pay.coins
          total[1] += pay.stars
          total[2] += pay.alloy
          total[3] += last.log.kills
        }
        legs++
        s = restore(s)
        assert.deepEqual(s.infinity, untouched)
        assert.deepEqual(s.bell.clears, clears)
        assert.equal(s.bell.saved, rescued)
        assert.deepEqual(
          [s.coins, s.stars, s.freight.alloy, s.kills],
          opening.map((v, i) => v + total[i]),
        )
      }
    }
  }
  assert(activations > 0)
  console.log(name, '6 rescues,', activations, 'activations,', legs, 'cumulative verified checkpoints')
}
assert.equal(s.bell.seals, 7)
assert.deepEqual(clears, [12, 12, 12, 12, 0])
assert.equal(total[1], 300)
assert.equal(legs, 240)
console.log('PASS 8 engines × 2 routes × 3 policies, ongoing endless run unchanged', { legs, rescued, total })
