import { expanded } from './catalog-fixture.mjs'
import { unlock, advanceCar } from './gear-fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  newFleet,
  upgrade,
  assign,
  sendTrip,
  accrue,
  endTrip,
  carOf,
  dutyOf,
  posts,
  install,
  aimAt,
  autoStaff,
} from '../src/fleetState.js'
import { gunIds } from '../src/fleetCatalog.js'
import { greetings, replies } from '../src/fleetGreetings.js'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import { episodes, ownsTrinket, lineText, readyStory, readBeat } from '../src/fleetEpisodes.js'
import {
  makeTask,
  cableTick,
  inGreen,
  connected,
  playTask,
  turnPage,
  shortTrip,
  seekLetter,
  company,
  arrange,
  spendTime,
} from '../src/fleetActivities.js'
import { keepPlan, previewPlan, layout, applyPlan, comparePlans, trial } from '../src/fleetFormations.js'
import { Expedition, wave, monsters, lock } from '../src/fleetBattle.js'
import {
  sectors,
  zone,
  regions,
  airborne,
  armored,
  weatherHigh,
  weatherPower,
  barrier,
  lapOf,
  startOf,
} from '../src/fleetRoutes.js'

const raw = readFileSync(new URL('./fixtures/rail-fleet-0.4.json', import.meta.url), 'utf8')
const clone = (v) => JSON.parse(JSON.stringify(v))
const t = Date.parse('2026-12-20T08:00:00Z')
function testFleet(lv = 3) {
  const s = newFleet(t)
  s.copies = s.copies.map((_, i) => +(i < 15))
  s.coins = 5e5
  s.wins = 1600
  for (const g of gunIds) if (!s.lab[g]) assert(unlock(s, 'gun', g))
  for (const c of s.cars) if (lv > 1) assert(advanceCar(s, c.id, lv - 1))
  autoStaff(s)
  return s
}
function full() {
  const s = testFleet(10)
  s.best = 71
  s.copies.fill(2)
  s.mail = s.copies.map((_, id) => id)
  return s
}
test('0.4.0 export migrates once including three letters, deployed crew, time and in-flight work', () => {
  const data = JSON.parse(raw).run.data
  const store = new Map([['goyyui.rail.fleet.progress', raw]])
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const slot = new FleetSlot(storage),
    s = slot.snapshot()
  assert.equal(slot.parse(raw).migrated, true)
  assert.equal(s.format, 19)
  assert.equal(data.format, 1)
  assert.equal(slot.status, '')
  for (const [k, v] of Object.entries(expanded(data))) if (k !== 'format') assert.deepEqual(s[k], v)
  assert(readyStory(s, 1))
  assert(!readyStory(s, 2))
  assert.deepEqual(s, migrateFleet(migrateFleet(data)))
  assert.equal(migrateFleet({ ...data, guests: [] }).format, 1)
  assert.equal(s.trips[0].id, 4)
  assert(!endTrip(s, 4))
  accrue(s, s.lastAt + 60001)
  assert(endTrip(s, 4).fresh)
  assert(slot.persist(s))
  assert.equal(storage.getItem(slot.backup), raw)
  assert.deepEqual(new FleetSlot(storage).snapshot(), s)
  assert(slot.replace(raw))
  assert.equal(JSON.parse(storage.getItem(slot.key)).run.data.format, 19)
  assert.equal(slot.parse(slot.serialize()).migrated, false)
  assert.deepEqual(slot.snapshot().mail, [2, 1, 0])
})
test('a damaged v2 primary can fall back to a real v1 backup without rewriting it or a future save', () => {
  const key = 'goyyui.rail.fleet.progress',
    backup = key + '.bak'
  const store = new Map([
    [key, '{"partial":1}'],
    [backup, raw],
  ])
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const slot = new FleetSlot(storage),
    s = slot.snapshot()
  assert.equal(slot.status, 'recovered')
  assert.equal(s.format, 19)
  assert(keepPlan(s, 0))
  assert(arrange(s, 1, 2))
  assert(spendTime(s, 1, 2))
  assert(turnPage(s, 1, 'next'))
  assert(slot.persist(s))
  assert.deepEqual(new FleetSlot(storage).snapshot(), s)
  assert.equal(store.get(backup), raw)
  const patch = JSON.parse(store.get(key))
  patch.run.data.format = 20
  store.set(key, JSON.stringify(patch))
  const protectedSlot = new FleetSlot(storage)
  assert.equal(protectedSlot.status, 'newer')
  assert(!protectedSlot.persist(s))
  assert(!protectedSlot.replace(raw))
  assert.equal(store.get(key), JSON.stringify(patch))
  assert.equal(store.get(backup), raw)
})
test('restoring exact gunners, priorities and blanks preserves new turrets and cars; undo round trips', () => {
  const s = testFleet()
  install(s, 'guard', 1, 'burst')
  aimAt(s, 'guard', 1, 'weak')
  assign(s, 'guard', 1, 0)
  assert(keepPlan(s, 0))
  const original = layout(s)
  assert(!applyPlan(s, 0))
  assert(applyPlan(s, 1))
  assert(applyPlan(s, -1))
  assert.deepEqual(layout(s), original)
  assert(unlock(s, 'car', 'volt'))
  assert(upgrade(s, 'engine', 3))
  assert(advanceCar(s, 'guard', 3))
  assert(install(s, 'guard', 2, 'burst'))
  assert(assign(s, 'guard', 2, 0))
  assert(assign(s, 'volt', -1, 8))
  assert(aimAt(s, 'guard', 0, 'weak'))
  const prev = clone(s),
    p = previewPlan(s, 0)
  assert.equal(p.extra, 1)
  assert.deepEqual(s, prev)
  assert(applyPlan(s, 0))
  assert.equal(carOf(s, 'engine').lv, 6)
  assert.equal(carOf(s, 'guard').mounts[1].op, 0)
  assert.equal(carOf(s, 'guard').mounts[1].aim, 'weak')
  assert.equal(carOf(s, 'guard').mounts[2].gun, 'burst')
  assert.equal(carOf(s, 'guard').mounts[2].op, null)
  assert.equal(carOf(s, 'volt').work, 8)
  assert.deepEqual(s.lab, prev.lab)
  assert.equal(s.coins, prev.coins)
  assert(validFleet(s))
  assert(applyPlan(s, -1))
  assert.deepEqual(s.cars, prev.cars)
})
test('no plan can recall a traveller, duplicate a worker, purchase a blueprint or unlock sockets', () => {
  const s = newFleet(t)
  keepPlan(s, 1)
  assert(seekLetter(s, 0, 0, true))
  assert(applyPlan(s, 2))
  assert(!dutyOf(s, 0))
  assert.deepEqual(previewPlan(s, 1).pending, [0])
  const prior = clone(s)
  assert(!applyPlan(s, 1))
  assert.deepEqual(s, prior)
  assert(applyPlan(s, 1, true))
  assert.equal(carOf(s, 'cargo').work, null)
  assert(!dutyOf(s, 0))
  assert.deepEqual(s.trips, prior.trips)
  assert(validFleet(s))
  const old = layout(testFleet())
  old[1].mounts[1].gun = 'saw'
  s.plans[2] = old
  assert(previewPlan(s, 2).locked.length >= 2)
  const before = clone(s)
  assert(!applyPlan(s, 2, true))
  assert.deepEqual(s, before)
  assert(keepPlan(s, 2, true))
  assert.equal(s.plans[2], null)
  assert(validFleet(s))
})
test('comparisons play the real waves without changing the train. Situational teams win different fights', () => {
  for (const [n, lv, first, second] of [
    [23, 10, 1, 0],
    [23, 10, 2, 0],
  ]) {
    const s = testFleet(lv),
      before = clone(s)
    const result = comparePlans(s, n)
    assert.deepEqual(s, before)
    assert(result.plans[first].win)
    assert(!result.plans[second].win)
    assert(applyPlan(s, first))
    assert.deepEqual(trial(s, n), result.plans[first])
    const b = new Expedition({ ...s, stage: n, auto: false })
    while (!b.result) b.tick(1 / 60)
    for (const k of ['win', 'taken', 'dealt', 'seconds']) assert.equal(b.result[k], result.plans[first][k])
    assert(b.result.dealt > 0)
  }
})
test('quick switching neither refills HP, resets cooldowns nor grants a free volley', () => {
  const s = testFleet()
  const b = new Expedition(s)
  for (let i = 0; i < 36; i++) b.tick(1 / 60)
  b.hp = b.kit.hp * 0.32
  const times = [...b.cannons].map(([k, c]) => [k, c.reload])
  assert(times.some(([, n]) => n > 0))
  b.nextTalent.set(0, 4)
  assert(applyPlan(s, 2))
  b.refit()
  assert(Math.abs(b.hp / b.kit.hp - 0.32) < 1e-8)
  for (const [k, n] of times) assert.equal(b.cannons.get(k).reload, n)
  assert.equal(b.nextTalent.get(0), 4)
})

