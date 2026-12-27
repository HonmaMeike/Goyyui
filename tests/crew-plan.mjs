import assert from 'node:assert/strict'
import test from 'node:test'
import { applyCrewPlan, canUndoCrewPlan, crewPlan, crewRating, undoCrewPlan } from '../src/crewPlan.js'
import { dutyExperience, promoteMember, thresholds } from '../src/companions.js'
import { passengers } from '../src/fleetCast.js'
import { validFleet } from '../src/fleetSave.js'
import {
  aimAt,
  assign,
  autoStaff,
  efficiency,
  install,
  lineCounts,
  newFleet,
  posts,
  sendTrip,
  specialty,
  stats,
} from '../src/fleetState.js'
import { allowedGuns } from '../src/loadout.js'
import { advanceCar, unlock } from './gear-fixture.mjs'

function checkPlan(s) {
  assert(validFleet(s))
  const copy = structuredClone(s)
  const p = crewPlan(s)
  assert.deepEqual(s, copy)
  assert.deepEqual(p, crewPlan(s))
  assert.equal(p.changes, p.rows.filter((row) => row.changed).length)
  assert.deepEqual(
    p.rows.map((t) => t.from),
    posts(s).map((t) => t.person),
  )
  for (const key of ['dps', 'hp', 'perMin', 'filled']) assert(p.after[key] >= p.before[key], key)
  assert.equal(applyCrewPlan(s, p), p.changes > 0)
  assert(validFleet(s))
  assert.deepEqual(
    p.rows.map((t) => t.to),
    posts(s).map((t) => t.person),
  )
  assert.deepEqual(p.after.counts, lineCounts(s))
  for (const key of ['dps', 'hp', 'perMin']) {
    assert.equal(p.before[key], stats(copy)[key])
    assert.equal(p.after[key], stats(s)[key])
  }
  for (const row of p.rows) {
    assert.equal(row.eff, efficiency(s, row, row.to))
    assert.equal(row.oldEff, efficiency(s, row, row.from))
    assert.equal(row.matched, row.to !== null && specialty(passengers[row.to], row))
    const c = copy.cars.find((v) => v.id === row.car)
    if (row.slot === -1) c.work = row.to
    else c.mounts[row.slot].op = row.to
  }
  assert.deepEqual(s, copy)
  const ids = p.rows.map((t) => t.to).filter((id) => id !== null)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(ids.length, Math.min(p.rows.length, p.available))
  for (const { id } of s.trips) assert(!ids.includes(id))
  assert.equal(crewPlan(s).changes, 0)
  assert(!applyCrewPlan(s, p))
  return p
}

test('starter crew can improve a fully staffed train through hometown pairs', () => {
  const s = newFleet()
  const original = structuredClone(s)
  const p = checkPlan(s)
  assert(p.after.dps > p.before.dps)
  assert(p.after.pairs > p.before.pairs)
  assert(canUndoCrewPlan(s, p))
  s.coins += 25
  original.coins += 25
  assert(undoCrewPlan(s, p))
  assert.deepEqual(s, original)
  assert(!undoCrewPlan(s, p))
  assert(!applyCrewPlan(s, p))
  assert(validFleet(s))
})

test('personal ratings reflect grade, duplicates, actual training and installed specialties', () => {
  const s = newFleet()
  assert.deepEqual(
    [0, 1, 2].map((id) => crewRating(s, id).base),
    [12, 18, 24],
  )
  s.copies[4] = 2
  dutyExperience(s, thresholds[5])
  assert(promoteMember(s, 4))
  const r = crewRating(s, 4)
  assert.equal(r.special, 30)
  assert.equal(r.growth, 8)
  assert.equal(r.copies, 6)
  assert.equal(r.best.gun, 'burst')
  for (const { id } of passengers) {
    const rating = crewRating(s, id)
    assert.equal(rating.score, 100 + rating.base + rating.copies + rating.growth + rating.special)
    assert.equal(rating.score, Math.max(...posts(s).map((t) => efficiency(s, t, id))))
  }
  assert(assign(s, 'guard', 0, 2))
  assert(r.score > efficiency(s, r.best, 2))
  const plan = checkPlan(s)
  assert.equal(plan.rows.find((row) => row.gun === 'burst').to, 4)
})

