import test from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, stats } from '../src/fleetState.js'
import { recordOf } from '../src/companions.js'
import { createCar } from '../src/fleetGear.js'
import { activate } from '../src/fleetTalents.js'
import { advanceMain } from '../src/mainCannon.js'
import { landShots } from '../src/ballistics.js'
import { spawnPacks } from '../src/tide/raid.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { triggerTactics } from '../src/infinity/tactics.js'
import { emptyRun, perks } from '../src/infinity/catalog.js'
import { routes } from '../src/infinity/routes.js'
import { fusions, fusionLevels, emptyDamage, mergeDamage, validDamage } from '../src/infinity/fusion.js'
import { readyAt, trained, startedAt } from './infinity-fixture.mjs'

const near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' vs ' + b)
const total = (dict) => Object.values(dict).reduce((a, b) => a + b, 0)
function start(p = {}, route = '', mods, s = newFleet(startedAt), wave = 4) {
  const r = emptyRun(4420)
  r.cleared = wave - 1
  r.picks = perks.map(({ id }) => p[id] || 0)
  if (route) Object.assign(r.fate, { route, at: 3, boss: routes[route].boss })
  if (mods) r.fate.mods = mods
  const events = []
  const b = new InfinityBattle(simulation(s), r, (key, data) => events.push({ key, data }))
  b.open()
  return { b, events }
}

// Keep real enemy status, burn and movement records, and standardise HP,
// spacing and armour so each test can isolate the relevant mechanic.
function targets(b, count) {
  b.time = 3
  spawnPacks(b, count)
  assert.equal(b.enemies.length, count)
  for (const e of b.enemies)
    Object.assign(e, {
      kind: 'infected',
      underground: false,
      traits: [],
      x: 0,
      y: 1,
      z: 6,
      side: 1,
      goal: 0,
      hp: 50000,
      max: 50000,
      wait: 0.2,
    })
  b.tide.guard = 0
  return b.enemies
}

test('fusion requires both components and advances with the lower level', () => {
  const p = {}
  for (const {
    id,
    pair: [a, b],
  } of fusions) {
    p[a] = 3
    assert.equal(fusionLevels(p)[id], 0)
    for (let n = 1; n <= 3; n++) {
      p[b] = n
      assert.equal(fusionLevels(p)[id], n)
    }
  }
  assert.deepEqual(start(p).b.fusions, { prison: 3, star: 3, bastion: 3, slayer: 3 })
})

for (const ice of [true, false]) {
  const key = ice ? 'infPrison' : 'infStar'
  test(key + ' pulses three times at the original impact, rechecking every target', () => {
    const { b, events } = start(ice ? { frost: 2, arc: 1 } : { meteor: 2, ignition: 1 })
    const [move, stay, arrive] = targets(b, 3)
    b.arcAt = Infinity
    arrive.x = 40
    triggerTactics(b)
    assert.equal(b.fields.length, 1)
    assert.equal(arrive.hp, arrive.max)
    assert(stay.hp < stay.max)
    const initial = move.hp
    move.x = 40
    arrive.x = 0
    for (const phase of ['junction', 'switching', 'incident', 'pause']) {
      b.infinitePhase = phase
      b.tick(5)
      assert.equal(b.time, 3)
      assert(!b.use('pulse'))
      assert(!b.use('horn'))
      assert(!b.canHorn)
      assert(!b.target(arrive.id))
      assert.equal(b.fields[0].left, 3)
    }
    b.infinitePhase = 'battle'
    for (let i = 0; i < 3; i++) {
      const before = arrive.hp
      b.time = b.fields[0].at
      triggerTactics(b)
      assert.equal(move.hp, initial)
      assert(arrive.hp < before)
      if (i === 0 && ice) near(initial - stay.hp, (before - arrive.hp) * 2)
      assert(ice ? arrive.slow > 0 : arrive.embers.length > 0)
    }
    assert.deepEqual(
      events.filter((e) => e.key === key).map((e) => e.data.pulse),
      [0, 1, 2],
    )
    assert.equal(b.fields.length, 0)
  })
}

test('the fort repairs, replenishes the shield, and counters once when it shatters', () => {
  const { b, events } = start({ aegis: 2, scrap: 1 })
  const [e, victim] = targets(b, 2)
  near(b.shield, b.kit.hp * 0.24)
  b.tide.kills = 19
  b.hp -= 60
  b.hurt(victim, 1e9, 'arc')
  near(b.shield, b.kit.hp * 0.26)
  near(b.hp, b.kit.hp * 1.02 - 60)
  b.suffer(e, b.shield)
  assert(e.hp < e.max && e.wait > 0.9)
  const hit = e.hp
  b.suffer(e, 1)
  assert.equal(e.hp, hit)
  assert.equal(events.filter(({ key, data }) => key === 'infBastion' && data.broken).length, 1)
})

test('the second beam acquires an elite and pierces only the targeted lane', () => {
  const { b, events } = start({ breach: 1, hunt: 1 })
  const [off, bystander, elite] = targets(b, 3)
  off.x = -9
  elite.traits = ['regen']
  bystander.x = elite.x = b.s.cars.length * 2.325 - 1.865
  bystander.z = 3
  assert(b.use('pulse'))
  advanceMain(b, b.mainRound.impact)
  const left = off.hp,
    middle = bystander.hp,
    main = elite.hp
  b.time = b.slayerAt
  triggerTactics(b)
  assert.equal(off.hp, left)
  assert(bystander.hp < middle && bystander.exposed > 0)
  assert(main - elite.hp > middle - bystander.hp)
  assert.equal(events.filter((e) => e.key === 'infSlayer').length, 1)
  near(b.damage.guns['engine-main-0'], b.dealt)
  near(b.damage.crew[b.s.cars[0].work], b.dealt)
})

