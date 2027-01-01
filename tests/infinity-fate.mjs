import { bellDefaults } from '../src/bell/catalog.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import { newFleet } from '../src/fleetState.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { emptyRun } from '../src/infinity/catalog.js'
import {
  beginRun,
  checkpoint,
  choices,
  choosePerk,
  recommend,
  settle,
  wavePlan,
} from '../src/infinity/run.js'
import {
  between,
  routes,
  policies,
  incidentAt,
  pairAt,
  extraAlloy,
  rescuePending,
} from '../src/infinity/routes.js'
import {
  answer,
  bestAnswer,
  bestSide,
  destinations,
  discovery,
  encounter,
  fusionCount,
  levels,
  resolveSignal,
  steer,
} from '../src/infinity/signals.js'
import { renderRailCue } from '../src/infinity/railCue.js'
import { startedAt, trained, advance } from './infinity-fixture.mjs'
import { archiveFleet } from './journey-fixture.mjs'

function restore(s) {
  assert(validFleet(s))
  const result = new FleetSlot(null).parse(archiveFleet(s))
  assert(!result.migrated)
  assert.deepEqual(result.value.run.data, s)
  return result.value.run.data
}
function fight(s) {
  const b = new InfinityBattle(simulation(s), beginRun(s))
  b.open()
  advance(b)
  assert(b.result.win, 'Wave ' + b.plan.wave)
  assert(checkpoint(s, b))
  assert(!checkpoint(s, b))
  return b
}
function proceed(s) {
  const phase = between(s.infinity.run)
  assert.equal(resolveSignal(s), phase !== 'draft')
  assert(!resolveSignal(s))
  assert(choosePerk(s, recommend(s.infinity.run, s.infinity.policy)))
}
function hold(s, target) {
  while ((s.infinity.run?.cleared || 0) < target) {
    fight(s)
    if (s.infinity.run.cleared < target) proceed(s)
  }
  return s
}
test('format 17 imports a real pending hand, previous receipt, speed and bank without re-awarding them', () => {
  const raw = readFileSync(new URL('./fixtures/rail-fleet-1.7.0.json', import.meta.url), 'utf8')
  const old = JSON.parse(raw).run.data
  const imported = new FleetSlot(null).parse(raw)
  assert.equal(imported.sourceFormat, 17)
  assert(imported.migrated)
  const s = imported.value.run.data
  const initial = restore(s)
  assert.deepEqual(s, {
    ...old,
    format: 19,
    bell: bellDefaults(),
    infinity: {
      ...old.infinity,
      policy: 'smart',
      run: { ...old.infinity.run, fate: s.infinity.run.fate },
      last: { ...old.infinity.last, fate: s.infinity.last.fate },
    },
  })
  const r = s.infinity.run
  assert.deepEqual(choices(r), [6, 11, 10])
  assert.equal(r.bank, 820)
  assert.equal(r.loose, 368)
  assert.equal(r.kills, 4736)
  assert.equal(r.fate.damage.total, 0)
  proceed(s)
  const duel = fight(s)
  assert.equal(duel.plan.boss, 'eclipse')
  assert.equal(s.infinity.run.fate.wins.eclipse, 3)
  assert.equal(s.infinity.run.fate.damage.total, Math.round(duel.damage.total))
  proceed(s)
  hold(s, 18)
  assert.equal(between(s.infinity.run), 'junction')
  const settled = restore(s)
  const l = settle(settled)
  assert.equal(settled.kills, initial.kills + l.kills)
  assert.equal(settled.coins, initial.coins + l.coins)
  assert(!settle(settled))
  assert(!settle(restore(settled)))
  for (const damage of [
    (x) => (x.infinity.run.fate = {}),
    (x) => (x.infinity.policy = 'loot'),
    (x) => (x.infinity.last.fate = null),
    (x) => (x.infinity.run.kills = 100000),
    (x) => x.infinity.run.loose++,
  ]) {
    const copy = structuredClone(old)
    damage(copy)
    assert(!validFleet(migrateFleet(copy)))
  }
})

test('512 seeds over 18 junctions each cover every biome and every incident without rerolls or double high-risk offers', () => {
  const coverage = new Set()
  for (let seed = 1; seed <= 512; seed++) {
    for (let circuit = 0; circuit < 6; circuit++) {
      const offered = [],
        events = new Set()
      for (let i = 0; i < 3; i++) {
        const n = 3 + circuit * 15 + i * 5
        const pair = pairAt(seed, n)
        assert.deepEqual(pairAt(seed, n), pair)
        assert.equal(pair.length, 2)
        assert(!pair.includes('abyss') || !pair.includes('rot'))
        offered.push(...pair)
        coverage.add(pair.join('/'))
        events.add(incidentAt(seed, n + 3))
      }
      assert.deepEqual(new Set(offered), new Set(Object.keys(routes)))
      assert.deepEqual(events, new Set(['merchant', 'arsenal', 'rescue']))
    }
  }
  assert(coverage.size >= 18)
})

