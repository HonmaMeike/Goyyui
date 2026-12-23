// Character growth in isolation: the same free starting train and five
// staff members throughout. No labs, gear, consumables, purchases or ads.
import assert from 'node:assert/strict'
import { newFleet, posts, stats, travel, hour } from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { Pursuit } from '../src/huntBattle.js'
import { validFleet } from '../src/fleetSave.js'
import { memories } from '../src/personalLines.js'
import { rehearsal, assist, catchUp } from '../src/fleetPilot.js'
import {
  dutyExperience,
  levelOf,
  recordOf,
  thresholds,
  gates,
  top,
  readyToTrain,
  promoteMember,
  offerGift,
  remember,
  assignLead,
  memberBonus,
  bond,
} from '../src/companions.js'
const at = Date.UTC(2026, 11, 23)
const base = stats(newFleet(at))
const rows = [],
  issues = []
const round = (n) => Math.round(n * 10) / 10
function crewAt(lv) {
  const s = newFleet(at)
  s.coins = 50000
  s.pilot.on = true
  if (lv > 1) dutyExperience(s, thresholds[lv])
  for (const { person: id } of posts(s)) {
    if (id === null) continue
    while (readyToTrain(s, id)) assert(promoteMember(s, id))
    assert.equal(levelOf(recordOf(s, id)), lv)
  }
  assert(validFleet(s))
  return s
}
for (let level = 1; level <= top; level++) {
  const s = crewAt(level)
  const k = stats(s),
    ramp = thresholds[level] / 60
  const wave = (n) => rehearsal({ ...s, stage: n, best: n - 1, wins: n - 1 })
  const ordinary = wave(3),
    wall = wave(5)
  const delta = round(100 * (k.dps / base.dps - 1))
  const row = {
    level,
    minutes: ramp,
    step: level > 1 ? ramp - rows.at(-1).minutes : 0,
    post: memberBonus(s, 4, true),
    dps: round(k.dps),
    increase: delta,
    hp: k.hp,
    station3: ordinary.win,
    station5: wall.win,
    hits3: ordinary.hits,
    loss3: ordinary.taken,
    seconds3: ordinary.seconds,
    hits5: wall.hits,
    loss5: wall.taken,
    seconds5: wall.seconds,
  }
  if (
    level > 1 &&
    (row.step < 3 || row.step > 56 || row.step < rows.at(-1).step || row.dps < rows.at(-1).dps)
  )
    issues.push(row)
  if (delta > 32 || k.hp > base.hp * 1.25 || ordinary.seconds < 16.8 || ordinary.seconds > 35.1)
    issues.push(row)
  for (const fight of [ordinary, wall]) {
    assert(Number.isInteger(fight.hits) && fight.hits >= 0)
    if (fight.taken > 0) assert(fight.hits > 0)
    if (!fight.win) assert.equal(fight.hits, fight.loss.hits)
  }
  rows.push(row)
}
assert.deepEqual(
  gates.map((n) => rows[n - 1].minutes),
  [15, 110, 360, 600],
)
function story(s, id) {
  s.copies[id] ||= 1
  assert(offerGift(s, id, memories[id].likes))
  assert(remember(s, id, 0))
  assert(assignLead(s, id))
}
function firstCareer() {
  const s = newFleet(at)
  story(s, 0)
  assert(travel(s, 1))
  s.pilot.on = true
  let wins = 0,
    active = 0,
    progress = []
  for (; wins < 120 && !readyToTrain(s, 0);) {
    const b = new Expedition(s)
    for (let i = 0; i < 60 * 36 && !b.result; i++) {
      assist(b)
      b.tick(1 / 60)
    }
    assert(b.result?.win)
    active += b.result.seconds
    wins++
    if (b.result.duty.levels.includes(0)) progress.push([levelOf(recordOf(s, 0)), wins, round(active)])
  }
  assert(readyToTrain(s, 0))
  assert(Math.abs(active - 900) <= 45)
  assert(promoteMember(s, 0))
  assert(validFleet(s))
  return { progress, wins, seconds: round(active), coinsAfterPromotion: s.coins }
}
function patrol() {
  const s = newFleet(at)
  story(s, 0)
  assert(travel(s, 1))
  s.pilot.on = true
  s.pilot.team = false
  assert(catchUp(s, at + hour * 12).report)
  assert(validFleet(s))
  assert(s.pilot.stats.wins === 144 && s.pilot.stats.spent === 0)
  return {
    wins: s.pilot.stats.wins,
    level: levelOf(recordOf(s, 0)),
    bankedXP: recordOf(s, 0).xp,
    hearts: bond(s, 0),
    spent: s.pilot.stats.spent,
  }
}
function hunt(id) {
  const s = newFleet(at)
  if (id !== null) story(s, id)
  const b = new Pursuit(s)
  for (let frame = 0; frame < 60 * (b.limit + 1) && !b.result; frame++) b.tick(1 / 60)
  assert(b.result && validFleet(s))
  const r = b.usedSupport
  return {
    lead: id,
    win: b.result.win,
    time: b.result.time,
    cargo: b.result.loot?.cargo,
    cast: !!r,
    share: r ? round((100 * r.damage) / b.max) : 0,
  }
}
const enter = firstCareer(),
  night = patrol(),
  plain = hunt(null),
  all = memories.map((m) => hunt(m.id))
const times = all.map((r) => r.time)
const huntStats = {
  plain,
  cast: all.filter((r) => r.cast).length,
  victories: all.filter((r) => r.win).length,
  cargo: all.filter((r) => r.cargo).length,
  min: Math.min(...times),
  max: Math.max(...times),
  maxBurst: Math.max(...all.map((r) => r.share)),
}
for (const row of all) if (!Number.isFinite(row.time) || row.time < 10 || row.share > 22) issues.push(row)
console.table(rows)
console.log(JSON.stringify({ gates: gates.map((lv) => rows[lv - 1]), enter, night, huntStats, issues }))
assert.deepEqual(issues, [])
