import { allowedGuns, capacityOf } from '../src/loadout.js'
import { unlock, advanceCar, buildStars } from './gear-fixture.mjs'
import { promote } from '../src/fleetGear.js'
import { landShots } from '../src/ballistics.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { passengers, byGrade } from '../src/fleetCast.js'
import { letters } from '../src/fleetLetters.js'
import { remaining, sendTrip, endTrip, errandPay, errands } from '../src/fleetState.js'
import { artFrame } from '../src/fleetCards.js'
import { carIds, gunIds, bodyForm, personBonus, exchangeCost, lines } from '../src/fleetCatalog.js'
import {
  newFleet,
  posts,
  lineCounts,
  efficiency,
  pairBonus,
  assign,
  carOf,
  autoStaff,
  countCrew,
  dutyOf,
  postAt,
  stats,
  upgrade,
  carPrice,
  install,
  aimAt,
  accrue,
  pending,
  collect,
  capacity,
  hour,
  trade,
  recruit,
  drawChances,
  invite,
  simulate,
  takeGoal,
  travel,
  clearStage,
  stagePrize,
} from '../src/fleetState.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { Expedition, wave, lock, isBoss, sectors, zone } from '../src/fleetBattle.js'

const now = 1700000000000
const copy = (o) => structuredClone(o)
const clone = (s, fn) => {
  const a = copy(s)
  fn(a)
  return a
}
function kit(n = 1) {
  const s = newFleet(now)
  s.coins = 5e13
  s.wins = 4800
  for (const g of gunIds) if (!s.lab[g]) assert(unlock(s, 'gun', g))
  s.copies.fill(1)
  for (const [i, id] of carIds.slice(0, 8).entries()) {
    if (i >= 3 && !carOf(s, id)) assert(unlock(s, 'car', id))
    if (n > 1) assert(advanceCar(s, id, n - 1))
    const c = carOf(s, id)
    for (let j = 1; j < c.mounts.length; j++)
      assert(install(s, id, j, allowedGuns(id)[j % allowedGuns(id).length]))
  }
  autoStaff(s)
  return s
}
test('eighty original passengers have unique identities, gameplay profiles, art cells and both certifications', () => {
  assert.equal(passengers.length, 80)
  for (const k of ['id', 'name', 'talent', 'quote', 'job'])
    assert.equal(new Set(passengers.map((p) => p[k])).size, 80, k)
  assert.equal(new Set(passengers.map((p) => [p.line, p.car, p.gun, p.grade].join('/'))).size, 80)
  assert.equal(new Set(passengers.map((p) => JSON.stringify(artFrame(p.id)))).size, 80)
  assert.deepEqual(
    byGrade.map((row) => row.length),
    [40, 20, 20],
  )
  for (const line of lines) assert.equal(passengers.filter((p) => p.line === line).length, 8)
  const s = kit(3)
  for (const p of passengers) {
    assert.equal(artFrame(p.id).x < artFrame(p.id).nx, true)
    assert.equal(artFrame(p.id).y < artFrame(p.id).ny, true)
    assert(carIds.includes(p.car) && gunIds.includes(p.gun))
    assert(personBonus(p, 2) > personBonus(p, 1))
    const t = postAt(s, p.car, -1)
    assert.equal(efficiency(s, t, p.id), 130 + personBonus(p))
    if (t.person !== p.id) assert(assign(s, t.car, -1, p.id))
    assert.equal(dutyOf(s, p.id).car, p.car)
    assert(validFleet(s))
  }
})
test('unlimited carriage and train upgrades unlock only real sockets at levels 3, 6, 10 and keep changing', () => {
  const s = newFleet(now)
  const c = s.cars[0]
  s.coins = 4e13
  s.wins = 4e6
  assert(unlock(s, 'gun', 'laser'))
  assert(!install(s, 'engine', 1, 'arc'))
  assert(!assign(s, 'engine', 1, 3))
  assert(!upgrade(s, 'engine', 0))
  assert(!upgrade(s, 'engine', -1))
  assert(!upgrade(s, 'engine', 0.5))
  assert(!upgrade(s, 'engine', 1e100))
  const price = carPrice(c, 9)
  for (let lv = 2; lv <= 10; lv++) {
    assert(upgrade(s, 'engine'))
    assert.equal(c.mounts.length, capacityOf(c.id, lv))
    assert(advanceCar(s, 'guard'))
    assert.equal(s.cars[1].mounts.length, lv < 3 ? 1 : lv < 6 ? 2 : lv < 10 ? 3 : 4)
  }
  assert.equal(s.coins, 4e13 - price)
  assert.equal(s.cars[1].mounts[3].gun, null)
  assert(!install(s, 'engine', 3, 'laser'))
  assert(install(s, 'guard', 3, 'burst'))
  assert(!install(s, 'engine', 4, 'arc'))
  assert(upgrade(s, 'engine', 10))
  assert.notEqual(bodyForm(10).name, bodyForm(20).name)
  assert(upgrade(s, 'engine', 100000))
  assert(advanceCar(s, 'guard', 100000))
  assert.equal(c.lv, 100020)
  assert.equal(bodyForm(c.lv).next, 100030)
  assert.equal(s.cars[1].mounts[3].gun, 'burst')
  assert.equal(c.mounts.length, 0)
  assert(Number.isFinite(stats(s).dps))
  assert(validFleet(s))
})
test('carriages are unique, blueprints can be reused, research is shared and the last turret is protected', () => {
  const s = newFleet(now)
  const before = copy(s)
  assert(!unlock(s, 'car', 'cargo'))
  assert(!install(s, 'cargo', -1, 'burst'))
  assert(!promote(s, 'gun', 'toString'))
  assert(!install(s, 'engine', 0, 'toString'))
  assert.deepEqual(s, before)
  assert(!install(s, 'guard', 0, 'arc'))
  assert(unlock(s, 'gun', 'arc'))
  assert(!install(s, 'guard', 0, 'arc'))
  assert(!install(s, 'cargo', 0, 'arc'))
  assert.equal(s.coins, before.coins)
  const dps = stats(s).dps
  assert(buildStars(s, 'gun', 'burst'))
  assert(stats(s).dps > dps)
  assert(aimAt(s, 'guard', 0, 'air'))
  assert(!aimAt(s, 'guard', 0, 'prototype'))
  assert(!install(s, 'guard', 0, null))
  assert(upgrade(s, 'engine', 2))
  assert(advanceCar(s, 'guard', 2))
  assert(install(s, 'guard', 1, 'burst'))
  assert(install(s, 'guard', 0, null))
  assert.equal(dutyOf(s, 4), undefined)
  assert(!install(s, 'guard', 1, null))
  const all = kit(10)
  assert.equal(posts(all).length, 20)
  assert.equal(stats(all).turrets.length, 13)
  assert.equal(all.cars.length, 8)
  assert(validFleet(all))
})
test('crew swaps include passenger zero, efficiency affects fire and passive income and automatic shifts preserve manual work', () => {
  const s = newFleet(now)
  const initial = stats(s)
  assert.equal(pairBonus(s).damage, 0.04)
  assert.equal(lineCounts(s)[0], 3)
  assert(assign(s, 'guard', 0, null))
  assert(stats(s).dps < initial.dps)
  assert(assign(s, 'guard', 0, 3))
  assert(assign(s, 'guard', 0, 0))
  assert.equal(s.cars[2].work, 3)
  assert.equal(s.cars[1].mounts[0].op, 0)
  assert(stats(s).perMin < initial.perMin)
  assert(!assign(s, 'cargo', -1, 79))
  assert(assign(s, 'guard', 0, null))
  assert.equal(autoStaff(s), 1)
  assert.equal(autoStaff(s), 0)
  assert.equal(dutyOf(s, 3).car, 'cargo')
  assert.equal(s.cars[2].work, 3)
  assert(validFleet(s))
})
test('wall time settles at the previous rate, with remainder, rollback protection and a total 12h cap', () => {
  const s = newFleet(now),
    v = stats(s).perMin
  accrue(s, now + hour / 2)
  assert.equal(s.bank, v * 30)
  assert(upgrade(s, 'engine', 2))
  assert(advanceCar(s, 'cargo', 2))
  const v2 = stats(s).perMin
  assert(v2 > v)
  assert.equal(accrue(s, now + hour / 4), 0)
  accrue(s, now + hour / 2 + 1000)
  assert.deepEqual(collect(s), { coins: v * 30 + Math.floor(v2 / 60), tickets: 0 })
  assert.equal(collect(s), null)
  const leftover = s.bank
  assert(leftover > 0 && leftover < 1)
  accrue(s, now + hour)
  assert.deepEqual(collect(s), { coins: v2 * 30, tickets: 1 })
  accrue(s, now + hour * 10)
  accrue(s, now + hour * 36)
  assert.equal(s.idleMs, capacity)
  assert.equal(accrue(s, now + hour * 37), 0)
  assert.deepEqual(pending(s), { coins: v2 * 720, tickets: 12 })
  collect(s)
  assert.equal(accrue(s, now + hour * 37), 0)
  assert.equal(collect(s), null)
  assert(validFleet(s))
})
test('single and ten pulls share the exact counters, duplicate rewards and hard guarantees across reload', () => {
  const s = newFleet(now)
  s.tickets = 41
  const rng = () => 0
  for (let j = 0; j < 9; j++) recruit(s, 1, rng)
  assert.deepEqual(drawChances(s), [0, 95, 5])
  assert.equal(passengers[recruit(s, 1, rng)[0].id].rank, 1)
  for (let i = 0; i < 2; i++) {
    const result = recruit(s, 10, rng)
    assert.equal(passengers[result[9].id].rank, 1)
  }
  for (let j = 0; j < 9; j++) recruit(s, 1, rng)
  assert.deepEqual(drawChances(s), [0, 0, 100])
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  const next = slot.snapshot(now)
  const lucky = recruit(next, 1, rng)[0]
  assert.equal(passengers[lucky.id].rank, 2)
  assert.equal(lucky.medals, 8)
  assert.equal(next.sinceSSR, 0)
  assert.equal(next.sinceSR, 0)
  assert.equal(next.draws, 40)
  assert.deepEqual(drawChances(next), [65, 30, 5])
  recruit(next, 1, rng)
  assert.equal(next.log.length, 40)
  const before = copy(next)
  assert.equal(recruit(next, 10, rng), null)
  assert.equal(recruit(next, -1, rng), null)
  assert.deepEqual(next, before)
  assert(validFleet(next))
})
test('each of the eighty people is in the advertised pool and can be invited exactly once if missing', () => {
  for (const p of passengers) {
    const s = newFleet(now)
    const rolls = [[0.1, 0.75, 0.98][p.rank], (byGrade[p.rank].indexOf(p) + 0.1) / byGrade[p.rank].length]
    const [r] = recruit(s, 1, () => rolls.shift())
    assert.equal(r.id, p.id)
    const other = newFleet(now)
    if (other.copies[p.id]) continue
    other.medals = exchangeCost(p)
    const n = countCrew(other)
    assert(invite(other, p.id))
    assert(!invite(other, p.id))
    assert.equal(other.medals, 0)
    assert.equal(countCrew(other), n + 1)
    assert.equal(other.draws, 0)
    assert(validFleet(other))
  }
})
test('shop, daily gifts, tasks, simulated receipts and first clears never charge or award twice', () => {
  const s = newFleet(now)
  assert(!trade(s, 'ten'))
  assert(trade(s, 'morning', now))
  assert(!trade(s, 'morning', now))
  assert(!trade(s, 'morning', now - 24 * hour))
  assert(trade(s, 'morning', now + 24 * hour))
  assert(trade(s, 'welcome'))
  assert(!trade(s, 'welcome'))
  const stars = s.stars
  assert(!simulate(s, 3))
  assert(!simulate(s, 1))
  s.wins = 160
  assert(simulate(s, 1))
  assert(!simulate(s, 1))
  assert.equal(s.stars, stars + 680)
  assert.equal(s.orders, 1)
  assert(trade(s, 'ten'))
  assert(!takeGoal(s, 'story'))
  assert(takeGoal(s, 'story', { wins: 1 }))
  assert(!takeGoal(s, 'story', { wins: 2 }))
  assert(takeGoal(s, 'saved', { reunion: true }))
  assert(takeGoal(s, 'rush', { rush: 1200 }))
  assert(!travel(s, 3))
  const expected = stagePrize(s, 1)
  assert.deepEqual(clearStage(s), expected)
  assert(travel(s, 1, false))
  assert.equal(clearStage(s).stars, 0)
  assert.equal(s.stage, 1)
  assert.equal(s.best, 1)
  assert(validFleet(s))
})

