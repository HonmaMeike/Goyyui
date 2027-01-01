import test from 'node:test'
import assert from 'node:assert/strict'
import { Expedition, difficulty } from '../src/fleetBattle.js'
import { stats, travel } from '../src/fleetState.js'
import { beginLine } from '../src/line.js'
import { crossing, updateOrder } from '../src/lineBattle.js'
import { assist } from '../src/fleetPilot.js'
import { siegeInfo } from '../src/cataclysm/siege.js'
import { rematch } from './abyss-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'
import { damaged, gainCharge, startDrive } from '../src/cataclysm/overdrive.js'
import { tideScale } from '../src/tide/catalog.js'
import { rescueTarget, seas } from '../src/bell/catalog.js'
import { completeLeg } from '../src/bell/order.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { beginRun, checkpoint, choosePerk, recommend } from '../src/infinity/run.js'
import { resolveSignal } from '../src/infinity/signals.js'
import { arrive, stepEclipse, pursuitAt, counterWindow } from '../src/infinity/eclipse.js'
import { launch, restore, sail, starter, tickTo } from './bell-fixture.mjs'
import { outfitForDeparture } from './gear-fixture.mjs'
import { advance, trained } from './infinity-fixture.mjs'

test('patrol retains its three practice stops, then increases even after the first circuit', () => {
  for (const d of [0, 1, 2]) assert.equal(difficulty(d + 1), 1 + 0.195 * d + 0.016 * d * d)
  const easy = starter(),
    veteran = trained()
  for (const s of [easy, veteran]) {
    assert(travel(s, 17))
    s.network.plan = null
  }
  const front = (s) => new Expedition(s).enemies.map((e) => [e.kind, e.max])
  assert.deepEqual(front(easy), front(veteran))
  assert(difficulty(17) > 10)
  for (let n = 4; n < 200; n++) assert(difficulty(n) > difficulty(n - 1))
  assert(Number.isFinite(difficulty(Number.MAX_SAFE_INTEGER)))
  for (let level = 1; level <= 5; level++) {
    assert.equal(tideScale(level, 1), 1)
    assert(tideScale(level, difficulty(35)) > 1)
    assert(tideScale(level, difficulty(100000)) <= 3.25)
  }
  assert(tideScale(5, difficulty(35)) < 1.5)
})

test('the first titan rewards a depot upgrade without locking stops or charging a premium', () => {
  // Start from the same save every time. No injected equipment, experience,
  // reward from an earlier stop or retry purchase can change a later result.
  const base = starter()
  const departure = (stage, upgrade, hz) => {
    const s = structuredClone(base)
    if (upgrade) outfitForDeparture(s)
    assert.deepEqual(
      [s.stars, s.vouchers, s.tickets, s.draws],
      [base.stars, base.vouchers, base.tickets, base.draws],
    )
    s.pilot.on = true
    assert(travel(s, stage))
    beginLine(s)
    const b = new Expedition(s)
    assert.equal(b.stage, stage)
    for (let i = 0; !b.result && i < hz * (b.limit + 5); i++) {
      if (b.ride?.incoming) crossing(b, 1, true)
      assist(b)
      b.tick(1 / hz)
    }
    assert(b.result && !b.result.timeout)
    assert(validFleet(s))
    return b.result.win
  }
  for (const hz of [30, 45, 60, 90, 120]) {
    assert.equal(departure(3, false, hz), true)
    assert.equal(departure(5, false, hz), false)
    assert.equal(departure(5, true, hz), true)
    assert.equal(departure(8, true, hz), false)
  }
})

test('an area kill cannot immediately fund another awakening; charge is shared per battle, independent of frame rate', () => {
  const e = { tide: true, hp: 0, kind: 'runner' }
  const fill = (mode, frames) => {
    const b = { time: 0, kit: { dps: 100 }, s: starter(), [mode]: true, notify() {} }
    startDrive(b)
    for (let i = 0; i < 200; i++) damaged(b, e, 200)
    assert.equal(b.drive.kills, 200)
    assert.equal(b.drive.charge, 20)
    for (let frame = 1; frame <= frames; frame++) {
      b.time = frame / frames
      damaged(b, e, 200)
    }
    gainCharge(b, 18)
    damaged(b, { kind: 'queen', hp: 0 }, 200)
    assert.equal(b.drive.bosses, 1)
    return b.drive.charge
  }
  for (const n of [30, 60, 120]) {
    for (const [mode, rate] of [
      ['infinity', 10],
      ['bell', 12],
      ['ride', 14],
    ])
      assert(Math.abs(fill(mode, n) - (20 + rate + 18 + 9)) < 1e-8)
  }
})

test('same harbor seed separates the unmodified train, the opening one-tap order and a trained crew', () => {
  const { power } = seas[0]
  assert.equal(rescueTarget('watch', 1, 0.7 * power - 1, 1), 20)
  assert.equal(rescueTarget('watch', 1, power, 0.44), 20)
  assert.equal(rescueTarget('watch', 1, power, 0.6), 40)
  assert.equal(rescueTarget('watch', 1, power, 0.61), 60)
  assert.equal(rescueTarget('early', 1, power, 1), 20)
  assert.equal(rescueTarget('all', 1, 1, 0.1), 60)
  const cases = [
    [starter(), 20],
    [outfitForDeparture(starter()), 40],
    [trained(), 60],
  ]
  for (const [s, goal] of cases) {
    s.network.seed = 914
    const { cars, gear, draws, vouchers } = structuredClone(s)
    const done = restore(sail(s))
    assert.equal(done.bell.last.boarded, goal)
    assert.equal(done.bell.saved, goal)
    assert.deepEqual([done.cars, done.gear, done.draws, done.vouchers], [cars, gear, draws, vouchers])
  }
})