test('route damage types, short circuit and temporary modifications stay local to this fight', () => {
  for (const [route, kind] of [
    ['lava', 'ember'],
    ['ice', 'frost'],
    ['storm', 'arc'],
  ]) {
    const { b } = start({}, route)
    const [e] = targets(b, 1)
    near(b.hurt(e, 100, kind), 135)
    near(b.hurt(e, 100, 'burst'), 100)
  }
  const s = newFleet(startedAt)
  const k = stats(s)
  const { b, events } = start({}, 'storm', { coil: 3, drive: 2, armor: 1 }, s)
  near(b.drive.charge, 16)
  const [leader, close, distant, boss] = targets(b, 4)
  leader.traits = ['regen']
  distant.x = 8
  boss.tide = false
  boss.eclipse = true
  b.hurt(leader, 1e6, 'burst')
  assert.equal(close.slow, 0.8)
  assert.equal(distant.slow, 0)
  assert.equal(boss.slow, 0)
  assert(events.some((e) => e.key === 'infShort'))
  near(b.kit.turrets[0].hit, k.turrets[0].hit * 1.36)
  near(b.kit.turrets[0].cd, k.turrets[0].cd / 1.2)
  b.suffer(close, 115)
  near(b.hp, k.hp - 100)
  assert.deepEqual(stats(s), k)
  const abyss = start({}, 'abyss').b.tide
  near(abyss.force, b.tide.force * 1.15)
  near(abyss.pressure, b.tide.pressure * 1.15)
})

test('damage attribution follows the original shot, including status damage, support and overkill', () => {
  const s = newFleet(startedAt)
  s.cars.push(createCar('sprayer', 2, 3, 'ember'))
  s.lab.ember = 1
  s.home.lead = 2
  s.home.crew[2] = { ...recordOf(s, 2), story: 1 }
  const { b } = start({ ignition: 1 }, '', undefined, s)
  const [e] = targets(b, 1)
  const t = b.kit.turrets[1]
  b.fire(t, e, b.cannons.get(t.key))
  assert.equal(b.damage.total, 0)
  landShots(b, 0.5)
  const direct = b.damage.total
  b.move(e, 0.25)
  assert(b.damage.total > direct && e.burn > 0 && e.embers.length)
  near(b.damage.guns['sprayer-0-ember'], b.dealt)
  near(b.damage.crew[3], b.dealt)
  activate(b, { ...t, talents: [30] }, e)
  b.move(e, 0.25)
  assert(b.damage.crew[30] > 0)
  b.time = 7
  assert(b.use('support'))
  near(b.damage.crew[2], b.damage.other)
  assert(b.damage.crew[2] > 0)
  const before = b.damage.total,
    hp = e.hp
  b.hurt(e, 1e9, 'arc')
  near(b.damage.total - before, hp)
  assert.equal(b.hurt(e, 1e9, 'arc'), 0)
  near(b.damage.total, b.dealt)
  near(b.damage.total, total(b.damage.cars) + b.damage.other)
  near(total(b.damage.cars), total(b.damage.guns))
  const ledger = mergeDamage(emptyDamage(), b.damage)
  assert(validDamage(ledger))
  assert.equal(ledger.total, Math.round(b.dealt))
  assert.equal(ledger.total, total(ledger.cars) + ledger.other)
  const more = mergeDamage(ledger, b.damage)
  assert(validDamage(more))
  assert.equal(more.total, ledger.total * 2)
})

test('a checkpoint rejects corrupted rows and preserves older weapons after a refit', () => {
  const first = {
    total: 10,
    cars: { guard: 9 },
    guns: { 'guard-0-burst': 9 },
    crew: { 0: 9 },
    other: 1,
  }
  const next = {
    total: 4,
    cars: { guard: 2, silo: 2 },
    guns: { 'guard-0-saw': 2, 'silo-aux-barrage': 2 },
    crew: { 1: 2 },
    other: 0,
  }
  const saved = mergeDamage(first, next)
  assert(validDamage(saved))
  assert.deepEqual(saved.guns, { ...first.guns, ...next.guns })
  assert.deepEqual(saved.cars, { guard: 11, silo: 2 })
  assert.deepEqual(saved.crew, { 0: 9, 1: 2 })
  for (const row of [
    { other: 2 },
    { cars: { guard: 13 } },
    { guns: { 'guard-4-burst': 13 } },
    { crew: { 80: 1 } },
    { crew: { 0: 15 } },
    { total: 14.1 },
    { fake: 42 },
    { cars: [] },
    { crew: { constructor: 5 } },
    { guns: { 'guard-0-ember': 13 } },
  ])
    assert(!validDamage({ ...saved, ...row }))
})

test('a multi-thousand horde with a horn defers real enemies and caps even a delayed frame', () => {
  const s = readyAt(47, trained())
  const b = new InfinityBattle(simulation(s), s.infinity.run)
  b.open()
  const tide = b.tide
  assert(b.plan.horde && tide.total >= 3200 && tide.packets.length > 1)
  assert(b.use('horn'))
  b.time = 2
  let peak = 0
  while (!b.result && b.time < 150) {
    const n = tide.spawned
    b.tick(1 / 60)
    assert(tide.spawned - n <= 12)
    peak = Math.max(peak, b.enemies.length)
  }
  assert(b.result?.win && peak <= 160 && peak > 35)
  assert.equal(tide.spawned, tide.total)
  assert.equal(tide.kills + tide.detonated, tide.total)
  assert.equal(b.defeated, tide.kills)
  near(b.damage.total, b.dealt)
  assert(validDamage(mergeDamage(emptyDamage(), b.damage)))
})