function storage() {
  const m = new Map()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  }
}
test('separate save keys, conflict recovery, local-only export, damaged data and future versions', () => {
  const mem = storage(),
    key = 'goyyui.rail.fleet.progress',
    story = 'goyyui.rail.progress'
  mem.setItem(story, 'old story data')
  const a = new FleetSlot(mem),
    s = kit(11)
  assert(a.persist(s))
  assert.deepEqual(a.snapshot(), s)
  const other = new FleetSlot(mem)
  const from = copy(s)
  from.coins++
  assert(other.persist(from))
  assert(a.persist({ ...s, stars: 0 }))
  assert.equal(a.status, 'conflict')
  assert.deepEqual(new FleetSlot(mem).snapshot(), from)
  assert.equal(mem.getItem(story), 'old story data')
  mem.setItem(key, 'corrupt')
  const recovered = new FleetSlot(mem)
  assert.equal(recovered.status, 'recovered')
  assert.deepEqual(recovered.snapshot(), s)
  const future = JSON.parse(other.serialize())
  future.run.data.format = 14
  mem.setItem(key, JSON.stringify(future))
  const newOnly = new FleetSlot(mem)
  assert.equal(newOnly.status, 'newer')
  const temp = newFleet(now)
  assert(upgrade(temp, 'engine'))
  assert(!newOnly.persist(temp))
  assert.deepEqual(newOnly.parse(newOnly.serialize()).value.run.data, temp)
  assert(!newOnly.replace(other.serialize()))
  assert.equal(mem.getItem(key), JSON.stringify(future))
  mem.clear()
  mem.setItem(key, 'corrupt')
  const bad = new FleetSlot(mem)
  assert.equal(bad.status, 'bad')
  assert(!bad.persist(temp))
  assert.equal(mem.getItem(key), 'corrupt')
  assert.deepEqual(bad.parse(bad.serialize()).value.run.data, temp)
  assert(bad.replace(other.serialize()))
  assert.equal(bad.status, '')
  assert.deepEqual(new FleetSlot(mem).snapshot(), from)
  const noStorage = new FleetSlot(null)
  assert(noStorage.persist(from))
  assert.deepEqual(noStorage.parse(noStorage.serialize()).value.run.data, from)
  mem.clear()
  const noSpace = new FleetSlot({
    getItem: () => null,
    setItem() {
      throw Error('no quota')
    },
  })
  assert(noSpace.persist(from))
  assert(noSpace.localOnly)
  assert.deepEqual(noSpace.snapshot(), from)
})
test('untrusted profile data, impossible sockets, duplicate placements and negative counters are rejected', () => {
  const s = kit(10),
    store = new FleetSlot(null)
  assert(store.persist(s))
  const base = store.serialize()
  for (const edit of [
    (a) => a.copies.pop(),
    (a) => (a.copies[2] = 0),
    (a) => (a.cars[0].work = a.cars[1].work),
    (a) => (a.cars[1].mounts[0].op = 99),
    (a) => a.cars[1].mounts.push({ gun: null, op: null, aim: 'close' }),
    (a) => (a.cars[1].id = 'engine'),
    (a) => (a.cars[2].lv = 0),
    (a) => (a.cars[1].mounts[0].gun = 'constructor'),
    (a) => (a.cars[1].mounts[1].aim = '__proto__'),
    (a) => (a.lab.rail = -1),
    (a) => (a.cars[3].lv = Number.MAX_VALUE),
    (a) => (a.coins = Infinity),
    (a) => (a.stars = -1),
    (a) => (a.sinceSR = 10),
    (a) => (a.sinceSSR = 40),
    (a) => (a.medals = 1.5),
    (a) => a.log.push({ id: 93 }),
    (a) => (a.stage = 4),
    (a) => (a.idleMs = capacity + 1),
    (a) => (a.ticketMs = hour),
    (a) => a.claimed.push('welcome', 'welcome'),
    (a) => a.claimed.push('<script>'),
    (a) => (a.lastPack = 'paid'),
    (a) => (a.lastAt = 0),
    (a) => (a.cars[0].unexpected = 1),
  ]) {
    const bad = clone(s, edit)
    assert(!validFleet(bad), String(edit))
    const parsed = JSON.parse(base)
    parsed.run.data = bad
    assert.equal(store.replace(JSON.stringify(parsed)), false)
    assert.equal(store.serialize(), base)
  }
})
function run(s, stage, manual = false) {
  const b = new Expedition(s)
  b.jump(stage, true)
  assert.equal(b.stage, stage)
  const damage = new Set()
  b.notify = (t, p) => {
    if (t === 'fire') damage.add(p.t.gun)
  }
  for (let i = 0; i < 60 * 50 && !b.result; i++) {
    if (manual) {
      if (b.enemies.length >= 3 || b.enemies.some((e) => e.mark)) b.use('pulse')
      if (b.hp < b.kit.hp * 0.62) b.use('repair')
    }
    b.tick(1 / 60)
  }
  assert(b.result)
  return { b, damage }
}
test('automation wins early stages, falls back without resources lost and a viable build clears the boss', () => {
  const s = newFleet(now)
  for (let stage = 1; stage < 4; stage++) {
    const { b } = run(s, stage)
    assert(b.result.win)
    assert.equal(s.best, stage)
    assert.equal(s.stage, stage + 1)
  }
  const before = s.coins
  const loss = run(s, 4).b
  assert(!loss.result.win)
  assert.equal(s.stage, 3)
  assert(!s.auto)
  assert.equal(s.coins, before)
  assert.equal(s.best, 3)
  autoStaff(s)
  assert(unlock(s, 'gun', 'arc'))
  assert(unlock(s, 'car', 'forge'))
  for (const id of ['engine', 'guard']) {
    assert(advanceCar(s, id, 2))
    if (id === 'guard') assert(install(s, id, 1, 'burst'))
  }
  assert(run(s, 4).b.result.win)
  const { b } = run(s, 5, true)
  assert(b.result.win)
  assert.equal(s.stage, 6)
  const after = s.coins
  b.tick(1 / 60)
  assert.equal(s.coins, after)
  assert(validFleet(s))
})
test('all regions, working mounts, target priorities and active controls', () => {
  const all = kit(10)
  assert.equal(new Set(Array.from({ length: 35 }, (_, i) => zone(i + 1))).size, sectors.length)
  for (let n = 1; n < 80; n++)
    assert.equal(
      wave(n).some((e) => e.kind === 'queen'),
      isBoss(n),
    )
  const b = new Expedition(all)
  const foes = [
    { id: 1, kind: 'bug', hp: 92, max: 92, z: 2 },
    { id: 2, kind: 'fly', hp: 10, max: 22, z: 7 },
    { id: 3, kind: 'brute', hp: 111, max: 172, z: -4 },
  ]
  assert.equal(lock(foes, 'close').id, 1)
  assert.equal(lock(foes, 'strong').id, 3)
  assert.equal(lock(foes, 'weak').id, 2)
  assert.equal(lock(foes, 'air').id, 2)
  assert.equal(lock(foes, 'strong', 1).id, 1)
  assert(b.target(b.enemies[0].id))
  assert(b.use('pulse'))
  assert(!b.use('pulse'))
  assert(!b.use('repair'))
  b.hp *= 0.4
  assert(b.use('repair'))
  assert.equal(b.hp, b.kit.hp * 0.76)
  assert(!b.use('repair'))
  const armed = kit(10)
  armed.best = 99
  armed.wins = 4800
  const run100 = run(armed, 100, true)
  assert.equal(run100.damage.size, 6)
  assert(validFleet(armed))
})
test('weapons apply distinct effects and operators really control shot damage', () => {
  const s = kit(10),
    b = new Expedition(s)
  b.enemies = Array.from({ length: 6 }, (_, i) => ({
    ...b.enemies[0],
    x: i * 0.5,
    z: 6,
    hp: 1e6,
    max: 1e6,
    id: i,
    kind: i === 1 ? 'fly' : i === 0 ? 'brute' : 'bug',
  }))
  const target = b.enemies[0],
    burst = b.kit.turrets[0]
  let cluster
  b.notify = (t, d) => {
    if (t === 'fire') cluster = d.cluster
  }
  const c = { streak: 0, last: -1 }
  const fire = (gun) => {
    b.fire({ ...burst, gun }, target, c)
    landShots(b, 1)
    return cluster
  }
  assert.equal(fire('burst').length, 1)
  assert.equal(fire('flak').length, 2)
  assert.equal(fire('rocket').length, 6)
  assert.equal(fire('arc').length, 4)
  assert(fire('rail')[0].amount > burst.hit * 1.6)
  c.last = -1
  const first = fire('laser')[0].amount
  for (let i = 0; i < 4; i++) fire('laser')
  assert(Math.abs(fire('laser')[0].amount / first - 2.5) < 1e-8)
  fire('frost')
  assert(b.enemies.every((e) => e.slow === 2))
  fire('ember')
  const old = target.hp
  b.move(target, 0.1)
  assert(target.hp < old && target.burn > 2)
  const post = postAt(s, burst.car, burst.slot)
  assert(assign(s, post.car, post.slot, null))
  b.refit()
  assert(b.kit.turrets[0].hit < burst.hit * 0.5)
})

