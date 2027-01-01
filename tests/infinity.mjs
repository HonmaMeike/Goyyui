import { bellDefaults } from '../src/bell/catalog.js'
import { resolveSignal } from '../src/infinity/signals.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { FleetSlot, migrateFleet, validFleet } from '../src/fleetSave.js'
import { newFleet } from '../src/fleetState.js'
import { archiveFleet } from './journey-fixture.mjs'
import { readyAt, trained, advance, startedAt, firstEclipse } from './infinity-fixture.mjs'
import {
  beginRun,
  choosePerk,
  checkpoint,
  recommend,
  settle,
  choices,
  wavePlan,
} from '../src/infinity/run.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { infinityDefaults, emptyRun, perks } from '../src/infinity/catalog.js'
import { activate } from '../src/fleetTalents.js'
import { triggerTactics } from '../src/infinity/tactics.js'

const fresh = () => newFleet(startedAt)
const reload = (s) => {
  assert(validFleet(s))
  const next = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  assert.deepEqual(next, s)
  return next
}
function start(s, notify) {
  const r = beginRun(s)
  const b = new InfinityBattle(simulation(s), r, notify)
  b.open()
  return b
}
function play(s, horn = false) {
  const b = start(s)
  if (horn) assert(b.use('horn'))
  advance(b)
  return b
}

test('format 16 keeps every field including a far stage, stopped pilot and existing rescue order', () => {
  const s = fresh()
  delete s.bell
  delete s.infinity
  s.format = 16
  s.tide.level = 4
  s.stage = 73000
  s.pilot.on = false
  s.auto = false
  const upgraded = migrateFleet(s)
  assert.deepEqual(upgraded, { ...s, format: 19, bell: bellDefaults(), infinity: infinityDefaults() })
  assert(!s.infinity)
  reload(upgraded)
  assert(!validFleet(migrateFleet({ ...s, infinity: null })))
  assert(!validFleet(migrateFleet({ ...s, accidental: 1 })))
})

test('512 seeded drafts are deterministic, unique, uncapped and never suggest a maxed card', () => {
  const seeds = new Set()
  for (let n = 1; n <= 512; n++) {
    const s = { infinity: infinityDefaults(), network: { seed: n } }
    const first = beginRun(s)
    seeds.add(first.seed)
    let prior = wavePlan(first)
    for (let w = 1; w <= 52; w++) {
      s.infinity.run.cleared = w
      s.infinity.run.draft = true
      s.infinity.run.fate.front = prior.index
      resolveSignal(s)
      const r = s.infinity.run
      const options = choices(r)
      assert.equal(new Set(options).size, 3)
      assert.deepEqual(choices({ ...r }), options)
      for (const i of options) assert(r.picks[i] < perks[i].max)
      assert(options.includes(recommend(r)))
      assert.equal(choosePerk(s, -1), false)
      assert(choosePerk(s, options[n % 3]))
      assert.equal(choosePerk(s, options[0]), false)
      const plan = wavePlan(s.infinity.run)
      assert.notEqual(plan.breed, prior.breed)
      assert.equal(plan.gate, (w + 1) % 5 === 0)
      assert(plan.count + plan.burst + Math.floor(plan.count * 0.1) <= (plan.horde ? 6696 : 2261))
      prior = plan
    }
  }
  assert.equal(seeds.size, 512)
})

