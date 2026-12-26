// Reuse the fully equipped save earned by the pursuit stress test. Only the
// clock is accelerated. Each stop saves and reopens the normal portable file.
import assert from 'node:assert/strict'
import { hour, posts, stats, travel } from '../src/fleetState.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { newOrders } from '../src/fleetOrders.js'
import { afterAction } from '../src/cataclysm/records.js'
import { catchUp } from '../src/fleetPilot.js'
import { journalSize, setItinerary } from '../src/railNetwork.js'

export function checkFullDuty(profile) {
  const train = structuredClone(profile)
  train.pilot = { ...newOrders(), on: true }
  assert(travel(train, 1))
  assert(setItinerary(train, [0, 2, 4, 5, 6, 3], true, true, true))
  assert.equal(train.cars.length, 15)
  assert.equal(stats(train).turrets.length, 62) // 60 mounts and two auxiliary systems
  assert.equal(posts(train).filter((post) => post.person !== null).length, 75)
  assert(validFleet(train))

  function drive(times, interval, expected) {
    const slot = new FleetSlot(null)
    let s = structuredClone(train)
    const totals = afterAction()
    for (let i = 0; i < times; i++) {
      const now = s.lastAt + interval
      const beforeKills = s.kills
      const { report } = catchUp(s, now)
      assert.equal(s.tempest.report.kills, s.kills - beforeKills)
      for (const key of Object.keys(totals)) totals[key] += s.tempest.report[key]
      assert.equal(report.wins, expected)
      assert.equal(report.losses, 0)
      assert.equal(report.spent, 0)
      assert(validFleet(s))
      assert.equal(s.network.legs, train.network.legs + (i + 1) * expected)
      for (const key of ['cars', 'hunt', 'gear']) assert.deepEqual(s[key], train[key], key)
      assert(slot.persist(s))
      const restored = slot.parse(slot.serialize()).value.run.data
      assert.deepEqual(restored, s)
      assert.equal(catchUp(restored, now).report, null)
      assert.deepEqual(restored, s)
      s = restored
    }
    // The away panel describes only the most recent absence. Everything else,
    // including the residual timer and route direction, must agree exactly.
    // The six combat counters also cover only the latest absence.
    // Compare their full-period totals across all three restore schedules.
    s.tempest.report = totals
    s.pilot.away = null
    return s
  }
  const whole = drive(1, 12 * hour, 144)
  assert.deepEqual(drive(12, hour, 12), whole)
  assert.deepEqual(drive(144, 5 * 60000, 1), whole)
  const capped = drive(1, 48 * hour, 144)
  for (const key of ['network', 'coins', 'stars', 'tickets', 'kills', 'wins', 'medals', 'freight', 'hunt'])
    assert.deepEqual(capped[key], whole[key], key)
  console.log(
    'PASS 12 hours with 1, 12 and 144 restores, no duplicate settlement and a 48-hour absence capped at 12',
  )

  const week = drive(14, 12 * hour, 144)
  assert.equal(week.network.legs, 2016)
  assert.equal(whole.tickets - train.tickets, 5)
  assert.equal(whole.freight.alloy - train.freight.alloy, 5)
  assert.equal(week.tickets, whole.tickets)
  assert.equal(week.freight.alloy, whole.freight.alloy)
  assert.equal(week.network.log.length, journalSize)
  console.log(
    'PASS 2016 high-risk legs on the full train with 240 components and 75 crew, first-visit loot only once',
  )
}