test('all 80 reserve jobs deliver their own postcard, once, and can never overlap a station on the train', () => {
  const s = newFleet(now)
  assert.equal(letters.length, 80)
  assert.equal(new Set(letters.flat()).size, 160)
  s.copies.fill(1)
  for (const t of posts(s)) if (t.person !== null) assign(s, t.car, t.slot, null)
  for (const p of passengers) {
    const route = Math.floor(p.id / 8),
      start = s.lastAt
    assert.equal(errandPay(route, p.id).coins, Math.round(errands[route].reward.coins * 1.5))
    assert(sendTrip(s, route, p.id))
    assert(!sendTrip(s, route, p.id))
    assert(!sendTrip(s, (route + 1) % 10, p.id))
    assert(!assign(s, 'engine', 0, p.id))
    assert.equal(endTrip(s, p.id), null)
    accrue(s, start + errands[route].ms - 1)
    assert.equal(remaining(s, s.trips[0]), 1)
    assert.equal(endTrip(s, p.id), null)
    accrue(s, start + errands[route].ms)
    assert(endTrip(s, p.id).fresh)
    assert.equal(endTrip(s, p.id), null)
    assert(validFleet(s))
  }
  assert.equal(s.mail.length, 80)
  assert(sendTrip(s, 0, 0))
  assert(sendTrip(s, 1, 1))
  assert(sendTrip(s, 2, 2))
  assert(!sendTrip(s, 3, 3))
  autoStaff(s)
  assert(!dutyOf(s, 0) && !dutyOf(s, 1) && !dutyOf(s, 2))
  assert(endTrip(s, 2, true).recalled)
  const store = new FleetSlot(null)
  assert(store.persist(s))
  const next = store.snapshot()
  accrue(next, next.lastAt + hour)
  assert(!endTrip(next, 0).fresh)
  assert.equal(next.mail.length, 80)
  assert(validFleet(next))
  assert(!validFleet(clone(next, (a) => (a.trips[0].at = a.lastAt + 1))))
  assert(!validFleet(clone(next, (a) => (a.cars[0].work = 1))))
  assert(!validFleet(clone(next, (a) => a.mail.push(0))))
})
