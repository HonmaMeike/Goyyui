import { expanded } from './catalog-fixture.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  newFleet,
  trade,
  upgrade,
  upgradeSlot,
  slotPrice,
  collect,
  clearStage,
  hour,
  localDay,
  sendTrip,
  remaining,
} from '../src/fleetState.js'
import {
  freightDefaults,
  stock,
  policy,
  offerFor,
  quota,
  deliverReceipt,
  useFuel,
  useRepair,
  alloyDiscount,
  writable,
} from '../src/fleetSupply.js'
import { skipAdTime, resumePendingClock, placementState } from '../src/gameRewards.js'
import { FleetSlot, migrateFleet, validFleet } from '../src/fleetSave.js'
import { rehearsal, settleAbsence } from '../src/fleetPilot.js'
import { trial } from '../src/fleetFormations.js'
import { firstCircuit } from './journey-fixture.mjs'

const stamp = Date.parse('2026-12-21T09:30:00Z')
const empty = () => ({ day: localDay(stamp), total: 0, last: 0, counts: {}, times: {}, seen: {} })
const raw = readFileSync(new URL('./fixtures/rail-fleet-0.7.2.json', import.meta.url), 'utf8')
function memory() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem(key, value) {
      if (this.full) throw Error('Storage full')
      values.set(key, value)
    },
  }
}
// Native callbacks are tested separately. These values exercise only the local
// input parser and crash recovery boundary, never the ad service or analytics.
const receipt = {
  id: 'ee34f598-85d8-4688-9d8c-fb034c80370d',
  spot: 'daily',
  stamp: 0,
  reward: policy.placements.daily.reward,
}
test('0.7.2 migration preserves every field and rejects incomplete or malformed supply saves', () => {
  const original = JSON.parse(raw).run.data
  const s = migrateFleet(original)
  assert(validFleet(s))
  assert.equal(original.format, 5)
  assert.deepEqual(s, { ...expanded(original), freight: freightDefaults() })
  assert.equal(migrateFleet(s), s)
  assert(!validFleet(migrateFleet({ ...original, freight: freightDefaults() })))
  for (const change of [
    { fuel: -2 },
    { repair: 0.25 },
    { alloy: 1e19 },
    { lastTx: 'reward' },
    { defeat: 1 },
    { defeat: s.lastAt + 2, story: true },
    { story: true },
    { away: { at: stamp, coins: -90 } },
    { away: { at: s.lastAt + 1, coins: 900 } },
    { other: 0 },
  ])
    assert(!validFleet({ ...s, freight: { ...s.freight, ...change } }))
  const slot = new FleetSlot(memory())
  assert(slot.replace(raw))
  assert.equal(slot.snapshot().format, 18)
  assert.deepEqual(slot.snapshot().gear, expanded(original).gear)
  const future = JSON.parse(raw)
  future.run.data.format = 19
  assert.equal(slot.parse(JSON.stringify(future)).problem, 'newer')
})
test('free supply has daily and first-boss sources. Garage upgrades still accept coins alone', () => {
  const s = newFleet(stamp)
  assert(trade(s, 'morning', stamp))
  assert(!trade(s, 'morning', stamp))
  assert.deepEqual(s.freight, { ...freightDefaults(), ...stock.morning })
  assert(!offerFor(s, 'workshop'))
  const before = structuredClone(s)
  assert(!upgradeSlot(s, 'guard', 0, 1, true))
  assert.deepEqual(s, before)
  assert(upgrade(s, 'engine'))
  assert(!upgradeSlot(s, 'guard', 0, 2, true))
  const full = s.coins
  assert(upgradeSlot(s, 'guard', 0, 1, true))
  assert.equal(s.coins, full - slotPrice(1) + alloyDiscount(slotPrice(1)))
  assert.equal(s.freight.alloy, 0)
  assert(offerFor(s, 'workshop'))
  assert(upgrade(s, 'engine'))
  assert(upgradeSlot(s, 'guard', 0))
  assert.equal(alloyDiscount(13000), stock.alloyCoinCap)
  assert.equal(useFuel(s, 80000), stock.fuelCoinCap)
  assert.equal(useFuel(s, 80000), 0)
  const b = { hp: 40, kit: { hp: 120 }, result: { win: false } }
  assert(!useRepair(s, b))
  b.result = null
  assert(useRepair(s, b))
  assert.equal(b.hp, 70)
  assert(!useRepair(s, b))
  for (let i = 0; i < 5; i++) clearStage(s)
  assert.deepEqual(s.freight, { ...freightDefaults(), ...stock.firstBoss })
  s.stage = 5
  clearStage(s)
  assert.deepEqual(s.freight, { ...freightDefaults(), ...stock.firstBoss })
  assert(trade(s, 'morning', stamp + 24 * hour))
  assert.equal(s.freight.alloy, 4)
  assert(validFleet(s))
})
test('a rehearsal and a team comparison cannot farm first-clear rewards', () => {
  const s = firstCircuit(stamp)
  s.best = 4
  s.stage = 5
  const old = structuredClone(s)
  assert(trial(s, 5).win)
  assert(rehearsal(s).win)
  assert.deepEqual(s, old)
})
test('offline bonus uses only the actual bank increase and can follow the free claim', () => {
  const s = newFleet(stamp)
  settleAbsence(s, stamp + 10000)
  assert(!offerFor(s, 'offline'))
  const before = s.bank
  settleAbsence(s, stamp + 12 * hour)
  const offer = offerFor(s, 'offline')
  assert.equal(offer.basis, Math.floor(s.bank - before + 1e-8))
  assert.equal(offer.reward.coins, 3600)
  const base = Math.floor(s.bank)
  const coins = s.coins
  assert.equal(collect(s).coins, base)
  assert.equal(s.coins, coins + base)
  assert.deepEqual(offerFor(s, 'offline'), offer)
  assert.equal(collect(s), null)
  assert(validFleet(s))
  const current = newFleet(stamp)
  settleAbsence(current, stamp + 10 * 60000)
  assert.equal(offerFor(current, 'offline').reward.coins, Math.floor(current.bank * 0.5))
})
test('per-device replay barriers, cooldowns, day changes and disabled slots', () => {
  const s = newFleet(stamp)
  settleAbsence(s, stamp + 60000)
  const offer = offerFor(s, 'offline')
  const book = empty()
  const at = stamp + 120000
  assert.equal(quota(offer, book, at).remaining, 2)
  book.seen.offline = offer.stamp
  assert.equal(quota(offer, book, at + 24 * hour).reason, 'claimed')
  delete book.seen.offline
  book.last = stamp + 60000
  assert.equal(quota(offer, book, at).reason, 'cooldown')
  assert.equal(quota(offer, book, at).until, book.last + 90000)
  book.times.offline = stamp
  assert.equal(quota(offer, book, at + 60000).until, stamp + 1800000)
  book.counts.offline = 2
  assert.equal(quota(offer, book, at).reason, 'limit')
  book.total = 5
  assert.equal(quota(offerFor(s, 'daily'), book, at).reason, 'limit')
  assert(!quota(offer, book, at + 24 * hour).reason)
  assert.equal(quota(offer, book, stamp - 1).reason, 'clock')
  assert(!offerFor(s, 'defeat'))
  assert(!offerFor(s, '__proto__'))
  assert(!offerFor(s, 'unknown'))
  assert(offerFor(s, 'cabin'))
  assert.deepEqual(offerFor(s, 'daily').reward, policy.placements.daily.reward)
  s.freight.story = true
  s.freight.defeat = stamp
  assert.equal(offerFor(s, 'defeat').stamp, stamp)
  assert(quota(offer, { ...book, pending: receipt }, at).reason)
})
test('time spent in a native surface is not credited to trips, offline duty or ticket time', () => {
  const s = newFleet(stamp)
  assert(sendTrip(s, 0, 3))
  const trip = s.trips[0]
  const before = remaining(s, trip)
  skipAdTime(s, stamp + 2 * hour)
  skipAdTime(s, stamp + hour)
  assert.equal(remaining(s, trip), before)
  assert.equal(s.lastAt, stamp + 2 * hour)
  assert.equal(s.bank, 0)
  assert.equal(s.ticketMs, 0)
  assert.equal(s.pilot.carry, 0)
  assert.equal(settleAbsence(s, s.lastAt).gap, 0)
  assert(validFleet(s))
})
test('a process restart retains only post-reward offline time, without changing unrelated profiles', () => {
  const s = newFleet(stamp)
  assert(sendTrip(s, 0, 3))
  const before = remaining(s, s.trips[0])
  const book = { pending: { ...receipt, started: stamp + 30 }, last: stamp + 20000 }
  resumePendingClock(s, book, stamp + 90000)
  assert.equal(s.lastAt, stamp + 20000)
  assert.equal(remaining(s, s.trips[0]), before)
  assert.equal(settleAbsence(s, stamp + 90000).gap, 70000)
  assert(validFleet(s))
  for (const other of [newFleet(stamp - 60000), newFleet(stamp + 60000), s]) {
    const snapshot = structuredClone(other)
    resumePendingClock(other, book, stamp + 90000)
    assert.deepEqual(other, snapshot)
  }
})
test('delivery persists before acknowledgement and remains idempotent on a crash or duplicate callback', () => {
  const db = memory()
  const slot = new FleetSlot(db)
  const s = newFleet(stamp)
  assert(slot.persist(s))
  const old = slot.serialize()
  const coins = s.coins
  const confirmed = []
  const ack = (id) => {
    assert.equal(JSON.parse(db.getItem(slot.key)).run.data.freight.lastTx, id)
    confirmed.push(id)
  }
  assert.equal(
    deliverReceipt(slot, s, receipt, () => {
      throw Error('interrupted bridge')
    }),
    'blocked',
  )
  assert.equal(s.coins, coins + receipt.reward.coins)
  const restored = new FleetSlot(db)
  const after = restored.snapshot()
  assert.equal(deliverReceipt(restored, after, receipt, ack), 'confirmed')
  assert.equal(deliverReceipt(restored, after, receipt, ack), 'confirmed')
  assert.deepEqual(confirmed, [receipt.id, receipt.id])
  assert.deepEqual(after, s)
  assert.equal(after.freight.alloy, 2)
  assert(restored.replace(old))
  assert.equal(restored.snapshot().coins, coins)
  assert.equal(deliverReceipt(restored, restored.snapshot(), null, ack), 'blocked')
  assert.equal(confirmed.length, 2)
})
test('conflicts, future saves, a full disk or a malformed receipt never acknowledge or overwrite a profile', () => {
  for (const scenario of ['quota', 'malformed', 'unavailable', 'bad', 'conflict', 'newer']) {
    const db = memory()
    const slot = new FleetSlot(db)
    const s = newFleet(stamp)
    assert(slot.persist(s))
    const initial = structuredClone(s)
    let request = receipt
    if (scenario === 'quota') db.full = true
    else if (scenario === 'unavailable') slot.localOnly = true
    else if (scenario === 'malformed') request = { ...receipt, reward: { stars: 999 } }
    else if (scenario === 'conflict') db.setItem(slot.key, raw)
    else slot.status = scenario
    const saved = db.getItem(slot.key)
    let acknowledgments = 0
    assert.equal(
      deliverReceipt(slot, s, request, () => acknowledgments++),
      'blocked',
      scenario,
    )
    assert.equal(acknowledgments, 0)
    assert.deepEqual(s, initial)
    assert.equal(db.getItem(slot.key), saved)
    if (scenario === 'newer') assert(!writable(slot))
  }
})

