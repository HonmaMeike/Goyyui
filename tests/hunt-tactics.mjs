// Compare the same physical train on the same contract with no level change.
// The captain handles skills except for one optional press of W. Both paths
// use real targets, normal cooldowns and the same physical train.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newFleet } from '../src/fleetState.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { Pursuit, recommendedThreat } from '../src/huntBattle.js'
import { rivals } from '../src/huntData.js'
import { evolve, routeNames } from '../src/fleetArsenal.js'

function fight(b, order = [], braceAt = null) {
  for (let frame = 0; !b.result && frame <= 60 * (b.limit + 1); frame++) {
    if (frame === braceAt) assert(b.use('brace'))
    if (frame % 12 === 0 && !b.lock)
      for (const type of order) {
        const next = b.parts.find((p) => p.section === type && p.hp > 0)
        if (next) {
          assert(b.target(next.id))
          break
        }
      }
    b.tick(1 / 60)
  }
  assert(b.result)
  assert(validFleet(b.s))
  return b.result
}

function compare(source, index, level, plans, paths, braceAt = null) {
  const rows = []
  for (const plan of plans)
    for (const path of paths) {
      const s = structuredClone(source)
      if (path)
        for (const car of s.cars)
          for (const [i, m] of car.mounts.entries()) if (m.gun) assert(evolve(s, car.id, i, path))
      const b = new Pursuit(s, index, level)
      b.setTactic(index === 0 ? 1 : 2)
      const result = fight(b, plan, braceAt)
      rows.push({
        order: plan.join('>') || 'auto',
        route: routeNames[path],
        barrier: braceAt === null ? 'auto' : braceAt / 60 + 's',
        win: result.win,
        seconds: result.time,
        lost: result.lost,
        crate: !!result.loot?.cargo,
      })
    }
  console.log(rivals[index].name, level)
  console.table(rows)
  return rows
}

const first = compare(newFleet(), 0, 1, [[], ['drive'], ['command'], ['ammo'], ['cargo']], [0])
assert(first.every((x) => x.win))
assert(first[1].crate && !first.at(-1).crate)
const raw = readFileSync(new URL('./fixtures/rail-fleet-0.7.1.json', import.meta.url), 'utf8')
const veteran = new FleetSlot(null).parse(raw).value.run.data
for (const i of rivals.keys()) assert(fight(new Pursuit(veteran, i, recommendedThreat(veteran, i))).win)
const plans = [[], ['shield', 'command', 'railgun'], ['shield', 'railgun', 'hangar']]
for (const lv of [5, 9]) {
  const rows = compare(veteran, 5, lv, plans, [0, 1, 2, 3])
  // The level-nine Ark can now disable cars even if you save the cargo.
  // Test identical armour-piercing builds with a single controlled change.
  const [auto] = compare(veteran, 5, lv, [['command']], [2])
  const [timed] = compare(veteran, 5, lv, [['command']], [2], 180)
  if (lv === 9) {
    assert(auto.win && auto.crate && auto.lost > 0)
    assert(timed.win && timed.crate && !timed.lost)
    assert(rows.some((row) => !row.win))
  }
  assert([...rows, auto, timed].some((row) => row.win && row.crate && !row.lost))
}
console.log('PASS 33 tactical runs and 6 recommended contracts with two fixed formations')
