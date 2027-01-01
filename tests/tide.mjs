import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newFleet, capacity, clearStage } from '../src/fleetState.js'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import { Expedition } from '../src/fleetBattle.js'
import { beginLine } from '../src/line.js'
import { crossing } from '../src/lineBattle.js'
import { selectGiant } from '../src/cataclysm/records.js'
import { afterBattle, assist, catchUp, rehearsal } from '../src/fleetPilot.js'
import { dutyInterval } from '../src/fleetOrders.js'
import { settleTide } from '../src/tide/rewards.js'
import { aimPart, breakThrough, stepBreaker } from '../src/tide/breakerBattle.js'
import { threats, breeds, mutations, hornRates, tideDefaults, unlocked } from '../src/tide/catalog.js'
import { stepTide, tideHit, moveSwarm, tideKill } from '../src/tide/raid.js'
import { archiveFleet } from './journey-fixture.mjs'

const dt = 1 / 60
const fresh = (seed = 1008800224) => newFleet(seed)
const restored = (s) => {
  assert(validFleet(s))
  const copy = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  assert.deepEqual(copy, s)
  return copy
}
const veteran = () => {
  const raw = readFileSync(new URL('./fixtures/rail-fleet-1.3.0.json', import.meta.url), 'utf8')
  const s = new FleetSlot(null).parse(raw).value.run.data
  assert.equal(s.cars.length, 8)
  return s
}
function launch(s = fresh(), level = 1, limit = 0, notify) {
  assert(unlocked(s, level))
  Object.assign(s.tide, { level, limit })
  beginLine(s)
  const b = new Expedition(s, notify)
  assert(b.tide)
  return b
}
function run(b, until = () => b.result, observe = () => {}) {
  for (let frame = 0; frame < 60 * 330 && !b.result && !until(); frame++) {
    if (b.waiting) b.choose(0)
    if (b.ride?.incoming) crossing(b, 1, true)
    if (b.s.pilot.on) assist(b)
    b.tick(dt)
    observe(b)
  }
  assert(until(), 'blocked at ' + b.time + 's, win ' + b.result?.win)
  return b
}

test('1.5 saves add empty rescue and infinity records. Ordinary travel and tracked giants stay independent', () => {
  const s = fresh()
  const old = { ...s, format: 14 }
  delete old.bell
  delete old.infinity
  delete old.tide
  const before = structuredClone(old)
  assert.deepEqual(migrateFleet(old), s)
  assert.deepEqual(old, before)
  assert.deepEqual(s.tide, tideDefaults())
  for (const level of [1, 2, 3, 4, 5]) {
    assert(unlocked(s, level))
    restored({ ...s, tide: { ...s.tide, level } })
  }
  for (const lvl of [-1, 0, 1.1, 6, '5', NaN]) assert(!unlocked(s, lvl))
  for (const patch of [
    { level: 6 },
    { level: '5' },
    { level: 1.1 },
    { limit: 4 },
    { limit: -1 },
    { repeat: 1 },
    { best: 1 },
    { clears: [1, 0, 0, 0, 0] },
    { parts: 1 },
    { last: {} },
    { junk: 0 },
  ])
    assert(!validFleet({ ...s, tide: { ...s.tide, ...patch } }))
  beginLine(s)
  assert.equal(new Expedition(s).tide, null)
  s.tide.level = 1
  assert(selectGiant(s, 0))
  assert.equal(s.tide.level, 0)
  assert.equal(new Expedition(s).tide, null)
  s.tide.level = 1
  assert(!validFleet(s))
  assert(selectGiant(s, -1))
  assert(new Expedition(s).tide)
  restored(s)
})