test('an overextended rescue can fail in combat, keep the checkpoint and take a safer order', () => {
  const s = starter()
  s.bell.policy = 'all'
  sail(s, 3)
  const before = structuredClone(s)
  const b = launch(s)
  tickTo(b, (b) => b.canHorn)
  tickTo(b, (b) => b.bell.alarm)
  assert(b.tide.pressure > seas[0].life)
  assert(!b.request())
  tickTo(b)
  assert.equal(b.hp, 0)
  assert.equal(completeLeg(s, b).win, false)
  assert.deepEqual(restore(s), before)
  // An immediate manual horn can use the previous volley and leave before
  // the next assault. There is no forced defeat below the suggested DPS.
  const retry = launch(restore(s))
  tickTo(retry, (b) => b.canHorn)
  assert(retry.request())
  tickTo(retry)
  assert(retry.result.win && retry.bell.boarded === 60)
  s.bell.policy = 'early'
  sail(s)
  assert.equal(s.bell.last.boarded, 20)
})

test('a long boss charge signals its short follow-up before firing; a precise counter buys the full opening', () => {
  const block = (age, left) => {
    const s = starter()
    const b = new InfinityBattle(simulation(s), beginRun(s))
    arrive(b)
    const g = b.eclipse
    stepEclipse(b, 1.4)
    stepEclipse(b, age - g.age)
    const rush = g.attack.rush
    stepEclipse(b, g.attack.left - left)
    assert.equal(g.attack.rush, rush)
    assert(b.use('pulse'))
    assert(!g.attack)
    return [rush, g.precise, g.stun, Math.round((g.next - g.age) * 100)]
  }
  assert.deepEqual(block(pursuitAt - 0.2, 1.2), [false, false, 2.2, 520])
  assert.deepEqual(block(pursuitAt + 0.2, 1.2), [true, false, 1.5, 185])
  assert.deepEqual(block(pursuitAt + 0.2, counterWindow - 0.03), [true, true, 2.2, 520])
})

test('automatic starter must learn tactics and fight the first guardian, but cannot idle through ten thousand', () => {
  const s = starter()
  const state = simulation(s)
  beginRun(s)
  let kills = 0
  for (let wave = 1; wave <= 20; wave++) {
    const b = new InfinityBattle(state, s.infinity.run)
    b.open()
    advance(b)
    kills += b.tide.kills
    if (!b.result.win) {
      assert(wave > 5 && wave <= 15)
      assert(kills > 1000 && kills < 10000)
      assert(validFleet(s))
      return
    }
    assert(checkpoint(s, b))
    resolveSignal(s)
    assert(choosePerk(s, recommend(s.infinity.run)))
  }
  assert.fail('fresh train should need stronger cars to reach late waves')
})

test('an under-equipped train can still enter the most severe horde and retry without losing inventory', () => {
  const s = starter()
  assert(travel(s, 1))
  s.tide.level = 5
  beginLine(s)
  const before = structuredClone(s)
  const b = new Expedition(s)
  assert.equal(b.tide.level, 5)
  assert.equal(b.kit.dps, stats(s).dps)
  while (!b.result && b.time < 40) b.tick(1 / 60)
  assert(b.defeated > 0 && !b.result.win && b.hp === 0)
  assert(validFleet(s))
  for (const k of ['cars', 'gear', 'coins', 'stars', 'draws', 'tickets', 'best', 'wins'])
    assert.deepEqual(s[k], before[k])
})
test('the 40th stop abyss can still be won with two manual awakenings and the same equipment', () => {
  const train = rematch(5, 0)
  const run = (fps, burst) => {
    const s = structuredClone(train)
    beginLine(s)
    const b = new Expedition(s)
    assert.equal(b.stage, 40)
    assert(updateOrder(b, 'abyss'))
    const actions = []
    const act = (key) => {
      assert(b.use(key), key)
      actions.push(key)
    }
    while (!b.result && b.time <= b.limit + 1) {
      b.tick(1 / fps)
      const g = siegeInfo(b)
      if (b.result || !g.active || g.intro > 0) continue
      // Use each open window once. Do not spend a pulse on escorts while
      // waiting for the next seal, or let the automatic captain intervene.
      if (burst && !g.locked && g.plates > 0 && b.drive.ultimates === 2 - g.plates && b.drive.charge >= 100)
        act('awaken')
      if (!g.locked || !g.canDrift) continue
      if (g.plates === 2 && g.wait <= 0.46) act('drift')
      if (g.plates === 1) act('pulse')
    }
    assert(b.result)
    assert.deepEqual([s.cars, s.gear], [train.cars, train.gear])
    assert(validFleet(s))
    if (!burst) {
      assert(!b.result.win && !b.result.timeout)
      assert.equal(s.tempest.depth[5], 0)
      return
    }
    assert(b.result.win)
    assert.deepEqual(actions, ['awaken', 'drift', 'awaken', 'pulse'])
    assert.equal(b.drive.dodges, 1)
    assert.equal(b.drive.interrupts, 1)
    assert.equal(s.tempest.depth[5], 1)
  }
  for (const fps of [30, 45, 60, 90, 120]) {
    run(fps, false)
    run(fps, true)
  }
})