test('one horn produces real extra targets. Restarting mid-wave or restoring a draft cannot pay twice', () => {
  const s = fresh()
  s.tide.level = 3
  s.tide.repeat = true
  const orig = structuredClone(s)
  const trace = []
  const b = start(s, (k) => trace.push(k))
  assert(b.use('horn'))
  assert(!b.use('horn'))
  advance(b, (x) => x.time > 4)
  assert(b.tide.spawned > 0)
  assert(!checkpoint(s, b))
  assert(!settle(s, b))
  assert(!settle(s))
  assert.deepEqual({ ...s, infinity: orig.infinity }, orig)
  const other = reload(s)
  const retry = play(other, true)
  advance(b)
  assert.deepEqual(b.result, retry.result)
  assert.equal(b.tide.kills + b.tide.detonated, b.tide.total)
  assert.equal(trace.filter((k) => k === 'kill').length, b.tide.kills)
  for (const k of ['infWave', 'tideHorn', 'pulse', 'fire', 'salvoHit']) assert(trace.includes(k), k)
  assert(checkpoint(s, b))
  assert(!checkpoint(s, b))
  assert(!checkpoint(s, retry))
  assert.deepEqual(s.infinity.run.loose, 52)
  assert.deepEqual({ ...s, infinity: orig.infinity }, orig)
  const saved = reload(s)
  const receipt = settle(saved)
  assert(receipt.kills >= 100)
  assert.equal(receipt.first, 1)
  assert.equal(receipt.stars, 10)
  assert.equal(receipt.coins, 52)
  assert.equal(receipt.alloy, 1)
  assert.equal(saved.coins, orig.coins + 52)
  assert.equal(saved.stars, orig.stars + 10)
  assert.equal(saved.kills, orig.kills + receipt.kills)
  for (const k of [
    'tide',
    'arena',
    'pilot',
    'line',
    'network',
    'stage',
    'best',
    'wins',
    'cars',
    'auto',
    'speed',
  ])
    assert.deepEqual(saved[k], orig[k], k)
  assert(!settle(saved))
  const paid = reload(saved)
  assert(!settle(paid))
  const repeat = play(paid, true)
  assert(checkpoint(paid, repeat))
  const again = settle(paid)
  assert.equal(again.stars, 0)
  assert.equal(again.alloy, 0)
  reload(paid)
})
test('mutated checkpoints cannot change rewards, forge milestones or suppress the next choice', () => {
  const s = readyAt(2)
  const bad = [
    (r) => (r.kills = 10000),
    (r) => r.picks.fill(1),
    (r) => r.loose++,
    (r) => (r.bank = 1),
    (r) => (r.horns = 3),
    (r) => (r.hull = 0),
    (r) => (r.charge = -1),
    (r) => (r.draft = true),
    (r) => (r.extra = {}),
    (r) => r.picks.pop(),
    (r) => (r.seed = 2 ** 32),
  ]
  for (const damage of bad) {
    const copy = structuredClone(s)
    damage(copy.infinity.run)
    assert(!validFleet(copy), String(damage))
  }
  const r = reload(s)
  assert(checkpoint(r, play(r)))
  settle(r)
  const good = reload(r)
  for (const k of ['coins', 'stars', 'alloy', 'first']) {
    const bad = structuredClone(good)
    bad.infinity.last[k]++
    assert(!validFleet(bad), k)
  }
})