test('starter defeats preserve patrol progression and pay nothing, live and offline', () => {
  for (const level of [2, 3, 4, 5]) {
    for (const offline of [false, true]) {
      const s = fresh()
      clearStage(s)
      s.pilot.on = true
      s.tide.repeat = true
      const b = launch(s, level)
      const before = restored(s)
      if (offline) {
        const { report } = catchUp(s, s.lastAt + dutyInterval)
        assert.equal(report.losses, 1)
        assert.equal(report.wins, 0)
      } else {
        run(b)
        afterBattle(b, true)
      }
      assert.equal(s.tide.level, 0)
      assert.equal(s.tide.last.level, level)
      assert.equal(s.tide.last.win, false)
      assert.equal(s.tide.last.coins + s.tide.last.alloy + s.tide.last.stars, 0)
      assert.deepEqual(s.tide.clears, before.tide.clears)
      for (const k of ['stage', 'best', 'auto', 'wins', 'coins', 'stars', 'cars', 'gear', 'home', 'freight'])
        assert.deepEqual(s[k], before[k], k)
      assert.deepEqual(s.network.plan.path, before.network.plan.path)
      assert.equal(s.network.plan.index, before.network.plan.index)
      assert.equal(s.network.legs, 0)
      assert.equal(s.pilot.retryIn, 0)
      assert(s.pilot.loss)
      restored(s)
      assert.equal(new Expedition(s).tide, null)
    }
  }
})

test('skipping to V grants only its own first clear, leaving lower ranks available', () => {
  const s = veteran()
  s.line.auto = true
  s.pilot.on = false
  for (const level of [5, 5, 1]) {
    const b = run(launch(s, level))
    assert(b.result.win)
    afterBattle(b, false)
    const first = s.tide.clears[level - 1] === 1
    assert.equal(s.tide.last.stars, first ? 30 * level : 0)
    assert.equal(s.tide.last.alloy, first ? 2 * level : 1)
    restored(s)
  }
  assert.deepEqual(s.tide.clears, [1, 0, 0, 0, 2])
})

test('the largest base prize keeps a three-horn V receipt saveable', () => {
  const s = fresh()
  clearStage(s)
  s.kills = 1
  const result = { level: 5, horns: 3, kills: 1, best: 1, elite: 0, parts: 0 }
  const reward = settleTide(s, result, true, Number.MAX_SAFE_INTEGER)
  assert.equal(reward.coins, Number.MAX_SAFE_INTEGER)
  assert.equal(s.coins, Number.MAX_SAFE_INTEGER)
  restored(s)
})

test('horn cooldown, extra monsters, three reward rates, encounter cut-off and replay-safe settlement', () => {
  for (let limit = 0; limit <= 3; limit++) {
    const b = launch()
    assert(!b.use('horn'))
    for (let n = 1; n <= limit; n++) {
      run(b, () => b.time >= 3.25 + (n - 1) * 16)
      assert(b.use('horn'))
      assert(!b.use('horn'))
      assert.equal(b.tide.horns, n)
      assert.equal(b.tide.total, 1 + threats[0].count + b.tide.extra + threats[0].burst * n)
    }
    run(b, () => b.time >= b.tide.cutoff)
    assert(!b.use('horn'))
    run(b)
    const { s, result: r } = b
    assert(r.win)
    assert.equal(r.tide.horns, limit)
    assert.equal(r.tide.coins, Math.floor((r.reward.coins * (threats[0].coins + hornRates[limit])) / 100))
    assert.equal(r.tide.stars, 30)
    assert.equal(r.tide.alloy, 2)
    assert.deepEqual(r.tide, s.tide.last)
    assert.equal(s.tide.level, 0)
    assert.equal(s.network.legs, 1)
    assert.equal(s.tide.clears[0], 1)
    assert(unlocked(s, 2))
    assert.equal(b.tide.spawned, b.tide.total)
    assert.equal(r.tide.kills, b.defeated)
    const prize = restored(s)
    b.finish(true)
    b.finish(false)
    b.tick(0.1)
    assert(!b.use('horn'))
    assert.deepEqual(s, prize)
    assert(!validFleet({ ...s, tide: { ...s.tide, last: { ...r.tide, stars: 99 } } }))
  }
})