test('the first hand always teaches one fusion on the next offer, for every opening pick', () => {
  for (let seed = 0; seed < 512; seed++) {
    for (const first of [0, 2, 3]) {
      const run = emptyRun(seed)
      run.picks[first] = 1
      run.cleared = 2
      run.draft = true
      const picks = choices(run)
      const pair = { 0: 1, 2: 7, 3: 6 }[first]
      assert.equal(new Set(picks).size, 3)
      assert(picks.includes(pair))
      const imported = { ...run, fate: { ...run.fate, origin: 1 } }
      assert.deepEqual(choices(imported), picks)
      const s = { infinity: { run } }
      assert(choosePerk(s, pair))
      assert.equal(fusionCount(s.infinity.run), 1)
      assert(!choosePerk(s, pair))
    }
  }
})

test('a pending rail selection is stable across reloads, before and after manual choices', () => {
  const initial = hold(newFleet(startedAt), 3)
  const options = destinations(initial.infinity.run)
  assert.equal(options.length, 2)
  assert.equal(choices(initial.infinity.run).length, 0)
  assert.equal(choosePerk(initial, 0), false)
  for (const side of [0, 2, 'left', null]) assert(!steer(initial, side))
  for (const d of options) {
    const s = restore(initial)
    assert.deepEqual(destinations(s.infinity.run), options)
    s.infinity.policy = d.id === 'ice' ? 'frost' : 'fire'
    assert.equal(bestSide(s.infinity.run, s.infinity.policy), d.side)
    assert(steer(s, d.side))
    assert(!steer(s, -d.side))
    const next = restore(s)
    const hand = choices(next.infinity.run)
    assert.equal(hand.length, 3)
    assert.deepEqual(choices(restore(next).infinity.run), hand)
    proceed(next)
    const plan = fight(next).plan
    assert.equal(plan.region, d.region)
    assert.equal(plan.wave, 4)
    assert.equal(plan.route, d.id)
    assert.equal(plan.boss, d.boss)
    const r = next.infinity.run
    assert.equal(wavePlan(r).boss, d.boss)
    assert.equal(wavePlan(r).gate, true)
    for (const edit of [
      (f) => f.at--,
      (f) => (f.route = 'unknown'),
      (f) => (f.route = ['ice']),
      (f) => (f.side *= -1),
      (f) => (f.boss = 'night'),
      (f) => f.saved++,
      (f) => f.wins.whale++,
      (f) => (f.front = -1),
      (f) => f.mods.drive++,
      (f) => f.damage.total++,
      (f) => (f.damage.crew[99] = 1),
      (f) => (f.damage.guns.unowned = 1),
      (f) => (f.fitting = 'shells'),
      (f) => (f.visit = 4),
      (f) => (f.extra = true),
    ]) {
      const copy = structuredClone(next)
      edit(copy.infinity.run.fate)
      assert(!validFleet(copy), String(edit))
    }
    const bad = structuredClone(next)
    bad.infinity.policy = 'teleport'
    assert(!validFleet(bad))
  }
})

test('a paid rescue requires a real clear, failed escort and early evacuation pay nothing extra', () => {
  let s = hold(trained(), 11)
  const r = s.infinity.run
  assert.equal(encounter(r).id, 'rescue')
  assert.equal(bestAnswer(r, 'safe'), 2)
  assert.equal(bestAnswer(r, 'loot'), 1)
  assert(!answer(s, '1'))
  assert(!answer(s, 3))
  assert(!choosePerk(s, 1))
  assert(answer(s, 1))
  assert(!answer(s, 2))
  s = restore(s)
  assert(rescuePending(s.infinity.run))
  const before = s.infinity.run.fate
  assert.equal(before.saved, 0)
  assert.equal(settle(restore(s)).fate.saved, 0)
  const decline = structuredClone(s)
  decline.infinity.run = r
  assert(answer(decline, 2))
  assert(!rescuePending(decline.infinity.run))
  assert(wavePlan(s.infinity.run).count > wavePlan(decline.infinity.run).count)
  proceed(s)
  const failure = restore(s)
  const lost = new InfinityBattle(simulation(failure), failure.infinity.run)
  lost.open()
  lost.kit.turrets = []
  lost.assist = false
  lost.hp = 1
  advance(lost)
  assert(!lost.result.win)
  assert.equal(settle(failure, lost).fate.saved, 0)
  restore(failure)
  const b = fight(s)
  assert(b.plan.rescue)
  assert.match(discovery(s.infinity.run), /救援成功/)
  const after = s.infinity.run.fate
  assert.equal(after.saved, 1)
  assert.equal(after.mods.drive, before.mods.drive + 1)
  const total = s.freight.alloy
  const l = settle(s)
  assert.equal(s.freight.alloy - total, l.alloy)
  assert.equal(l.fate.saved, 1)
  assert(!settle(s))
  assert(!settle(restore(s)))
})