test('self-destructs count towards a cleared pack but never towards actual kills, streak or rewards', () => {
  const s = fresh()
  const b = start(s)
  b.assist = false
  b.kit.turrets = []
  b.shield = 1e6
  advance(b, (x) => x.tide.detonated > 0)
  assert.equal(b.tide.kills, 0)
  assert.equal(b.tide.best, 0)
  b.shield = 0
  advance(b)
  assert(!b.result.win)
  const l = settle(s, b)
  assert.deepEqual([l.coins, l.stars, l.alloy, l.kills], [0, 0, 0, 0])
  reload(s)
})
test('the first gate can be countered manually, has a vulnerable second phase and banks the earnings', () => {
  const s = firstEclipse()
  const events = []
  const b = start(s, (key) => events.push(key))
  advance(b, (x) => x.eclipse)
  const e = b.eclipse.e
  assert.equal(b.enemies.length, 0)
  assert(!b.target(e.id))
  assert(!b.use('pulse'))
  b.assist = false
  advance(b, (x) => x.eclipse.attack)
  assert.equal(b.eclipse.attack.type, 'beam')
  assert(b.target(e.id))
  assert(b.use('pulse'))
  assert(!b.use('pulse'))
  assert(b.eclipse.stun > 0 && e.exposed > 0)
  assert.equal(b.eclipse.attack, null)
  assert.equal(b.drive.interrupts, 1)
  assert(!b.use('horn'))
  b.assist = true
  advance(b, (x) => x.eclipse.phase === 2)
  assert.equal(e.z, -8)
  advance(b, (x) => x.eclipse.dead)
  assert(!b.result)
  assert(!b.target(e.id))
  advance(b)
  assert(checkpoint(s, b))
  assert(events.indexOf('eclipseAim') > events.indexOf('eclipseEnter'))
  assert(events.indexOf('eclipseStop') > events.indexOf('eclipseAim'))
  for (const key of ['eclipseEnter', 'eclipseStop', 'eclipseRage', 'eclipseDeath'])
    assert.equal(events.filter((k) => k === key).length, 1, key)
  const secured = s.infinity.run.bank
  assert(secured > 0)
  assert.equal(s.infinity.run.loose, 0)
  assert(choosePerk(s, recommend(s.infinity.run)))
  assert(checkpoint(s, play(s, true)))
  const loose = s.infinity.run.loose
  resolveSignal(s)
  assert(choosePerk(s, recommend(s.infinity.run)))
  const lost = start(s)
  lost.assist = false
  lost.kit.turrets = []
  advance(lost)
  const l = settle(s, lost)
  assert(l.lost)
  assert.equal(l.coins, secured + Math.floor(loose / 2))
  assert(!settle(s, lost))
  reload(s)
})
test('all three signals damage the unguarded convoy. Crew effects never move the core or downgrade a stronger shield', () => {
  const s = firstEclipse()
  const b = start(s)
  advance(b, (x) => x.eclipse)
  b.assist = false
  b.kit.turrets = []
  b.shield = 1000
  const e = b.eclipse.e
  const before = b.shield
  advance(b, (x) => x.eclipse.attack)
  activate(b, { talents: [67] }, e)
  assert.equal(b.shield, before)
  activate(b, { talents: [29] }, e)
  assert.equal(e.z, -8)
  assert.equal(b.eclipse.attack, null)
  b.eclipse.turn = 0
  for (const type of ['beam', 'mines', 'nova']) {
    advance(b, (x) => x.eclipse.attack)
    assert.equal(b.eclipse.attack.type, type)
    const shield = b.shield
    advance(b, (x) => !x.eclipse.attack)
    assert(b.shield < shield)
    assert(!b.result)
  }
})

test('tactics trigger their visible effects on real targets, without replacing turret upgrades', () => {
  const s = fresh()
  const run = emptyRun(546)
  run.picks.fill(3)
  const events = []
  const b = new InfinityBattle(simulation(s), run, (k) => events.push(k))
  b.open()
  b.assist = false
  advance(b, (x) => x.time > 6)
  for (const k of ['infWave', 'infArc', 'infFrost', 'infMeteor', 'infAegis', 'infBoost'])
    assert(events.includes(k), k)
  assert(b.kit.pulseCd < 7)
  assert(b.drive.charge > 0)
  const before = b.dealt
  b.meteorAt = b.time
  triggerTactics(b)
  assert(b.dealt >= before)
  assert.deepEqual(s, fresh())
})
test('real veteran train crosses 10,000 once, continues through wave 26, and settles all six milestones', () => {
  const s = trained()
  let peak = 0,
    events = 0
  const original = s.kills
  for (let i = 1; i <= 26; i++) {
    const b = start(s, (k) => {
      if (k === 'infTen') events++
    })
    for (let j = 0; j < 60 * 180 && !b.result; j++) {
      b.tick(1 / 60)
      peak = Math.max(peak, b.enemies.length)
    }
    assert(b.result?.win)
    assert.equal(b.defeated, b.tide.kills)
    assert.equal(b.tide.spawned, b.tide.total)
    assert.equal(b.tide.kills + b.tide.detonated, b.tide.total + Number(i % 5 === 0))
    assert(checkpoint(s, b))
    reload(s)
    if (i !== 26) {
      resolveSignal(s)
      assert(choosePerk(s, recommend(s.infinity.run)))
    }
  }
  assert(peak > 20 && peak <= 220)
  assert.equal(events, 1)
  assert.equal(s.kills, original)
  const l = settle(s)
  assert(l.kills > 10000)
  assert.equal(l.first, 6)
  assert.equal(l.stars, 340)
  const { wins, saved } = l.fate
  assert.equal(l.alloy, 31 + wins.decay + 2 * wins.whale + 3 * wins.night + saved)
  assert.equal(s.kills, original + l.kills)
  assert.equal(s.infinity.bestWave, 26)
  reload(s)
})