test('seven stations, an endless route, exclusive enemies, telegraphed boss defenses and changing weather', () => {
  const roster = new Set()
  for (let n = 1; n < 400; n++) {
    const key = zone(n)
    assert.equal(lapOf(n), Math.floor((n - 1) / 35))
    assert.equal(startOf(n), n - ((n - 1) % 5))
    assert.equal(key, zone(n + 35))
    assert(wave(n).every((v) => monsters[v.kind]))
    assert(wave(n).some((v) => v.kind === regions[key].enemy))
    if (n % 5 === 0) roster.add(regions[key].boss)
  }
  assert.equal(roster.size, sectors.length)
  assert(armored({ kind: 'drone' }) && airborne({ kind: 'drone' }))
  assert(!weatherHigh(3.9))
  assert(weatherHigh(4))
  assert.equal(weatherPower('forge', 'ember', 6), 1.65)
  assert.equal(weatherPower('wind', 'flak', 8), 1)
  assert.equal(weatherPower('hive', 'arc', 4), 1.35)
  assert.equal(weatherPower('city', 'rail', 12), 1.3)
  for (const key of sectors) {
    const b = new Expedition({ ...full(), stage: startOf(1, key) + 4 })
    b.time = 5
    b.advanceWave()
    const q = b.enemies.find((v) => v.kind === 'queen')
    assert.equal(q.region, key)
    if (key === 'marsh') {
      assert.equal(barrier(b, q), 0.36)
      q.burn = 1
      assert.equal(barrier(b, q), 0)
      const plant = b.enemies.find((e) => e.kind === 'moss')
      const hp = (plant.hp /= 2)
      b.move(plant, 0.1)
      assert(plant.hp > hp)
      plant.burn = 1
      plant.flame = 0
      const old = plant.hp
      b.move(plant, 0.1)
      assert.equal(plant.hp, old)
    }
    if (key === 'hive') {
      assert.equal(barrier(b, q), 0.55)
      b.enemies = b.enemies.filter((e) => e.kind !== 'brood')
      assert.equal(barrier(b, q), 0)
    }
    if (key === 'city') {
      assert.equal(barrier(b, q), 0.45)
      b.target(q.id)
      assert.equal(barrier(b, q), 0)
      b.target(q.id)
      assert(b.use('pulse'))
      assert.equal(barrier(b, q), 0)
    }
    if (key === 'wind' || key === 'lake')
      assert.equal(lock([q, { ...q, id: 99, kind: 'bug', z: 1 }], 'air'), q)
    q.z = 1
    q.wait = 0
    b.move(q, 0.001)
    if (key === 'forge') assert.equal(q.rage, 1)
    if (key === 'wind') assert(q.wait < 3)
    if (key === 'lake') assert.equal([...b.cannons.values()][0].reload, 0.6)
  }
})
test('chapter fieldwork shortcut respects reserved duties, full crews and pending returns', () => {
  const s = newFleet(t)
  assert(!seekLetter(s, 0, 0))
  assert(dutyOf(s, 0))
  assert(seekLetter(s, 0, shortTrip(s), true))
  assert(!seekLetter(s, 1, 0, true))
  assert(dutyOf(s, 1))
  assert(seekLetter(s, 1, shortTrip(s), true))
  assert(seekLetter(s, 2, shortTrip(s), true))
  assert.equal(shortTrip(s), -1)
  assert(!seekLetter(s, 4, -1, true))
  assert(dutyOf(s, 4))
  assert(!readyStory(s, 1))
  accrue(s, s.lastAt + 900001)
  for (const i of [0, 1, 2]) assert(endTrip(s, i).fresh)
  assert(readyStory(s, 1))
  assert(!seekLetter(s, 0, 0))
  assert(validFleet(s))
})
function walk(s, i, path) {
  let steps = 0
  while (++steps < 16) {
    const beat = readBeat(s, i)
    assert(beat)
    if (!beat.action) assert(lineText(beat))
    const result = turnPage(
      s,
      i,
      beat.next ? 'next' : beat.choices ? path : beat.action ? 'solved' : 'finish',
    )
    assert(result)
    assert(validFleet(s))
    if (result.item) return result
  }
  assert.fail('chapter did not end')
}
test('all story graphs have valid targets, voices, lines and endings; payouts occur once across all sixteen paths', () => {
  const s = full()
  for (const e of episodes) {
    const seen = new Set(),
      pending = [e.start]
    while (pending.length) {
      const id = pending.pop()
      if (seen.has(id)) continue
      const line = e.nodes[id]
      assert(line)
      assert.equal(
        [!!line.next, !!line.choices, !!line.action, line.ending !== undefined].filter(Boolean).length,
        1,
      )
      if (!line.action) assert(e.cast.includes(line.actor) && lineText(line))
      seen.add(id)
      if (line.next || line.action) pending.push(line.next || line.pass)
      if (line.choices) pending.push(...line.choices.map((o) => o.to))
    }
    assert.equal(seen.size, Object.keys(e.nodes).length)
    assert(!turnPage(s, e.id, 'finish'))
    assert(walk(s, e.id, 0).first)
    const prize = s.tickets
    assert(ownsTrinket(s, e.id * 2))
    assert(walk(s, e.id, 1).fresh)
    assert(ownsTrinket(s, e.id * 2 + 1))
    assert(!walk(s, e.id, 1).fresh)
    assert.equal(s.tickets, prize)
    assert.equal(s.endings[e.id], 3)
    assert.equal(s.bookmarks[e.id], null)
  }
  assert(!turnPage(newFleet(t), 1, 'next'))
})
test('signal, cable and pipe activities are solvable. Late inputs fail safely and assisted retries work', () => {
  for (const e of episodes) {
    const a = makeTask(e.id)
    assert(!a.won)
    if (a.type === 'signal') {
      playTask(a, (a.sequence[0] + 1) % 3)
      assert(a.wrong)
      for (const x of a.sequence) playTask(a, x)
    } else if (a.type === 'cable') {
      playTask(a)
      cableTick(a, 15)
      assert(a.fail && !playTask(a))
      for (const easy of [true, false]) {
        Object.assign(a, makeTask(e.id, easy))
        playTask(a)
        playTask(a)
        assert.equal(a.misses, 1)
        for (let n = 0; n < 1500 && !a.won; n++) {
          cableTick(a, 1 / 60)
          if (inGreen(a)) playTask(a)
        }
        assert.equal(a.locks, 2)
      }
    } else {
      for (const key of a.path) for (let k = 0; k < 4 && a.turns[key] !== 0 && !a.won; k++) playTask(a, key)
      assert.deepEqual(connected(a), a.path)
    }
    assert(a.won)
    assert(!playTask(a, 1))
  }
})
test('all 80 passengers can visit 3 cabins, receive one gift per room, and return after a trip', () => {
  const s = full()
  assert.equal(greetings.length, 80)
  assert.equal(replies.length, 80)
  assert(replies.every((row) => row.length === 3 && row.every((line) => line.length > 5)))
  assert.equal(new Set([...greetings, ...replies.flat()]).size, 320)
  const old = layout(s)
  for (let room = 0; room < 3; room++) {
    for (let id = 0; id < 80; id++) {
      assert(arrange(s, room, id))
      const guests = company(s, room)
      assert.equal(guests[0], id)
      assert.equal(new Set(guests).size, 3)
      assert(spendTime(s, room, id))
      assert(!spendTime(s, room, id))
    }
  }
  assert.deepEqual(old, layout(s))
  assert(sendTrip(s, 0, 79))
  assert(!company(s, 1).includes(79))
  assert(!arrange(s, 1, 79))
  assert(endTrip(s, 79, true))
  assert.equal(company(s, 1)[0], 79)
  assert(s.visits.every((n) => n === 7))
  assert(validFleet(s))
})
test('reject invalid or forged bookmarks, plans, decorations and visit state; largest profile round-trips', () => {
  const s = full()
  for (const key of ['sky', 'forge', 'frost', 'volt']) {
    if (!s.cars.some((c) => c.id === key)) assert(unlock(s, 'car', key))
    if (s.cars.find((c) => c.id === key).lv === 1) assert(advanceCar(s, key, 9))
  }
  for (const i of [0, 1, 2]) {
    applyPlan(s, i)
    keepPlan(s, i)
  }
  assert.equal(posts(s).length, 15)
  for (let i = 0; i < 8; i++) {
    walk(s, i, 0)
    turnPage(s, i, 'next')
  }
  for (let i = 0; i < 3; i++) arrange(s, i, i)
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  assert(slot.serialize().length < 18000)
  assert.deepEqual(slot.snapshot(), s)
  const broken = [
    (s) => (s.plans[0][1].mounts[0].op = s.plans[0][0].work),
    (s) => (s.previous[1].mounts[0].gun = 'missing'),
    (s) => (s.guests[0] = 80),
    (s) => (s.visits[0] = 8),
    (s) => (s.bookmarks[1] = 'constructor'),
    (s) => (s.endings[0] = 4),
    (s) => (s.mail = []),
    (s) => (s.charm = 1),
    (s) => (s.charm = 16),
    (s) => (s.format = 1),
    (s) => (s.format = 20),
  ]
  for (const corrupt of broken) {
    const bad = clone(s)
    corrupt(bad)
    assert(!validFleet(bad), String(corrupt))
    assert(!slot.persist(bad))
    assert.deepEqual(slot.snapshot(), s)
  }
})