test('every policy respects a low-hull trade lock, every temporary choice has a usable late replacement', () => {
  const s = hold(trained(), 16)
  const r = s.infinity.run
  assert.equal(encounter(r).id, 'merchant')
  r.hull = 1200
  assert(encounter(r).options[0].disabled)
  assert(!answer(s, 1))
  for (const policy in policies) assert.equal(bestAnswer(r, policy), 2)
  r.hull = 9000
  assert(answer(s, 1))
  assert.equal(s.infinity.run.hull, 7800)
  assert(!answer(s, 1))
  assert.match(discovery(s.infinity.run), /改装完成/)
  restore(s)
  // Supply tables can be examined without writing an artificial save.
  for (const [wave, choice, kit] of [
    [6, 1, 'guard'],
    [6, 2, 'shells'],
    [16, 1, 'shells'],
  ]) {
    const current = structuredClone(r)
    current.cleared = wave
    current.fate.visit = 0
    current.fate.mods = { drive: 3, armor: 3, coil: 3 }
    const player = { infinity: { run: current } }
    assert(answer(player, choice))
    assert.equal(player.infinity.run.fate.fitting, kit)
  }
})

test('a real run through the abyss discovers the king, secures salvage and preserves damage totals', () => {
  let s = trained()
  const initial = structuredClone(s)
  let total = 0
  const routeIds = new Set(),
    bossIds = new Set()
  let previous = null
  const marks = []
  for (let w = 1; w <= 35; w++) {
    const b = fight(s)
    total += Math.round(b.damage.total)
    const r = s.infinity.run
    assert.equal(r.fate.damage.total, total)
    if (b.plan.route) routeIds.add(b.plan.route)
    if (b.plan.gate) {
      bossIds.add(b.plan.boss)
      if (b.plan.boss === 'night') assert(b.checkpoint.fate.wins.whale > 0 && fusionCount(b.checkpoint) >= 2)
    }
    if (b.plan.horde) {
      assert(b.plan.count >= 2000)
      marks.push(w)
    }
    if (previous) assert.notEqual(b.plan.breed, previous)
    previous = b.plan.breed
    s = restore(s)
    if (w === 35) break
    if (between(r) === 'junction') {
      const options = destinations(r)
      let d = options.find((x) => x.id === 'abyss') || options.find((x) => !routeIds.has(x.id)) || options[0]
      if (w === 3) d = options.find((x) => x.id === 'ice')
      if (w === 13) d = options.find((x) => x.id === 'city')
      if (d.id === 'city') {
        const hull = (s.infinity.run.hull = 6200)
        assert(steer(s, d.side))
        assert.equal(s.infinity.run.hull, hull + 2000)
      } else assert(steer(s, d.side))
      assert.equal(s.infinity.run.fate.boss, d.boss)
    }
    if (between(s.infinity.run) === 'incident') assert(answer(s, bestAnswer(s.infinity.run, 'loot')))
    const current = levels(s.infinity.run)
    proceed(s)
    assert(Object.values(current).every((x) => x >= 0 && x <= 3))
  }
  assert(bossIds.has('whale') && bossIds.has('night') && bossIds.has('eclipse'))
  assert.deepEqual(marks, [7, 17, 27])
  const l = settle(s)
  assert.equal(l.fate.damage.total, total)
  assert.equal(l.alloy, 26 + 7 + extraAlloy(l.fate))
  assert.equal(s.freight.alloy, initial.freight.alloy + l.alloy)
  for (const key of ['line', 'pilot', 'network', 'tide', 'cars', 'stage', 'arena', 'tempest'])
    assert.deepEqual(s[key], initial[key])
  restore(s)
  const again = beginRun(s)
  assert.equal(again.fate.damage.total, 0)
  assert.equal(again.fate.saved, 0)
  assert.equal(again.fate.at, 0)
  assert.equal(fusionCount(again), 0)
})

test('new railway cues are distinct, bounded and have silent tails', () => {
  const lengths = new Set()
  for (const key of ['radio', 'points', 'signal', 'install', 'merge']) {
    const pcm = renderRailCue(key)
    assert(pcm.length > 5000 && pcm.length < 48000)
    assert(pcm.every((v) => Number.isFinite(v) && Math.abs(v) < 1))
    assert(Math.abs(pcm.at(-1)) < 0.0001)
    lengths.add(pcm.length)
  }
  assert.equal(lengths.size, 5)
})