test('trips, empty hardpoints and aim survive limited staffing', () => {
  const s = newFleet()
  s.coins = 10000
  s.vouchers = 500
  assert(advanceCar(s, 'engine', 2))
  assert(advanceCar(s, 'guard', 2))
  assert(aimAt(s, 'guard', 0, 'strong'))
  assert(sendTrip(s, 0, 2))
  assert(sendTrip(s, 1, 3))
  assert(assign(s, 'cargo', -1, null))
  assert(sendTrip(s, 2, 0))
  const p = checkPlan(s)
  assert.equal(p.away, 3)
  assert.equal(p.available, 3)
  assert(!p.rows.some((row) => row.car === 'guard' && row.slot === 1))
  assert.equal(s.cars[1].mounts[1].gun, null)
  assert.equal(s.cars[1].mounts[1].op, null)
})

test('a stale preview or undo cannot overwrite another decision', () => {
  for (const edit of [
    (s) => aimAt(s, 'guard', 0, 'strong'),
    (s) => assign(s, 'guard', 0, null),
    (s) => sendTrip(s, 0, 2),
    (s) => ++s.copies[2],
    (s) => dutyExperience(s, thresholds[3]),
  ]) {
    const s = newFleet()
    const p = crewPlan(s)
    assert(edit(s))
    const changed = structuredClone(s)
    assert(!applyCrewPlan(s, p))
    assert.deepEqual(s, changed)
  }
  for (const edit of [
    (s) => aimAt(s, 'guard', 0, 'strong'),
    (s) => assign(s, 'guard', 0, null),
    (s, p) => sendTrip(s, 0, p.rows.find((row) => !p.rows.some((r) => r.to === row.from)).from),
  ]) {
    const s = newFleet()
    const p = crewPlan(s)
    assert(applyCrewPlan(s, p))
    assert(edit(s, p))
    const changed = structuredClone(s)
    assert(!canUndoCrewPlan(s, p))
    assert(!undoCrewPlan(s, p))
    assert.deepEqual(s, changed)
    assert(validFleet(s))
  }
})

test('full roster with 28 posts respects installed guns and keeps equal assignments', () => {
  const s = newFleet()
  s.copies.fill(1)
  s.wins = 4800
  s.vouchers = 100000
  s.coins = 1e6
  for (const id of ['maglev', 'sprayer', 'arcCar', 'zenith', 'volt']) assert(unlock(s, 'car', id))
  assert(advanceCar(s, 'engine', 9))
  for (const c of s.cars) {
    if (!c.mounts.length) continue
    assert(advanceCar(s, c.id, 9))
    const gun = allowedGuns(c.id)[0]
    if (!s.lab[gun]) assert(unlock(s, 'gun', gun))
    c.mounts.forEach((m, i) => {
      if (m.gun !== gun) assert(install(s, c.id, i, gun))
    })
  }
  autoStaff(s)
  const p = checkPlan(s)
  assert.equal(p.rows.length, 28)
  assert(p.after.dps > p.before.dps)
  const op = s.cars[1].mounts[1].op
  assert(assign(s, 'guard', 0, op))
  assert.equal(crewPlan(s).changes, 0)
})

test('a second damage pair cannot hide a fractional DPS regression behind whole numbers', () => {
  const s = newFleet()
  s.copies[12] = 24
  s.copies[4] = 50000
  assert(assign(s, 'guard', -1, 2))
  const paired = structuredClone(s)
  assert(assign(paired, 'engine', -1, 1))
  assert.equal(lineCounts(paired)[0], 4)
  const a = stats(s).dps
  const b = stats(paired).dps
  assert.equal(Math.round(a), Math.round(b))
  assert(a > b)
  assert.equal(checkPlan(s).changes, 0)
})
