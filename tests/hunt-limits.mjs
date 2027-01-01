import { allowedGuns, switchCar } from '../src/loadout.js'
// An isolated stress test of every threat, record, reward and socket.
// The test has extra construction funds. It is not a progression forecast.
import assert from 'node:assert/strict'
import { checkFullDuty } from './network-capacity.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import { advanceCar, buildStars, unlock } from './gear-fixture.mjs'
import { stats, install, upgradeSlot, upgrade, autoStaff } from '../src/fleetState.js'
import { gearTickets, slotLevel, partCost } from '../src/fleetGear.js'
import { validFleet, FleetSlot } from '../src/fleetSave.js'
import { experience, specialize } from '../src/fleetProgress.js'
import { components, componentCount, freeParts, rigAt, togglePart, evolve } from '../src/fleetArsenal.js'
import { rivals, eligible, recovered, maxThreat } from '../src/huntData.js'
import { gunIds } from '../src/fleetCatalog.js'
import { Pursuit } from '../src/huntBattle.js'

const s = huntTrain(15, 0)
// Deploy all seven combat cars for the maximum legal hardpoint count.
for (const [incoming, outgoing] of [
  ['maglev', 'medic'],
  ['sprayer', 'aegis'],
  ['arcCar', 'reactor'],
]) {
  assert(unlock(s, 'car', incoming))
  assert(switchCar(s, incoming, outgoing))
}
const initial = experience(s)
const slot = new FleetSlot(null)
const wins = () => s.hunt.records.reduce((n, r) => n + r.wins, 0)
function roundTrip() {
  assert(validFleet(s))
  assert(slot.persist(s))
  const raw = slot.serialize()
  assert.deepEqual(slot.parse(raw).value.run.data, s)
  return Buffer.byteLength(raw)
}

function win(index, level, first) {
  assert(eligible(s, index, level))
  const tickets = gearTickets(s),
    xp = experience(s),
    battles = wins(),
    parts = recovered(s)
  const b = new Pursuit(s, index, level)
  // Keep the same 30 weapons for the final tier. Disable the command car
  // before its opening salvo, then leave the shield arrays to auto-target.
  if (b.rival.id === 'ark' && level > 90) {
    assert(b.setTactic(0))
    assert(b.target(b.parts.find((p) => p.section === 'command').id))
  }
  for (let f = 0; !b.result && f <= 60 * (b.limit + 1); f++) b.tick(1 / 60)
  assert(b.result?.win, rivals[index].name + ' ' + level + ' ' + b.result?.reason)
  const { loot } = b.result
  assert.equal(loot.first, first)
  assert.equal(gearTickets(s) - tickets, Number(first))
  assert.equal(experience(s) - xp, 8 * Number(first))
  assert.equal(loot.part, loot.cargo && parts < 240 ? parts % 4 : null)
  const saved = structuredClone(s)
  b.finish(true)
  b.tick(1)
  assert.deepEqual(s, saved)
  assert.equal(wins(), battles + 1)
  assert(validFleet(s))
}

// All stars and components must still be paid for with actual in-game
// vouchers and salvage. The targeted rolls only make the test repeatable.
// Headroom to test every reward and save at maximum threat with seven combat cars.
const target = 1500
function equip() {
  if (wins() > 170) {
    for (const id of gunIds) {
      const n = 6 - s.lab[id]
      if (n > 0 && partCost(s.lab[id], n) <= gearTickets(s)) assert(buildStars(s, 'gun', id, n))
      specialize(s, 'gun', id, 2)
    }
    for (const c of s.cars) {
      const n = 16 - c.lv
      if (n > 0 && partCost(c.lv, n) <= gearTickets(s)) assert(advanceCar(s, c.id, n))
    }
  }
  let pos = 0
  for (const c of s.cars) {
    const n = 10 - c.lv
    if (n > 0 && partCost(c.lv, n) <= gearTickets(s)) assert(advanceCar(s, c.id, n))
    specialize(s, 'car', c.id, 2)
    for (const [j, m] of c.mounts.entries()) {
      if (!m.gun) assert(install(s, c.id, j, allowedGuns(c.id)[pos % allowedGuns(c.id).length]))
      const gap = target - slotLevel(s, c.id, j)
      if (gap) assert(upgradeSlot(s, c.id, j, gap))
      if (wins() && !rigAt(s, c.id, j).route) assert(evolve(s, c.id, j, 2))
      for (const p of components.keys())
        if (freeParts(s, p) > 0 && !(rigAt(s, c.id, j).parts & (1 << p))) assert(togglePart(s, c.id, j, p))
      pos++
    }
  }
  autoStaff(s)
  roundTrip()
}

s.coins = 35_000_000_000
assert(upgrade(s, 'engine', target - s.cars[0].lv))
equip()
for (const [i, rival] of rivals.entries()) {
  if (i >= 4) s.hunt.tactic = 2
  for (let k = 1; k <= maxThreat; k++) {
    win(i, k, true)
    if (k % 10 === 0 || k === 1 || k === maxThreat) equip()
  }
  win(i, maxThreat, false)
  assert.equal(s.hunt.records[i].cleared.length, maxThreat)
  assert(!eligible(s, i, maxThreat + 1))
  console.log('PASS', rival.name, maxThreat, 'first clears + replay, serialized bytes', roundTrip())
}
assert.equal(experience(s) - initial, rivals.length * maxThreat * 8)
assert.equal(stats(s).turrets.length, 30)
for (const p of components.keys()) {
  assert.equal(componentCount(s, p), 60)
  assert.equal(freeParts(s, p), 32)
}
for (const c of s.cars) for (const j of c.mounts.keys()) assert.equal(rigAt(s, c.id, j).parts, 15)
console.log('PASS', wins(), 'wins,', recovered(s), 'cargo, 112 installed components,', roundTrip(), 'bytes')
checkFullDuty(s)
