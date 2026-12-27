import { suggestion } from '../src/line.js'
// Exercise long journeys across journal eviction, departure, cancellation,
// manual decisions, save/reload boundaries and both results of interception.
// The parallel battle has its own integration tests. Here we vary its callback.
import assert from 'node:assert/strict'
import { newFleet, travel, upgrade } from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { assist } from '../src/fleetPilot.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { archiveFleet } from './journey-fixture.mjs'
import { ambushWon, canRespond, settleLeg, signals } from '../src/roadEvents.js'
import {
  cancelItinerary,
  countBits,
  currentLeg,
  drawSeed,
  journalSize,
  pathsBetween,
  setItinerary,
  stations,
  tracks,
} from '../src/railNetwork.js'

const allRails = new Set()
const totals = { wins: 0, losses: 0, reloads: 0, cancellations: 0, loops: 0, trades: 0 }
const options = signals.map((s) => s.options.map(() => 0))
const slot = new FleetSlot(null)
function reload(state) {
  const result = slot.parse(archiveFleet(state))
  assert(!result.problem && !result.migrated)
  const copy = result.value.run.data
  assert.deepEqual(copy, state)
  totals.reloads++
  return copy
}
function until(b, stop, dt) {
  for (let i = 0; i <= (b.limit + 1) / dt && !stop(); i++) {
    assist(b)
    b.tick(dt)
  }
  assert(stop())
}
function run(seed) {
  let s = newFleet(Date.UTC(2026, 11, 22) + seed)
  assert(travel(s, 1))
  // Alternate a stock locomotive and a single upgrade, with and without
  // automatic pulse/repair. The hard approaches should include defeats too.
  if (seed % 2) assert(upgrade(s, 'engine'))
  s.pilot.on = seed % 3 !== 0
  const lines = new Set(),
    stops = new Set([0])
  for (let i = 0; i < 80; i++) {
    const pick = (max, stream) => drawSeed(seed, i, 97, stream) % max
    if (s.network.plan && !pick(5, 0)) assert(cancelItinerary(s))
    if (!s.network.plan) {
      const n = s.network
      const end = (n.at + 1 + pick(stations.length - 1, 1)) % stations.length
      const choices = pathsBetween(n.lines, n.at, end)
      const path = choices[pick(choices.length, 2)]
      const crew = !pick(3, 3)
      const loop = crew && !!pick(2, 4)
      assert(setItinerary(s, path, !!pick(2, 5), crew, loop))
      if (loop) totals.loops++
    }
    const route = currentLeg(s)
    const dt = 1 / [60, 30, 20][pick(3, 6)]
    let b = new Expedition(s)
    until(b, () => b.waiting || b.answered, dt)
    if (!route.crew) {
      assert(b.waiting)
      if (!pick(4, 7)) {
        s = reload(s)
        b = new Expedition(s)
        until(b, () => b.waiting, dt)
        assert.equal(b.leg.variant, route.variant)
      }
      const id = pick(signals[route.event].options.length, 8)
      const reply = canRespond(s, b.leg, id) ? id : 0
      assert(b.choose(reply))
      assert(!b.choose(reply))
      options[route.event][reply]++
      if (route.event === 1 && reply) totals.trades++
      if (route.event === 6 && reply && pick(2, 9)) {
        assert(ambushWon(b))
        assert(!ambushWon(b))
      }
    } else assert.equal(b.leg.pick, 0)

    if (!pick(3, 10)) {
      const answer = b.leg.pick
      s = reload(s)
      const paid = [s.coins, s.freight.repair, s.freight.alloy]
      b = new Expedition(s)
      until(b, () => b.answered, dt)
      assert(!b.waiting && b.leg.pick === answer)
      assert.deepEqual([s.coins, s.freight.repair, s.freight.alloy], paid)
    }
    if (!pick(11, 11)) {
      assert(cancelItinerary(s))
      assert(!settleLeg(s, b.leg, 1, 100))
      assert.equal(s.network.at, route.from)
      assert(validFleet(s))
      totals.cancellations++
      continue
    }
    until(b, () => !!b.result, dt)
    assert(!settleLeg(s, b.leg, 1, 100))
    const n = s.network
    if (b.result.win) {
      const { row } = b.result.arrival
      assert.equal(row.first, !stops.has(route.to))
      assert.equal(row.opened, !lines.has(route.line))
      lines.add(route.line)
      allRails.add(route.line)
      stops.add(route.to)
      assert.equal(n.at, route.to)
      totals.wins++
    } else {
      assert(!n.plan)
      assert.equal(n.at, route.from)
      totals.losses++
    }
    assert.equal(n.legs, s.wins)
    assert.equal(countBits(n.lines), lines.size)
    assert.equal(n.log.length, Math.min(journalSize, n.legs))
    assert(validFleet(s))
    if (i % 8 === 7) s = reload(s)
  }
  return lines.size
}
// Explore deterministically as well. Random targets alone rarely take all
// three late express routes, whose two terminuses must be visited first.
{
  let s = newFleet(10100)
  assert(travel(s, 1))
  assert(upgrade(s, 'engine'))
  for (let i = 0; i < 120 && allRails.size < tracks.length; i++) {
    const a = s.network.at,
      b = suggestion(s)
    assert(setItinerary(s, [a, b], false, true))
    const battle = new Expedition(s)
    until(battle, () => battle.result, 1 / 60)
    assert.equal(battle.result.win, true)
    allRails.add(battle.leg.line)
    assert(validFleet(s))
    if (i % 5 === 0) s = reload(s)
  }
  assert.equal(allRails.size, tracks.length)
  console.log('Automatic survey', s.network.legs, 'legs')
}
const seen = Array.from({ length: 48 }, (_, seed) => run(seed))
assert.equal(allRails.size, tracks.length)
assert(options.flat().every((n) => n > 0))
assert(
  Object.values(totals).every((n) => n > 0),
  JSON.stringify(totals),
)
assert.equal(totals.wins + totals.losses + totals.cancellations, seen.length * 80)
console.log('PASS', { ...totals, options })