test('only a configured placement with a matching prepared unit may offer viewing', () => {
  const ad = {
    state: 'ready',
    allowed: true,
    placements: ['daily', 'workshop', 'cabin'],
    readyFor: ['daily', 'cabin'],
    outcome: 'skipped',
    outcomeSpot: 'daily',
  }
  assert.equal(placementState(ad, 'daily').state, 'ready')
  assert.equal(placementState(ad, 'cabin').state, 'ready')
  assert.equal(placementState(ad, 'workshop').state, 'idle')
  assert.equal(placementState(ad, 'workshop').outcome, '')
  assert.equal(placementState(ad, 'daily').outcome, 'skipped')
  for (const spot of ['defeat', 'offline', 'unknown', '__proto__']) {
    assert.equal(placementState(ad, spot).state, 'disabled')
    assert.equal(placementState(ad, spot).allowed, false)
  }
  for (const readyFor of [null, undefined, [], 'daily', {}]) {
    assert.equal(placementState({ ...ad, readyFor }, 'daily').state, 'idle')
  }
  assert.equal(placementState({ ...ad, placements: 'cabin' }, 'cabin').state, 'disabled')
  assert.equal(placementState({ ...ad, state: 'empty' }, 'daily').state, 'empty')
  // Version 1 before per-placement routing used one shared unit.
  assert.equal(placementState({ state: 'ready', allowed: true }, 'daily').state, 'ready')
})