test('all five threats on the same 8-unit train preserve the route, hitboxes, elite combinations and first clears', () => {
  let s = veteran()
  s.line.auto = true
  s.pilot.on = false
  const start = s.network.legs,
    kinds = new Set(),
    mods = new Set(),
    phases = [],
    salvos = new Set()
  for (const lvl of [1, 2, 3, 4, 5]) {
    const b = launch(s, lvl, 3, (key, data) => {
      if (key === 'breakerWind') salvos.add(data.type)
      if (key === 'breakerPhase') phases.push(data.phase)
    })
    let peak = 0,
      last = 0,
      progress = 0
    run(
      b,
      () => b.result,
      () => {
        assert(b.voyage.progress >= progress && b.voyage.progress <= 1)
        progress = b.voyage.progress
        if (!b.tide.boss) assert(progress <= 0.9)
        peak = Math.max(peak, b.enemies.length)
        if (b.tide.spawned === last) return
        last = b.tide.spawned
        for (const e of b.enemies)
          if (e.tide) {
            kinds.add(e.kind)
            assert(Number.isFinite(e.hp + e.x + e.y + e.z))
            if (e.traits.length) {
              assert.equal(new Set(e.traits).size, lvl >= 5 ? 3 : lvl >= 3 ? 2 : 1)
              for (const mod of e.traits) mods.add(mod)
            }
          }
      },
    )
    assert(b.result.win, 'threat ' + lvl)
    assert.equal(b.tide.horns, 3)
    assert.equal(b.tide.spawned, b.tide.total)
    assert.equal(b.tide.spawned, threats[lvl - 1].count + threats[lvl - 1].burst * 3 + b.tide.extra + 1)
    assert.equal(b.tide.kills + b.tide.detonated, b.wave.length + b.tide.total)
    assert.equal(b.voyage.progress, 1)
    assert.equal(b.tide.boss.e.hp, 0)
    assert(b.tide.boss.dead)
    assert(b.tide.boss.fall >= 2.4)
    assert.equal(s.tide.last.stars, lvl * 30)
    assert.equal(s.network.legs, start + lvl)
    assert.equal(s.cars.length, 8)
    assert(s.tide.last.elite > 0)
    if (lvl === 5) {
      assert(peak >= 160)
      assert(b.tide.kills > 4000)
      assert(b.tide.best <= b.tide.kills)
    }
    afterBattle(b, false)
    s = restored(s)
  }
  assert.deepEqual(kinds, new Set(breeds))
  assert.deepEqual(mods, new Set(mutations))
  assert.deepEqual(phases, [2, 3, 2, 3, 2, 3, 2, 3, 2, 3])
  for (const type of ['missiles', 'grab', 'rail']) assert(salvos.has(type))
  assert.deepEqual(s.tide.clears, [1, 1, 1, 1, 1])
  assert.equal(s.tide.parts, 31)
  const replay = run(launch(s, 3))
  assert(replay.result.win)
  assert.equal(s.tide.last.stars, 0)
  assert.equal(s.tide.last.alloy, 1)
  assert.equal(s.tide.clears[2], 2)
  restored(s)
})

test('a ten-species opening has actionable counters, finite reinforcements and repair cleanses', () => {
  const b = launch()
  b.time = 10
  stepTide(b, dt)
  const first = b.enemies.filter((e) => e.tide)
  assert.deepEqual(
    first.slice(0, 10).map((e) => e.kind),
    breeds,
  )
  const [infected, runner, climber, bomber, spitter, burrow, wing, iron, leech, caller] = first
  assert(tideHit(b, runner, 100, 'frost') > 100)
  assert(tideHit(b, climber, 100, 'arc') > 100)
  assert(tideHit(b, burrow, 100, 'burst') < tideHit(b, burrow, 100, 'rocket'))
  assert(tideHit(b, iron, 100, 'burst') < tideHit(b, iron, 100, 'gauss'))
  assert(wing.y > 2)
  infected.traits = ['plate']
  assert(tideHit(b, infected, 100, 'burst') < tideHit(b, infected, 100, 'rail'))
  b.tide.guard = 1
  assert(tideHit(b, infected, 100, 'rail') < 100)
  for (const foe of [spitter, leech, caller, bomber]) {
    foe.z = 1
    foe.wait = 0
    moveSwarm(b, foe, dt)
    assert(foe.wait > 0)
  }
  assert.equal(bomber.hp, 0)
  assert.equal(b.tide.detonated, 1)
  assert.equal(b.tide.kills, 0)
  assert(leech.clung)
  assert(caller.called)
  assert(b.tide.acid > 0)
  assert.equal(b.tide.extra, 2)
  infected.traits = ['split']
  tideKill(b, infected)
  assert.equal(b.tide.extra, 4)
  b.hp = b.kit.hp
  assert(b.use('repair'))
  assert(leech.hp <= 0)
  assert.equal(b.tide.acid, 0)
  b.time += 3
  stepTide(b, dt)
  assert.equal(b.tide.combo, 0)
  assert.equal(b.tide.deferred.length, 0)
})

