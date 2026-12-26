// Same map and train for each pair. Simulate the full travel and combat
// loop, including arrival, rather than multiplying a paper DPS rating.
// Later enemies on a starter formation are controlled comparisons. Only
// the catalogue prerequisites are granted. No other loot or help is added.
import assert from 'node:assert/strict'
import { newFleet } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import { beginLine, chapterAt } from '../src/line.js'
import { crossing, updateOrder } from '../src/lineBattle.js'
import { Expedition } from '../src/fleetBattle.js'
import { giants } from '../src/cataclysm/catalog.js'
import { premium } from '../src/cataclysm/abyss.js'
import { selectGiant } from '../src/cataclysm/records.js'
import { awaken } from '../src/cataclysm/overdrive.js'
import { sidestep } from '../src/cataclysm/siege.js'
import { rematch } from '../tests/abyss-fixture.mjs'

const samples = Number(process.argv[2] || 8)
assert(Number.isInteger(samples) && samples >= 1 && samples <= 256)
const avg = (a) => (a.length ? Math.round((10 * a.reduce((s, v) => s + v, 0)) / a.length) / 10 : null)
const base = Date.UTC(2026, 11, 26, 12)
let trips = 0,
  fights = 0
function attempt(s, decision, manual) {
  const events = {}
  let b
  beginLine(s)
  b = new Expedition(s, (key, data) => {
    if (key === 'giant') {
      events.hp = data.e.hp
      events.full = data.e.max
      events.inherited = data.inherited
    } else if (key === 'sever') events.sever = b.time
    else if (key === 'enrage') events.enrage = true
    else if (key === 'kill' && data.giant !== undefined) events.end = b.time
    else if (key === 'gate') events.seals = (events.seals || 0) + 1
    else if (key === 'shatter' && data.counter) events.counter = (events.counter || 0) + 1
  })
  let decided = !decision
  for (let f = 0; !b.result && f < 6100; f++) {
    if (b.waiting) b.choose(0)
    if (!decided) decided = updateOrder(b, decision)
    if (b.ride.incoming) crossing(b, 1, true)
    const g = b.siege
    if (manual && g?.e.hp > 0 && !g.intro) {
      // A repeatable, timing-perfect input policy, not a human win rate.
      if (g.e.mark && !g.dodge) {
        if (g.e.wait <= 1.5 && b.cool.pulse <= 0) b.use('pulse')
        else if (g.e.wait < 0.4) sidestep(b)
      }
      if (!g.locked) {
        if (b.hp < b.kit.hp * 0.6) b.use('repair')
        if (b.drive.charge >= 100) awaken(b)
      }
    }
    b.tick(1 / 60)
  }
  assert(decided)
  assert(b.result)
  assert(validFleet(s))
  fights++
  return { ...events, ...b.result, drifts: b.drive.dodges, casts: b.drive.ultimates, hpLeft: b.hp }
}

function starter(seed, id, target, switches) {
  const s = newFleet(base + seed * 104729)
  for (let i = 0; i < id; i++) s.tempest.wins[i] = 1
  s.tempest.artifacts = s.tempest.seen = (1 << id) - 1
  assert(selectGiant(s, id))
  s.tempest.target = target
  assert(validFleet(s))
  const records = []
  for (let i = 0; i < 5; i++) {
    assert.equal(chapterAt(s), i)
    const r = attempt(s, i === 1 ? switches[0] : i === 3 ? switches[1] : null)
    records.push(r)
    if (!r.win) break
    if (i === 2) assert.equal(s.tempest.scar, 1 << target)
    if (i === 4) {
      assert.equal(r.inherited, 1 << target)
      assert.equal(r.hp, Math.round(0.8 * r.full))
      assert.equal(s.tempest.wins[id], 1)
      if (id === 0) assert.equal(s.tempest.socket, 0)
    }
  }
  trips++
  return records
}
const table = []
for (const [id, g] of giants.entries()) {
  for (const target of [0, 1]) {
    const runs = []
    for (let i = 0; i < samples; i++) {
      for (const a of [1, 2]) for (const b of [1, 2]) runs.push(starter(i, id, target, [a, b]))
    }
    const finals = runs.map((rr) => rr[4]).filter(Boolean)
    const wins = finals.filter((x) => x.win)
    const time = (rr) => rr.map((r) => r?.sever).filter(Number.isFinite)
    const third = runs.map((rr) => rr[2])
    if (id === 0) assert.equal(wins.length, runs.length, 'A starter train should complete the first hunt')
    const result = {
      giant: g.name,
      aim: g.parts[target],
      complete: wins.length + '/' + runs.length,
      severLake: avg(time(third.filter((_, i) => i % 4 < 2))),
      severForge: avg(time(third.filter((_, i) => i % 4 >= 2))),
      defeatedAt: avg(wins.map((r) => r.end)),
      damageTaken: avg(finals.map((r) => r.taken)),
      awakenings: avg(finals.map((r) => r.casts)),
    }
    table.push(result)
  }
}
console.log('Starter train · 4 branch pairs per seed, seconds from start of leg 3 and leg 5')
console.table(table)

const deep = []
for (const layer of [1, 4, 16, 32, 64, 128, 256]) {
  const tests = []
  for (const [id] of giants.entries()) {
    const s = rematch(id, layer - 1)
    s.line.auto = true
    s.tempest.auto = 1
    const auto = attempt(structuredClone(s), 'abyss', false)
    s.line.auto = false
    s.tempest.auto = 0
    const start = s.tempest.depth[id]
    const damaged = structuredClone(s)
    damaged.tempest.scar = 1
    const earlier = attempt(damaged, 'abyss', true)
    const pilot = attempt(s, 'abyss', true)
    for (const r of [auto, pilot, earlier]) {
      if (!r.win) continue
      assert.equal(r.seals, 2)
      if (id === 5) assert.equal(r.enrage, true)
      assert.equal(r.arrival.story.storm.depth, layer)
    }
    assert.equal(s.tempest.depth[id], start + Number(pilot.win))
    tests.push({ auto, pilot, earlier })
  }
  const { alloy, stars } = premium(layer)
  deep.push({
    layer,
    stars,
    alloy,
    autoWins: tests.filter((r) => r.auto.win).length,
    autoTaken: avg(tests.map((r) => r.auto.taken)),
    manualWins: tests.filter((r) => r.pilot.win).length,
    dodgesAndInterrupts: tests.reduce((sum, r) => sum + (r.pilot.counter || 0), 0),
    clearAt: avg(tests.map((r) => r.pilot.end).filter(Number.isFinite)),
    avgHit: avg(tests.map((r) => r.pilot.taken)),
    scarWins: tests.filter((r) => r.earlier.win).length,
    scarAt: avg(tests.map((r) => r.earlier.end).filter(Number.isFinite)),
  })
}
console.log(
  'Fifteen-car rematches · six giants, autopilot, timed counters and timed counters with part A already broken',
)
console.table(deep)
console.log(
  trips,
  'independent hunts,',
  fights,
  'battles including',
  deep.length * giants.length * 3,
  'rematches',
)
