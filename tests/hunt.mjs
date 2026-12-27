import { switchCar } from '../src/loadout.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { advise, dutyReport } from '../src/huntCrew.js'
import { Pursuit, recommendedThreat } from '../src/huntBattle.js'
import { eligible, rivals, threatLimit, beaten } from '../src/huntData.js'
import { evolve, togglePart, freeParts, routeName, rigAt, unlockedTier } from '../src/fleetArsenal.js'
import { newFleet, stats, install, upgrade, upgradeSlot, takeGoal } from '../src/fleetState.js'
import { FleetSlot, migrateFleet, validFleet } from '../src/fleetSave.js'
import { carIds, gunIds } from '../src/fleetCatalog.js'
import { gearTickets, slotLevel } from '../src/fleetGear.js'
import { huntTrain } from './hunt-fixture.mjs'
import { expanded } from './catalog-fixture.mjs'
import { unlock, advanceCar } from './gear-fixture.mjs'
import { reorder, keepPlan, applyPlan, previewPlan } from '../src/fleetFormations.js'
import { storyKit } from '../src/storyTrain.js'
import { Expedition } from '../src/fleetBattle.js'

const raw = (v) => readFileSync(new URL('./fixtures/rail-fleet-' + v + '.json', import.meta.url), 'utf8')
const prior = (version = '0.7.1') => new FleetSlot(null).parse(raw(version)).value.run.data
function finish(b) {
  for (let i = 0; i < 60 * (b.limit + 1) && !b.result; i++) b.tick(1 / 60)
  assert(b.result)
  assert(validFleet(b.s))
  return b.result
}
function roundTrip(s) {
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  assert.deepEqual(slot.parse(slot.serialize()).value.run.data, s)
}
function career(n = 6) {
  const s = prior()
  for (let i = 0; i < n; i++) assert(finish(new Pursuit(s, i)).win)
  return s
}
test('long-train and pursuit tasks can only be claimed once, with separate full-train survivals', () => {
  const base = newFleet()
  const goals = ['rivals', 'spoils', 'ark', 'unbroken', 'arsenal']
  for (const id of goals) assert(!takeGoal(base, id))
  const s = huntTrain(15, 6)
  assert(!takeGoal(s, 'spoils'))
  for (let i = 0; i < 6; i++) assert(finish(new Pursuit(s, i)).win)
  for (const id of goals) {
    assert(takeGoal(s, id), id)
    assert(!takeGoal(s, id))
  }
  roundTrip(s)
})
test('briefing suggests owned counters and available crew only, contribution rows use actual volleys and healing', () => {
  const s = huntTrain(15, 6),
    copy = structuredClone(s)
  for (const [i, gun] of ['laser', 'burst', 'flak', 'burst', 'laser', 'laser'].entries()) {
    const a = advise(s, i)
    assert.equal(a.gun, gun)
    assert(s.lab[gun] && a.candidate)
    assert(s.copies[a.candidate.p.id])
    assert(!s.trips.some((t) => t.id === a.candidate.p.id))
  }
  assert.deepEqual(s, copy)
  const fresh = newFleet()
  assert.equal(advise(fresh, 1).gun, 'burst')
  assert(switchCar(s, 'forge', 'carrier'))
  const b = new Pursuit(s, 5, 1, () => {}, false)
  const front = b.hull.find((c) => c.shield > 0)
  b.wound(front, front.shield + 10, 'battery')
  assert(b.aid.aegis > 0)
  for (let n = 0; n < 120; n++) b.tick(1 / 60)
  assert(b.aid.medic > 0 && b.aid.forge > 0)
  const rows = dutyReport(b)
  assert.equal(rows.length, new Set(rows.map((r) => r.person)).size)
  assert(rows.some((r) => r.volleys > 0 && r.damage > 0))
  assert(rows.some((r) => r.talents > 0))
  assert(rows.every((r) => r.seconds === 2))
  for (const r of rows.filter((r) => r.support && r.car in b.aid)) assert.equal(r.repairs, b.aid[r.car])
  assert(validFleet(s))
})
test('real 0.7.3 export keeps every prior key including received freight and separate equipment pity', () => {
  const old = JSON.parse(raw('0.7.3')).run.data
  const copy = structuredClone(old)
  const s = prior('0.7.3')
  assert.equal(old.format, 6)
  assert.deepEqual(s, expanded(old))
  assert.equal(s.cars.length, 4)
  assert.equal(s.copies.filter(Boolean).length, 16)
  assert.deepEqual([s.freight.fuel, s.freight.repair, s.freight.alloy], [1, 1, 2])
  assert.deepEqual(migrateFleet(old), s)
  assert.deepEqual(old, copy)
  roundTrip(s)
  for (const edit of [
    (p) => delete p.gear.levels.cargo,
    (p) => (p.lab.gauss = 9),
    (p) => (p.engineering.mods.orbit = 0),
    (p) => p.cars.reverse(),
    (p) => (p.hunt = {}),
    (p) => (p.gear.gun.parts.saw = 0),
  ]) {
    const v = structuredClone(old)
    edit(v)
    assert(!validFleet(migrateFleet(v)))
  }
})
test('new train can earn a first component for free, cannot duplicate a result or farm engineering XP on replay', () => {
  const s = newFleet(),
    before = structuredClone(s)
  assert(!eligible(s, 1, 1))
  assert.throws(() => new Pursuit(s, 1), RangeError)
  assert(!evolve(s, 'guard', 0, 1))
  assert(!togglePart(s, 'guard', 0, 0))
  const b = new Pursuit(s)
  const r = finish(b)
  assert(r.win && r.loot.first && r.loot.cargo)
  assert(r.time > 15 && r.time < 55)
  assert.equal(r.loot.part, 0)
  assert.equal(gearTickets(s), gearTickets(before) + 1)
  assert.deepEqual(s.cars, before.cars)
  assert.deepEqual(s.gear, before.gear)
  assert.deepEqual(s.lab, before.lab)
  assert.equal(s.stage, before.stage)
  assert.equal(s.best, before.best)
  const after = structuredClone(s)
  b.finish(true)
  b.tick(12)
  assert(!b.use('pulse') && !b.target(1) && !b.setTactic(1))
  assert.deepEqual(after, s)
  const replay = finish(new Pursuit(s))
  assert(!replay.loot.first)
  assert.equal(replay.loot.part, 1)
  assert.equal(gearTickets(s), gearTickets(after))
  assert.equal(s.hunt.records[0].wins, 2)
  roundTrip(s)
})
test('individual enemy sections affect speed, chain explosions, repairs, suppression and intact cargo', () => {
  for (const section of ['drive', 'ammo', 'repair', 'command', 'battery', 'cargo']) {
    const s = newFleet()
    const b = new Pursuit(s)
    const p = b.parts.find((e) => e.section === section)
    const pace = b.pace
    assert(b.target(p.id))
    assert.equal(b.targetFor().id, p.id)
    assert(b.target(p.id))
    assert.equal(b.focus, -1)
    b.hurt(p, 1e6, 'burst')
    assert(!b.has(section))
    if (section === 'drive') assert(b.pace < pace)
    if (section === 'ammo') assert(b.powerCars.every((p) => p.hp < p.max) && b.cargo)
    if (section === 'command') assert(b.confusion > 0)
    if (section === 'cargo') {
      assert(!b.cargo)
      const r = finish(b)
      assert(r.win && !r.loot.cargo && r.loot.part === null)
      assert.equal(freeParts(s, 0), 0)
    }
  }
  const s = newFleet(),
    old = structuredClone(s)
  const raid = new Pursuit(s)
  raid.incoming(raid.parts[0])
  assert(!raid.cargo)
  assert.deepEqual(s, old, 'only this encounter’s crate is at risk')
})
test('disabling a carriage removes its gun and equipment until repair. A failed battle resets no permanent state', () => {
  const s = newFleet(),
    before = structuredClone(s),
    b = new Pursuit(s)
  b.wound(b.hull[1], 1e5, b.parts[0])
  assert(b.disabled.has('guard'))
  assert(!b.kit.turrets.some((t) => t.car === 'guard'))
  assert.equal(b.kit.values.guard, 0)
  assert(b.selectRepair(1) && b.use('repair'))
  assert(b.hull[1].hp > 0 && !b.disabled.size && !b.use('repair'))
  assert(b.kit.turrets.some((t) => t.car === 'guard'))
  b.wound(b.hull[0], 1e5, b.parts[0])
  assert(!finish(b).win)
  assert.deepEqual(s, before)
  const retry = new Pursuit(s)
  assert(retry.hull.every((c) => c.hp === c.max))
  assert.equal(retry.cool.repair, 0)
})
test('six named trains, recommended veteran threat, independent special attacks, 3 phases and 99 threat levels', () => {
  const s = prior()
  for (let i = 0; i < rivals.length; i++) {
    const lv = recommendedThreat(s, i)
    assert(lv > 1 && lv <= threatLimit(s, i))
    const events = new Set(),
      before = gearTickets(s)
    const b = new Pursuit(s, i, lv, (k) => events.add(k))
    const r = finish(b)
    assert(r.win, rivals[i].name)
    assert(r.time >= 7)
    assert.equal(gearTickets(s), before + 1)
    assert.deepEqual(s.hunt.records[i].cleared, [lv])
    assert.equal(s.hunt.records[i].level, lv)
    if (i === 1) assert(events.has('breach'))
    if (i === 2) assert(events.has('launch'))
    if (i === 5) assert.equal(b.phase, 3)
    const easy = finish(new Pursuit(s, i))
    assert(easy.loot.first && easy.win)
    assert.equal(s.hunt.records[i].level, lv)
    assert.equal(gearTickets(s), before + 2)
    roundTrip(s)
  }
  assert.equal(beaten(s), 6)
  const b = new Pursuit(s, 5, 1, () => {}, false)
  const part = (k) => b.parts.find((e) => e.section === k)
  const original = b.barrier,
    hull = b.enemyHp
  b.hurt(part('battery'), 50, 'burst')
  assert(b.barrier < original && b.enemyHp === hull)
  b.incoming(part('frost'))
  b.receiveFire(0.27)
  assert(!b.hull.some((c) => c.freeze))
  b.receiveFire(0.02)
  assert(b.hull.some((c) => c.freeze))
  part('railgun').mark = true
  assert(b.use('pulse') && !b.hull.some((c) => c.freeze))
  assert.equal(b.interrupts, 1)
  assert(!part('railgun').mark)
  b.incoming(part('hangar'))
  b.incoming(part('hangar'))
  assert(b.enemies.some((e) => e.section === 'bug') && b.enemies.some((e) => e.section === 'drone'))
  assert(!eligible(s, 5, 100))
  s.coins = 1e9
  assert(upgrade(s, 'engine', 33))
  assert(eligible(s, 5, 99))
})
test('rearrangement moves whole cars, preserves physical slots and is reversible across partial blueprints', () => {
  const s = prior('0.7.3')
  assert(advanceCar(s, 'engine'))
  assert(upgradeSlot(s, 'guard', 0))
  const old = structuredClone(s.cars)
  assert(keepPlan(s, 0))
  assert(!reorder(s, 'engine', 'guard') && !reorder(s, 'guard', 'engine'))
  assert(reorder(s, 'cargo', 'guard'))
  assert.deepEqual(s.cars[1], old[2])
  assert.equal(slotLevel(s, 'guard', 0), 3)
  assert(keepPlan(s, 1))
  roundTrip(s)
  assert.deepEqual(previewPlan(s, 0).cars, old)
  assert(applyPlan(s, 0))
  assert.deepEqual(s.cars, old)
  s.wins = 600
  assert(unlock(s, 'car', 'aegis'))
  assert(reorder(s, 'aegis', 'guard'))
  assert.deepEqual(stats(s).cover, ['engine', 'aegis', 'guard'])
  assert(applyPlan(s, 1))
  assert.deepEqual(
    s.cars.map((c) => c.id),
    ['engine', 'cargo', 'guard', 'forge', 'aegis'],
  )
  assert(applyPlan(s, -1))
  assert.deepEqual(stats(s).cover, ['engine', 'aegis', 'guard'])
  roundTrip(s)
})
test('same gun in separate sockets: three live evolution tiers and four detachable nonduplicating parts', () => {
  const s = career(4),
    id = 'guard'
  assert(unlockedTier(s, 'burst') <= 2)
  for (const i of [4, 5]) finish(new Pursuit(s, i))
  for (let j = 0; j < 2; j++) if (s.cars[1].mounts[j].gun !== 'burst') assert(install(s, id, j, 'burst'))
  assert(evolve(s, id, 0, 1))
  assert(evolve(s, id, 1, 2))
  assert.equal(routeName('burst', 1, 3), '无限弹链')
  assert.equal(routeName('burst', 2, 3), '装甲粉碎者')
  for (const gun of gunIds) for (let j = 1; j <= 3; j++) assert(routeName(gun, j, 3))
  const kit = stats(s)
  const [a, b] = kit.turrets
  assert(a.rpm > b.rpm && a.pierce < b.pierce)
  assert.equal(a.tier, 3)
  assert(togglePart(s, id, 0, 2))
  assert(!togglePart(s, id, 1, 2))
  assert.equal(freeParts(s, 2), 0)
  assert(!togglePart(s, id, 0, 0))
  assert(togglePart(s, id, 0, 2))
  assert.equal(freeParts(s, 2), 1)
  s.coins = 1e8
  assert(upgradeSlot(s, id, 1, 9))
  for (const i of [0, 1, 2, 3]) assert(togglePart(s, id, 1, i))
  assert.equal(rigAt(s, id, 1).parts, 15)
  assert(storyKit(s).turrets[1].pierce > b.pierce)
  assert(new Expedition(s).kit.turrets[1].hit > b.hit)
  assert(evolve(s, id, 1, 3))
  assert(install(s, id, 1, null))
  assert(togglePart(s, id, 1, 3))
  roundTrip(s)
})
test('all additional carriages have equipment effects. Unowned weapons are not granted by support vehicles', () => {
  const s = newFleet()
  s.wins = 9000
  for (const id of carIds.slice(7)) assert(unlock(s, 'car', id))
  const k = stats(s)
  assert(k.turrets.some((t) => t.aux && t.gun === 'barrage'))
  assert(k.turrets.some((t) => t.aux && t.gun === 'swarm'))
  assert(!s.lab.barrage && !s.lab.swarm)
  assert(switchCar(s, 'hauler', 'aegis'))
  assert(stats(s).prize > 1 && stats(s).perMin > stats(newFleet()).perMin)
  assert(k.regen > 0 && k.armorField > 0 && k.power > stats(newFleet()).power)
  assert(switchCar(s, 'biolab', 'medic') && switchCar(s, 'radar', 'reactor'))
  assert(stats(s).values.biolab && stats(s).values.radar)
  s.coins = 1e9
  for (const c of s.cars) assert(advanceCar(s, c.id, 9))
  roundTrip(s)
  assert(finish(new Pursuit(s)).win)
})
test('unknown parts, duplicate salvage, impossible records and injected extra fields fail closed', () => {
  const good = career(1)
  for (const change of [
    (h) => h.records[0].recovered++,
    (h) => (h.records[1].cleared = [99]),
    (h) => (h.records[0].time = 0),
    (h) => (h.records[0].wins = 0),
    (h) => (h.records[0].cleared = [1, 1]),
    (h) => (h.tactic = 3),
    (h) => (h.rigs.foo = { parts: 1, route: 1 }),
    (h) => (h.rigs['guard-1'] = { parts: 16, route: 1 }),
    (h) => (h.rigs['guard-1'] = { parts: 1, route: 8 }),
    (h) => (h.rigs['cargo-0'] = { parts: 0, route: 0 }),
    (h) => (h.records[0].code = 'pending'),
    (h) => (h.rigs = { 'cargo-0': { parts: 1, route: 0 }, 'guard-1': { parts: 1, route: 0 } }),
  ]) {
    const s = structuredClone(good)
    change(s.hunt)
    assert(!validFleet(s), String(change))
  }
})
test('the 8-car train finishes a three-phase Ark duel and the magazine cannot pay twice', () => {
  const s = huntTrain(15, 5)
  const k = stats(s)
  assert.equal(k.turrets.length, 14)
  assert.equal(new Set(k.turrets.map((t) => t.gun)).size, 7)
  const b = new Pursuit(s, 5, recommendedThreat(s, 5))
  const r = finish(b)
  assert.equal(b.phase, 3)
  assert(r.win && b.interrupts > 0)
  assert(r.time > 20)
  const before = structuredClone(s)
  b.finish(true)
  b.tick(1)
  assert.deepEqual(s, before)
  roundTrip(s)
})
test('hostile shells can be shielded during flight. A disabled support car does not change allocated HP', () => {
  const b = new Pursuit(newFleet(), 0, 1, () => {}, false)
  const hp = b.maxHp
  const battery = b.parts.find((e) => e.section === 'battery')
  b.incoming(battery)
  assert.equal(b.hp, hp)
  b.receiveFire(0.1)
  assert.equal(b.hp, hp)
  assert(b.use('brace'))
  b.receiveFire(0.02)
  assert(b.hp < hp && b.hp > hp - b.rating.shell * 0.23)
  b.wound(b.hull[1], 1e6, battery)
  assert.equal(b.snapshot().max, hp)
  assert(b.hp < hp)
  assert(b.selectRepair(2))
  b.help()
  assert(!b.hull[1].disabled)
})