test('destroying an attacking component interrupts the attack. A destroyed arm releases the car', () => {
  const b = launch()
  b.s.line.auto = false
  breakThrough(b)
  const g = b.tide.boss
  assert(!b.use('pulse'))
  for (let i = 0; i < 180; i++) stepBreaker(b, dt)
  assert.equal(g.attack.type, 'missiles')
  assert(aimPart(b, 0))
  assert(!aimPart(b, 5))
  b.hurt(g.e, 10000, 'rail')
  assert.equal(g.attack, null)
  assert.equal(g.parts[0].hp, 0)
  assert(!aimPart(b, 0))
  assert.equal(b.tide.parts, 1)
  g.phase = 2
  g.index = 0
  g.next = g.age
  for (let i = 0; i < 270 && !g.grab; i++) stepBreaker(b, dt)
  assert(g.grab > 0)
  assert(aimPart(b, 2))
  b.hurt(g.e, 10000, 'rail')
  assert.equal(g.grab, 0)
  assert.equal(b.tide.parts, 5)
  assert.equal(g.e.mark, false)
})

test('no early shell or ambient damage finishes the core, a last-second intentional shot still lands', () => {
  const b = launch()
  run(b, () => b.tide.boss?.phase === 3)
  b.s.line.auto = false
  run(b, () => b.tide.boss.final > 0)
  const g = b.tide.boss
  assert.equal(b.cool.pulse, 0)
  assert(!aimPart(b, 1))
  assert.equal(b.hurt(g.e, g.e.max, 'pulse'), 0)
  assert.equal(b.hurt(g.e, g.e.max, 'awaken'), 0)
  run(b, () => g.final < dt * 1.3)
  assert(b.use('pulse'))
  assert(!b.use('pulse'))
  assert(!g.dead)
  run(b)
  assert(g.dead && b.result.win)
  restored(b.s)
})

test('manual timeout cancels repeat with no premium. Autofire has a real response window', () => {
  for (const automatic of [false, true]) {
    const b = launch()
    b.s.tide.repeat = true
    run(b, () => b.tide.boss?.phase === 3)
    b.s.line.auto = automatic
    run(b, () => b.tide.boss.final > 0)
    const g = b.tide.boss
    run(b, () => g.final < 10.3)
    assert(!g.primed)
    run(b)
    afterBattle(b, false)
    const r = b.s.tide.last
    assert.equal(r.win, automatic)
    assert.equal(g.failed, !automatic)
    assert.equal(b.s.tide.level, Number(automatic))
    if (!automatic) {
      assert.equal(r.coins + r.stars + r.alloy, 0)
      assert.equal(b.s.wins, 0)
      assert.equal(b.s.network.legs, 0)
      assert(b.s.pilot.loss.count >= b.tide.total)
    }
    restored(b.s)
  }
})

test('preview is read-only. Offline duty settles the accepted order once and preserves a manual shot', () => {
  const s = fresh()
  s.pilot.on = true
  s.tide.repeat = true
  launch(s, 1, 1)
  const before = structuredClone(s)
  const trial = rehearsal(s)
  assert(trial.win)
  assert.equal(trial.tide.horns, 1)
  assert.deepEqual(s, before)
  const copy = structuredClone(s)
  const end = s.lastAt + dutyInterval * 3
  const { report } = catchUp(s, end)
  assert(report.wins > 0)
  assert.equal(s.tide.clears[0], 1)
  assert.equal(s.tide.level, 1)
  assert.equal(s.tide.last.kills, trial.kills)
  const saved = restored(s)
  assert.equal(catchUp(s, end).report, null)
  assert.deepEqual(s, saved)
  copy.pilot.pulse = false
  const oldBank = copy.bank
  assert.equal(catchUp(copy, copy.lastAt + capacity).report, null)
  assert(copy.bank > oldBank)
  assert.equal(copy.wins, before.wins)
  assert.deepEqual(copy.tide, before.tide)
  restored(copy)
})
